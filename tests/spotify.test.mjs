import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/spotify.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
const env = { SPOTIFY_CLIENT_ID: "id", SPOTIFY_CLIENT_SECRET: "secret", SPOTIFY_REFRESH_TOKEN: "refresh" };
function load(env) {
  const exports = {};
  new Function("exports", "process", compiled.outputText)(exports, { env });
  return exports.lastTrack;
}

test("private history and tokens never appear in the public track", async () => {
  const images = [640, 300, 64].map(width => ({ width, url: "https://i.scdn.co/image/" + width }));
  const track = { id: "abc", name: "Example", artists: [{ name: "A" }, { name: "B" }], album: { images } };
  const result = await load(env)(async (url, options) => {
    if (url.includes("/api/token")) return Response.json({ access_token: "access" });
    assert.equal(options.headers.Authorization, "Bearer access");
    assert.ok(url.endsWith("recently-played?limit=1"));
    return Response.json({ items: [{ track, played_at: "private" }, { track: {} }] });
  });
  assert.deepEqual(result, { title: "Example", artist: "A, B", url: "https://open.spotify.com/track/abc", artwork: images[1].url });
});

test("unconfigured, revoked and empty accounts omit music", async () => {
  assert.equal(await load({})(assert.fail), null);
  assert.equal(await load(env)(async () => new Response(null, { status: 401 })), null);
  assert.equal(await load(env)(async () => Response.json({ access_token: "access", items: [] })), null);
});
