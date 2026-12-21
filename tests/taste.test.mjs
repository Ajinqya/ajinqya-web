import assert from "node:assert/strict";
import test from "node:test";
import {
  inferKind,
  kindOf,
  planImport,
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
