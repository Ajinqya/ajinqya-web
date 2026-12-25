import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as crypto from "node:crypto";
import ts from "typescript";
import { ownerContext } from "../src/lib/owner-context.ts";
import * as calendar from "../src/lib/google-calendar.ts";

const script = ts.transpileModule(
  readFileSync(new URL("../src/app/api/calendar/route.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;
const origin = "https://ajinqya.com";
const range = { start: "2099-01-01T06:30:00Z", end: "2099-01-01T07:00:00Z" };
const accounts = ["home@example.com", "work@example.com"];
const booking = {
  action: "book",
  accounts,
  range,
  destination: accounts[1],
  title: "Review",
  id: "00000000-0000-4000-b000-000000000001",
};

function fixture(t) {
  const rows = new Map(),
    writes = [],
    refreshes = [];
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public",
    NEXT_PUBLIC_GOOGLE_CALENDAR_CLIENT_ID: "id",
    GOOGLE_CALENDAR_CLIENT_SECRET: "server-only",
    WORKBENCH_CALENDAR_KEY: crypto.randomBytes(32).toString("base64"),
  };
  const state = { owner: true, revoked: "", partial: false, repeat: false };
  async function send(input, init) {
    const url = new URL(input);
    if (url.hostname === "db.invalid") {
      assert.equal(init.headers.authorization, "Bearer owner");
      if (url.pathname.endsWith("is_workbench_owner")) return Response.json(state.owner);
      assert.equal(url.pathname, "/rest/v1/workbench_calendars");
      if (init.method === "POST") {
        const row = JSON.parse(init.body);
        assert.equal(row.environment, "production");
        assert.ok(!init.body.includes("refresh:"));
        rows.set(row.email, row);
      } else if (init.method === "DELETE") rows.delete(url.searchParams.get("email").slice(3));
      return Response.json([...rows.values()].sort((a, b) => a.email.localeCompare(b.email)));
    }
    if (url.hostname === "oauth2.googleapis.com") {
      const data = Object.fromEntries(init.body);
      assert.equal(data.client_secret, "server-only");
      if (data.grant_type === "refresh_token") {
        refreshes.push(data.refresh_token);
        if (data.refresh_token === "refresh:" + state.revoked)
          return Response.json({ error: "invalid_grant" }, { status: 400 });
        return Response.json({ access_token: "access:" + data.refresh_token.slice(8), expires_in: 3600 });
      }
      assert.equal(data.redirect_uri, origin);
      return Response.json({
        access_token: "access:" + data.code,
        refresh_token: state.repeat ? undefined : "refresh:" + data.code,
        scope: state.partial
          ? "email"
          : "email https://www.googleapis.com/auth/calendar.freebusy https://www.googleapis.com/auth/calendar.events.owned",
      });
    }
    if (url.pathname.endsWith("userinfo"))
      return Response.json({
        email: init.headers.Authorization.slice("Bearer access:".length),
        email_verified: true,
      });
    if (url.pathname.endsWith("freeBusy")) return Response.json({ calendars: { primary: { busy: [] } } });
    assert.equal(url.pathname, "/calendar/v3/calendars/primary/events");
    writes.push(init.headers.Authorization);
    return Response.json({ htmlLink: "https://calendar.google.com/event" });
  }
  t.mock.method(globalThis, "fetch", send);
  const modules = {
    "node:crypto": crypto,
    "@/lib/google-calendar": calendar,
    "@/lib/owner-context": { ownerContext: (req, ids) => ownerContext(req, ids, send, env) },
  };
  async function post(body, headers = {}) {
    // New handler on every call. Only the simulated database survives.
    const exports = {};
    new Function("require", "exports", "fetch", "process", script)((name) => modules[name], exports, send, {
      env,
    });
    const reply = await exports.POST(
      new Request(origin + "/api/calendar", {
        method: "POST",
        headers: {
          authorization: "Bearer owner",
          origin,
          "content-type": "application/json",
          "x-requested-with": "XmlHttpRequest",
          ...headers,
        },
        body: JSON.stringify(body),
      }),
    );
    assert.equal(reply.headers.get("cache-control"), "private, no-store");
    const text = await reply.text();
    assert.doesNotMatch(text, /server-only|refresh:|access:|sealed/);
    return { ...JSON.parse(text), status: reply.status };
  }
  async function connect() {
    for (const code of accounts) assert.equal((await post({ action: "connect", code })).email, code);
  }
  return { env, post, connect, state, rows, writes, refreshes };
}
test("Two Google accounts survive reload, refresh only on demand and book on the chosen account", async (t) => {
  const { post, connect, rows, refreshes, writes, state } = fixture(t);
  await connect();
  assert.deepEqual((await post({ action: "list" })).accounts, accounts);
  assert.deepEqual(refreshes, []);
  assert.deepEqual((await post({ action: "find", accounts, range })).busy, []);
  assert.deepEqual(
    refreshes,
    accounts.map((a) => "refresh:" + a),
  );
  assert.equal((await post(booking)).status, 200);
  assert.deepEqual(writes, ["Bearer access:" + accounts[1]]);
  state.repeat = true;
  assert.equal((await post({ action: "connect", code: accounts[0] })).status, 200);
  assert.equal(rows.size, 2);
  assert.deepEqual((await post({ action: "disconnect", email: accounts[1] })).accounts, [accounts[0]]);
  assert.equal((await post(booking)).status, 409);
  assert.deepEqual((await post({ action: "find", accounts: accounts.slice(0, 1), range })).busy, []);
  assert.equal(writes.length, 1);
});
test("Revocation or a mismatched record cannot silently omit a calendar from booking", async (t) => {
  const { post, connect, rows, writes, state } = fixture(t);
  await connect();
  state.revoked = accounts[1];
  assert.match((await post(booking)).error, /Reconnect work@example/);
  state.revoked = "";
  rows.get(accounts[1]).sealed = rows.get(accounts[0]).sealed;
  assert.equal((await post(booking)).status, 502);
  assert.deepEqual(writes, []);
});
test("Require owner, popup origin, complete permissions and lasting consent", async (t) => {
  const { post, state, rows, env } = fixture(t);
  const data = { action: "connect", code: accounts[0] };
  assert.equal((await post(data, { authorization: "" })).status, 401);
  assert.equal((await post(data, { origin: "https://other.invalid" })).status, 403);
  assert.equal((await post(data, { "x-requested-with": "" })).status, 403);
  state.owner = false;
  assert.equal((await post(data)).status, 403);
  state.owner = true;
  state.partial = true;
  assert.equal((await post(data)).status, 400);
  state.partial = false;
  state.repeat = true;
  assert.match((await post(data)).error, /lasting access/);
  env.GOOGLE_CALENDAR_CLIENT_SECRET = "";
  assert.equal((await post(data)).status, 503);
  assert.equal(rows.size, 0);
});
