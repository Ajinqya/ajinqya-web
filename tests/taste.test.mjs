import assert from "node:assert/strict";
import test from "node:test";
import {
  inferKind,
  kindOf,
  planImport,
  sharedEntry,
} from "../src/app/workbench/taste-model.ts";
import { suggestions } from "../src/app/workbench/memory.ts";

test("Taste suggests categories for known hosts and respects explicit choices", () => {
  for (const [host, kind] of [
    ["open.spotify.com", "Song"],
    ["youtu.be", "Video"],
    ["m.youtube.com", "Video"],
    ["www.pinterest.com", "Visual"],
    ["pin.it", "Visual"],
    ["notspotify.com", "Other"],
    ["youtube.com.example.org", "Other"],
  ]) {
    assert.equal(inferKind("https://" + host + "/example"), kind);
  }
  assert.equal(
    kindOf({
      meta: { memory: { category: "Typeface", url: "https://pin.it/abc" } },
    }),
    "Typeface",
  );
  assert.equal(
    kindOf({ meta: { files: [{ type: "image/png" }], memory: { url: "" } } }),
    "Visual",
  );
  assert.equal(kindOf({ meta: { memory: { url: "" } } }), "Other");
});

test("Folder import keeps collections, skips hidden files, checks size and avoids repeats", () => {
  const file = {
    name: "art.png",
    type: "image/png",
    size: 20 * 1024 * 1024,
    lastModified: 12,
    webkitRelativePath: "Visual taste/UI/art.png",
  };
  const plan = planImport(
    [
      file,
      file,
      { ...file, webkitRelativePath: "Visual taste/Motion/art.png" },
      { ...file, webkitRelativePath: "Visual taste/.private/art.png" },
      { ...file, size: file.size + 1 },
      { ...file, type: "application/pdf" },
      { ...file, size: 0 },
    ],
    [],
  );
  assert.deepEqual(
    plan.ready.map((r) => r.collection),
    ["UI", "Motion"],
  );
  assert.equal(plan.skipped.length, 4);
  const stored = { meta: { memory: { importKey: plan.ready[0].key } } };
  assert.equal(planImport([file], [stored]).ready.length, 0);
  assert.equal(
    planImport([{ ...file, lastModified: 13 }], [stored]).ready.length,
    1,
  );
});
test("Taste suggestions include explicit tags and exclude work and draft notes", () => {
  const notes = ["#taste", "#memory", "#tasteful"].map((body, id) => ({
    id,
    body,
    updated: "2026-12-21",
  }));
  assert.equal(suggestions(notes, []).length, 2);
  for (const meta of [{ work: true }, { draft: true }, { replyTo: "x" }])
    assert.equal(
      suggestions(
        notes.map((n) => ({ ...n, meta })),
        [],
      ).length,
      0,
    );
});

test("Taste sorts by capture, edit or visible title and keeps filenames private", async () => {
  const { compareReferences, referenceTitle } = await import("../src/app/workbench/taste-model.ts");
  const entries = ["Study 10", "Study 2", "photo.jpg"].map((title, i) => ({
    updated: String(3 - i),
    meta: { created: String(i), files: [{ name: "photo.jpg" }], memory: { title, url: "" } },
  }));
  assert.equal(referenceTitle(entries[2]), "Untitled");
  for (const [order, indexes] of [
    ["Newest first", [2, 1, 0]],
    ["Oldest first", [0, 1, 2]],
    ["Recently updated", [0, 1, 2]],
    ["Title A–Z", [1, 0, 2]],
  ]) assert.deepEqual([...entries].sort(compareReferences(order)), indexes.map(i => entries[i]));
});

test("shortcut writes either a private reference or a Personal Stream message", () => {
  const share = { id: "test", url: "https://spotify.link/song", note: "  The bridge  ", title: "  Track  ", category: "Other" };
  assert.equal(inferKind(share.url), "Song");
  assert.equal(inferKind("https://instagram.com/reel/abc/"), "Video");
  assert.equal(inferKind("https://in.pinterest.com/pin/12345"), "Visual");
  const entry = sharedEntry({ ...share, destination: "Taste" });
  assert.equal(entry.body, "Memory");
  assert.equal(entry.meta.work, false);
  assert.deepEqual(entry.meta.memory, { category: "Other", title: "Track", url: share.url, observation: "The bridge" });
  const plain = sharedEntry({...share, destination: "Taste", title: "", note: " "});
  assert.equal(plain.meta.memory.observation, "");
  const stream = sharedEntry({ ...share, destination: "Stream" });
  assert.equal(stream.kind, "inbox");
  assert.equal(stream.meta.work, false);
  assert.equal(stream.meta.memory, undefined);
  assert.equal(stream.body, "Track\n" + share.url + "\nThe bridge");
});
