import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import * as context from "../src/lib/personal-context.ts";
import { ownerContext } from "../src/lib/owner-context.ts";

const script = ts.transpileModule(
  readFileSync(new URL("../src/app/api/ask/route.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;
const item = { id: "00000000-0000-4000-b000-000000000002", revision: 2 };
const row = {
  ...item, body: "The timer needs more space", updated: "2026-12-18T10:00:00Z",
  meta: { work: false, queued: true, doc: { text: "hidden" }, collections: ["private"] },
};
const payload = { question: "What should I change?", provider: "groq", selection: [item] };

async function ask({ body = payload, token = "Bearer user", owner = true, rows = [row],
  key = "fixture", upstream, fail } = {}) {
  const env = { GROQ_API_KEY: key, NEXT_PUBLIC_SUPABASE_URL: "https://example.invalid",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public" };
  const calls = [];
  async function send(url, init) {
    calls.push({ url, ...init });
    if (url.endsWith("/is_workbench_owner")) return Response.json(owner);
    if (url.includes("/entries?")) return Response.json(rows);
    if (fail) throw Error("private detail");
    return upstream ?? Response.json({
      choices: [{ finish_reason: "stop", message: { content: "Try more padding [1]", reasoning: "private" } }],
    });
  }
  const modules = {
    "@/lib/personal-context": context,
    "@/lib/owner-context": { ownerContext: (req, ids) => ownerContext(req, ids, send, env) },
  };
  const exports = {};
  new Function("require", "exports", "fetch", "process", script)(name => modules[name], exports, send, { env });
  const json = JSON.stringify(body);
  const response = await exports.POST(new Request("https://example.invalid/api/ask", {
    method: "POST", body: json, headers: {
      ...(token && { authorization: token }), "content-type": "application/json",
      "content-length": String(Buffer.byteLength(json)),
    },
  }));
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  return { calls, status: response.status, result: await response.json() };
}

test("only the owner can ask, even without entries", async () => {
  assert.equal((await ask({ token: "" })).status, 401);
  for (const owner of [false, "true", null]) {
    const reply = await ask({ owner, body: { ...payload, selection: [] } });
    assert.equal(reply.status, 403);
    assert.equal(reply.calls.length, 1);
  }
  const reply = await ask({ body: { ...payload, selection: [] } });
  assert.equal(reply.status, 200);
  assert.equal(reply.calls.length, 2);
  assert.ok(!reply.calls[1].body.includes(row.body));
});

test("reject invalid requests before sending the question anywhere", async () => {
  for (const extra of [{ question: " " }, { question: "x".repeat(2001) }, { provider: "other" },
    { selection: [item, item] }, { selection: [{ ...item, id: "bad" }] }]) {
    const reply = await ask({ body: { ...payload, ...extra } });
    assert.equal(reply.status, 400);
    assert.equal(reply.calls.length, 0);
  }
});

test("reject work, files, drafts, replies, stale and missing rows before model access", async () => {
  for (const rows of [[], [{ ...row, revision: 3 }], [{ ...row, body: "x".repeat(24001) }],
    ...[{ work: true }, { work: "false" }, { files: [{}] }, { draft: true }, { replyTo: "other" }]
      .map(meta => [{ ...row, meta }])]) {
    const reply = await ask({ rows });
    assert.equal(reply.status, 409);
    assert.equal(reply.calls.length, 2);
  }
});

test("send only reviewed text and minimal source fields to Groq and return plain answer", async () => {
  const { calls, result } = await ask({ body: { ...payload, entries: ["injected"] } });
  assert.equal(calls.length, 3);
  assert.equal(calls[0].headers.authorization, "Bearer user");
  assert.ok(calls[1].url.includes("id=in.(" + item.id + ")"));
  assert.equal(calls[2].url, "https://api.groq.com/openai/v1/chat/completions");
  assert.deepEqual(calls[2].headers, { Authorization: "Bearer fixture", "Content-Type": "application/json" });
  assert.deepEqual(JSON.parse(JSON.parse(calls[2].body).messages[1].content), {
    question: payload.question, entries: [{ number: 1, text: row.body, updated: row.updated, queued: true }],
  });
  assert.deepEqual(result, { answer: "Try more padding [1]" });
});

test("provider failures never leak details or trigger a fallback", async () => {
  assert.equal((await ask({ key: "" })).status, 503);
  for (const options of [{ fail: true }, { upstream: Response.json({}) },
    { upstream: new Response("private detail", { status: 429 }) }]) {
    const reply = await ask(options);
    assert.equal(reply.status, options.upstream?.status === 429 ? 429 : 502);
    assert.equal(reply.calls.length, 3);
    assert.deepEqual(reply.result, {});
  }
});
