import test from "node:test";
import assert from "node:assert/strict";
import {
  pageUrl,
  publicAddress,
  pagePreview,
  previewTitle,
  spotifyUrl,
} from "../src/lib/taste-preview.ts";
import {
  sharedEntry,
  referenceTitle,
  compareReferences,
} from "../src/app/workbench/taste-model.ts";

test("Use page metadata, resolve relative images and ignore body markup", () => {
  const url = new URL("https://example.org/posts/one");
  assert.deepEqual(
    pagePreview(
      '<title>Fallback</title><meta content="Salt &amp; Pepper" property="og:title"><meta property="og:image" content="/cover.webp"></head><meta property="og:title" content="Ignore">',
      url,
    ),
    { caption: "Salt & Pepper", image: "https://example.org/cover.webp" },
  );
  assert.deepEqual(
    pagePreview(
      '<title>Essay</title><meta name="twitter:image" content="javascript:alert(1)">',
      url,
    ),
    { caption: "Essay", image: undefined },
  );
  assert.equal(
    previewTitle("A blue sky https://t.co/abc\nOther"),
    "A blue sky",
  );
  assert.equal(
    spotifyUrl(new URL("https://open.spotify.com/intl-in/album/abc?si=test")),
    "https://open.spotify.com/album/abc",
  );
});

test("Page and redirect checks reject local targets and non-public DNS answers", () => {
  for (const url of [
    "http://example.org",
    "https://localhost",
    "https://127.1",
    "https://[::1]",
    "https://user@example.org",
    "https://a.local",
    "https://a.com:8123",
    "//169.254.169.254/path",
  ])
    assert.equal(pageUrl(url, new URL("https://example.org")), undefined, url);
  for (const ip of [
    "127.1.1.1",
    "169.254.169.254",
    "10.1.1.1",
    "192.168.1.1",
    "100.64.0.1",
    "172.31.1.1",
    "::1",
    "0.0.0.0",
    "224.0.0.1",
  ])
    assert.equal(publicAddress(ip), false, ip);
  assert.equal(publicAddress("8.8.8.8"), true);
});

test("Automatic titles sort without modifying the original entry or overriding a manual title", () => {
  const create = (title) =>
    sharedEntry({
      id: "one",
      url: "https://example.org",
      title,
      note: "Original",
      category: "Other",
      destination: "Taste",
    });
  const manual = create("Blue"),
    auto = create("");
  const title = (item) => referenceTitle(item, "Amber");
  assert.equal(title(manual), "Blue");
  assert.equal(title(auto), "Amber");
  assert.equal(referenceTitle(auto), "example.org");
  assert.deepEqual([manual, auto].sort(compareReferences("Title A–Z", title)), [
    auto,
    manual,
  ]);
  assert.equal(auto.meta.memory.title, "");
  assert.equal(auto.meta.memory.observation, "Original");
});
