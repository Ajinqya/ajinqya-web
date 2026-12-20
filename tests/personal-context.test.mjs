import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import ts from "typescript";
import * as storage from "../src/lib/icon-storage.ts";
import * as personal from "../src/lib/personal-context.ts";
import * as sockets from "../src/lib/context-socket.ts";
import { ownerContext } from "../src/lib/owner-context.ts";

const collection = "Feedback";
const item = { id: "ed370852-cb65-4ae1-9903-174ea4932d87", revision: 2 };
const meta = { work: false, collections: [collection], queued: true, source: "private" };
const row = { ...item, meta, body: "Find Delete", updated: "2026-12-18T01:00:00Z" };
const expected = { collection, notes: [{ text: row.body, updated: row.updated, queued: true }] };

test("only the reviewed revision and plain Personal fields leave the desk", () => {
  assert.deepEqual(personal.snapshot([row], [item], collection), expected);
  for (const extra of [
    { work: true }, { work: "false" }, { draft: true }, { replyTo: "private" },
    { files: [{ name: "private.png" }] }, { collections: ["Another"] },
  ]) {
    const other = { ...row, meta: { ...meta, ...extra } };
    assert.equal(personal.snapshot([other], [item], collection), null);
  }
  for (const rows of [[], [row, row], [{ ...row, revision: 3 }],
    [{ ...row, body: "x".repeat(24001) }]]) {
    assert.equal(personal.snapshot(rows, [item], collection), null);
  }
  for (const invalid of [[], [item, item], [{ ...item, id: "x),id.eq.other" }],
    [{ ...item, revision: 0 }], null, Array(25).fill(item)]) {
    assert.equal(personal.validSelection(invalid), false);
  }
});

function route(root, fetch, mode = "development") {
  const source = readFileSync(new URL("../src/app/api/personal-context/route.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const modules = {
    "@/lib/owner-context": { ownerContext: (req, ids) => ownerContext(req, ids, fetch, env) },
    "@/lib/icon-storage": storage, "@/lib/personal-context": personal, "@/lib/context-socket": sockets,
  };
  const exports = {};
  const env = { NODE_ENV: mode, NEXT_PUBLIC_SUPABASE_URL: "https://example.invalid",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public" };
  new Function("require", "exports", "fetch", "process", "globalThis", outputText)(
    name => modules[name], exports, fetch, { env, cwd: () => root }, {},
  );
  return (action = "share", headers = {}) => {
    const body = JSON.stringify({ action, collection, selection: [item] });
    return exports.POST(new Request("http://localhost:3000/api/personal-context", {
      method: "POST", body, headers: {
        host: "localhost:3000", origin: "http://localhost:3000", "sec-fetch-site": "same-origin",
        "content-type": "application/json", "content-length": String(body.length),
        authorization: "Bearer fixture", ...headers,
      },
    }));
  };
}

test("reject production, cross-origin, missing login, wrong owner and Clueso rows", async () => {
  const deny = route(".", async () => Response.json(false));
  assert.equal((await route(".", null, "production")()).status, 404);
  assert.equal((await deny("share", { origin: "http://localhost:1234" })).status, 404);
  assert.equal((await deny("share", { authorization: "" })).status, 401);
  assert.equal((await deny()).status, 403);
  const mixed = route(".", async url => Response.json(url.includes("rpc/") ? true :
    [{ ...row, meta: { ...meta, work: true } }]));
  assert.equal((await mixed()).status, 409);
});

function read(root, args) {
  return new Promise((resolve, reject) => {
    // Keep /var instead of /private/var under macOS's socket path length limit.
    const child = execFile(process.execPath, ["--preserve-symlinks-main", join(root, "scripts/workbench-context.mjs")],
      { timeout: 5000 }, (error, out) => {
        if (error) return reject(error);
        resolve(JSON.parse(out));
      });
    child.stdin.end(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call",
      params: { name: "read_personal_context", arguments: args } }) + "\n");
  });
}

test("owner to MCP: code required, one snapshot, replace and stop invalidate access", async t => {
  const root = mkdtempSync(join(tmpdir(), "w"));
  mkdirSync(join(root, "src/lib"), { recursive: true });
  mkdirSync(join(root, "scripts"));
  for (const path of ["src/lib/context-socket.ts", "scripts/workbench-context.mjs"])
    copyFileSync(new URL("../" + path, import.meta.url), join(root, path));
  const post = route(root, async (url, options) => {
    assert.equal(options.headers.authorization, "Bearer fixture");
    assert.equal(options.cache, "no-store");
    if (url.endsWith("/rpc/is_workbench_owner")) return Response.json(true);
    assert.ok(url.includes("id=in.(" + item.id + ")"));
    return Response.json([row]);
  });
  t.after(async () => {
    await post("stop");
    rmSync(root, { force: true, recursive: true });
  });
  const reply = await post();
  assert.equal(reply.status, 200);
  const { code, expires } = await reply.json();
  assert.ok(expires > Date.now());
  assert.deepEqual(await (await post("status")).json(), { expires });
  assert.equal((await read(root, {})).error.code, -32602);
  assert.equal((await read(root, { code, path: "." })).error.code, -32602);
  const result = await read(root, { code });
  assert.deepEqual(JSON.parse(result.result.content[0].text), { ...expected, expires });
  const next = await (await post()).json();
  assert.notEqual(code, next.code);
  assert.equal((await read(root, { code })).result.isError, true);
  assert.deepEqual(await (await post("stop")).json(), { expires: 0 });
  assert.equal((await read(root, { code: next.code })).result.isError, true);
});

test("expiry closes the session and a late share cannot undo a stop", async t => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const root = mkdtempSync(join(tmpdir(), "w"));
  const session = sockets.contextSession(root);
  t.after(() => { session.stop(); rmSync(root, { force: true, recursive: true }); });
  const version = session.version();
  await session.share(expected, version);
  assert.equal(session.status(), 3601000);
  t.mock.timers.tick(3600000);
  assert.equal(session.status(), 0);
  await assert.rejects(session.share(expected, version), /Session changed/);
});

test("Ask flags only changed, removed or ineligible selections before submission", () => {
  const other = { ...row, id: "other" };
  const selected = [item, other];
  assert.deepEqual([...personal.staleSelection([other, row], selected)], []);
  for (const rows of [[other], [other, { ...row, revision: 3 }],
    [other, { ...row, meta: { work: true } }]]) {
    assert.deepEqual([...personal.staleSelection(rows, selected)], [item.id]);
    assert.equal(personal.staleSelection(rows, [other]).size, 0);
  }
});

test("reviewed notes keep selection order and enforce a shared text budget", () => {
  const second = { ...item, id: "ed370852-cb65-4ae1-9903-174ea4932d88" };
  const first = { ...row, body: "a".repeat(12000) };
  const last = { ...row, ...second, body: "b".repeat(12000) };
  const selection = [item, second];
  const notes = personal.reviewedNotes([last, first], selection);
  assert.deepEqual(notes.map(n => n.text), [first.body, last.body]);
  assert.equal(personal.reviewedNotes([first, { ...last, body: last.body + "!" }], selection), null);
});
