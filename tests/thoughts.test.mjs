import assert from "node:assert/strict";
import test from "node:test";
import {
  homeTitle,
  connections,
  sharedLink,
  parseShare,
  suggestedRoots,
} from "../src/app/workbench/thoughts.ts";

test("Home stays quiet through midnight", () => {
  for (let hour = 0; hour < 24; hour++) {
    const expected = ["night", "morning", "afternoon", "evening", "night"][
      [5, 12, 17, 23].filter((start) => hour >= start).length
    ];
    assert.equal(
      homeTitle(hour),
      expected === "night"
        ? "What’s on your mind?"
        : "Good " + expected + ", Ajinkya.",
    );
  }
});
test("share links round trip once, with fragments and query intact", () => {
  const url = "https://x.com/a/status/1?q=a%20b&b=2#tag";
  assert.equal(sharedLink("#capture=" + encodeURIComponent(url)), url);
  for (const bad of [
    "javascript:alert(1)",
    "%",
    "https://user:password@host",
    "file:///tmp",
    "https://a b",
  ])
    assert.equal(sharedLink("#capture=" + bad), undefined);
});
test("Follow links either way without crossing workspace or draft boundaries", () => {
  const a = { id: "a", revision: 1, meta: { links: ["b", "deleted"] } };
  const b = { id: "b", revision: 2 };
  const items = [a, b];
  for (const [root, other] of [
    [a, b],
    [b, a],
  ]) {
    assert.deepEqual(connections(root, items, []), [
      { entry: other, owner: a, reason: "Linked", words: undefined },
    ]);
    for (const meta of [{ work: true }, { draft: true }])
      assert.deepEqual(connections(root, [{ ...other, meta }], []), []);
  }
  const matches = [
    { a: "a", b: "b", ra: 1, rb: 2, words: ["voice", "recording"] },
  ];
  assert.deepEqual(connections(b, items, matches)[0].words, matches[0].words);
  assert.equal(
    connections({ ...b, revision: 3 }, items, matches)[0].words,
    undefined,
  );
  assert.equal(
    connections({ ...b, meta: { replyTo: "a" } }, items, [])[0].reason,
    "In reply to",
  );
});
test("Home only offers current, unlinked Personal pairs, once per recent note", () => {
  const a = { id: "a", updated: "2026-12-20", revision: 1 };
  const b = { id: "b", updated: "2026-12-21", revision: 1 };
  const pair = { a: "a", b: "b", ra: 1, rb: 1, words: ["guitar", "strings"] };
  assert.deepEqual(suggestedRoots([a, b], [pair, pair]), [b]);
  for (const change of [
    { meta: { links: ["b"] } },
    { meta: { draft: true } },
    { meta: { replyTo: "b" } },
    { revision: 2 },
    { meta: { work: true } },
  ])
    assert.deepEqual(suggestedRoots([{ ...a, ...change }, b], [pair]), []);
  assert.deepEqual(suggestedRoots([a], [pair]), []);
});

test("one Instagram Reel survives captions, repeated links and Shortcut encoding", () => {
  const reel = "https://www.instagram.com/reel/Ab-c_D/?igsh=abc%3D%3D";
  for (const input of [
    reel,
    "Watch this\n" + reel,
    reel + "\n" + reel,
    reel + "\nhttps://instagram.com/reels/Ab-c_D/",
  ]) {
    let payload = input;
    for (let i = 0; i <= 3; i++) {
      assert.equal(sharedLink("#capture=" + payload), reel);
      payload = encodeURIComponent(payload);
    }
  }
  assert.deepEqual(
    parseShare(
      "#capture=" +
        encodeURIComponent(reel + "\nhttps://instagram.com/reel/Other/"),
    ),
    { error: "multiple" },
  );
  for (const input of [
    "",
    "No link",
    "%",
    "https://user:pass@instagram.com/reel/abc",
    "https://instagram.com.example.org/reel/abc caption",
  ])
    assert.deepEqual(parseShare("#capture=" + input), { error: "missing" });
});

test("iPhone shares keep one link separate from the app caption", () => {
  for (const url of [
    "https://open.spotify.com/track/test?si=abc%2Fxyz",
    "https://spotify.link/test",
    "https://pin.it/aBc123",
    "https://in.pinterest.com/pin/123456/",
    "https://www.instagram.com/reel/abc/",
    "https://x.com/example/status/123",
    "https://t.co/test",
    "https://youtu.be/abc?t=40",
    "https://music.youtube.com/watch?v=abc",
  ]) {
    for (const value of [url, "Check this out\n" + url, url + "\n" + url]) {
      assert.equal(sharedLink("#capture=" + encodeURIComponent(value)), url);
    }
  }
  assert.equal(sharedLink("#capture=Caption https://spotify.com.example.org/track/abc"), undefined);
});
