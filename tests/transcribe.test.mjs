import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(
  new URL("../src/app/api/transcribe/route.ts", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
});
const env = {
  NEXT_PUBLIC_SUPABASE_URL: "https://auth.example",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public",
  GROQ_API_KEY: "server-key",
};
function handler(fetch, settings = env, logger = console) {
  const exports = {};
  new Function("exports", "process", "fetch", "console", compiled.outputText)(
    exports,
    { env: settings },
    fetch,
    logger,
  );
  return exports.POST;
}
function request(type = "audio/webm;codecs=opus", body = "audio") {
  return new Request("https://example.com/api/transcribe", {
    method: "POST",
    headers: { authorization: "Bearer user-token", "content-type": type },
    body,
  });
}

test("dictation requires credentials, audio and a verified owner", async () => {
  const noAuth = request();
  noAuth.headers.delete("authorization");
  assert.equal((await handler(assert.fail)(noAuth)).status, 401);
  assert.equal((await handler(assert.fail, {})(request())).status, 503);
  assert.equal((await handler(assert.fail)(request("text/plain"))).status, 415);
  for (const owner of [false, "true", null]) {
    const calls = [];
    const response = await handler(async (url) => {
      calls.push(url);
      return Response.json(owner);
    })(request());
    assert.equal(response.status, 403);
    assert.deepEqual(calls, [
      "https://auth.example/rest/v1/rpc/is_workbench_owner",
    ]);
  }
});

test("only audio reaches Groq and only the transcript returns to the user", async () => {
  for (const format of ["webm", "mp4", "ogg"]) {
    const calls = [];
    const response = await handler(async (url, init) => {
      calls.push({ url, init });
      return Response.json(
        calls.length === 1 ? true : { text: " hello ", metadata: "private" },
      );
    })(request("audio/" + format));
    assert.equal(calls[0].init.headers.authorization, "Bearer user-token");
    assert.equal(
      calls[1].url,
      "https://api.groq.com/openai/v1/audio/transcriptions",
    );
    assert.deepEqual(calls[1].init.headers, {
      Authorization: "Bearer server-key",
    });
    assert.equal(calls[1].init.body.get("model"), "whisper-large-v3");
    assert.equal(await calls[1].init.body.get("file").text(), "audio");
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.deepEqual(await response.json(), { text: "hello" });
  }
});

test("reject empty or oversized clips and redact service errors", async () => {
  const owner = handler(async () => Response.json(true));
  assert.equal((await owner(request("audio/mp4", ""))).status, 400);
  assert.equal(
    (await owner(request("audio/mp4", "a".repeat(4000001)))).status,
    413,
  );
  const response = await handler(async (url) =>
    url.startsWith(env.NEXT_PUBLIC_SUPABASE_URL)
      ? Response.json(true)
      : new Response("private provider details", { status: 429 }),
  )(request());
  assert.equal(response.status, 429);
  assert.deepEqual(await response.json(), { text: "" });
});

test("owner check failures stop before Groq and never log request details", async () => {
  for (const [failure, status, code] of [
    [new DOMException("secret", "TimeoutError"), 504, "owner_timeout"],
    [new TypeError("secret"), 502, "owner_connection"],
    [new Response("secret", { status: 500 }), 502, "owner_response"],
    [new Response("secret"), 502, "owner_invalid"],
  ]) {
    const logs = [];
    let calls = 0;
    const response = await handler(async () => {
      calls++;
      if (failure instanceof Error) throw failure;
      return failure;
    }, env, { warn: (...args) => logs.push(args) })(request());
    assert.equal(calls, 1);
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), { text: "", error: code });
    assert.equal(logs.length, 1);
    assert.equal(logs[0][1].code, code);
    assert.doesNotMatch(JSON.stringify(logs), /secret|user-token|audio|server-key/);
  }
});

test("Groq failures stay retryable and separate from Workbench sign-in", async () => {
  for (const [upstream, code] of [
    [401, "groq_key"],
    [403, "groq_access"],
    [503, "groq_response"],
    [200, "groq_invalid"],
    [undefined, "groq_timeout"],
  ]) {
    const logs = [];
    const response = await handler(async (url, init) => {
      if (url.startsWith(env.NEXT_PUBLIC_SUPABASE_URL)) return Response.json(true);
      assert.equal(init.headers.Authorization, "Bearer server-key");
      if (!upstream) throw new DOMException("secret", "TimeoutError");
      return new Response("secret", { status: upstream });
    }, { ...env, GROQ_API_KEY: " server-key\n" }, {
      warn: (...args) => logs.push(args),
    })(request());
    assert.equal(response.status, upstream ? 502 : 504);
    assert.deepEqual(await response.json(), { text: "", error: code });
    assert.equal(logs.length, 1);
    assert.equal(logs[0][1].code, code);
    if (upstream !== 200) assert.equal(logs[0][1].upstreamStatus, upstream);
    assert.doesNotMatch(JSON.stringify(logs), /secret|user-token|audio|server-key/);
  }
});
