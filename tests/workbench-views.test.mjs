import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(
  new URL("../src/app/workbench/entry-views.ts", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
});
const views = {};
new Function("exports", compiled.outputText)(views);

const note = {
  id: "one",
  kind: "note",
  body: "Typeface study",
  updated: "2026-12-17T05:00Z",
  meta: {
    created: "2026-12-12T05:00Z",
    draft: true,
    collections: ["Letters", "References"],
  },
};
const capture = {
  id: "two",
  kind: "inbox",
  body: "https://example.com",
  updated: "2026-12-14T05:00Z",
  meta: {
    queued: true,
    attention: true,
    files: [{ name: "Proof.png", type: "image/png" }],
    collections: ["References"],
  },
};

test("Stream excludes drafts and preserves creation order across edits", () => {
  const sent = { ...note, meta: { ...note.meta, draft: false } };
  const items = [capture, note, sent];
  assert.deepEqual(views.streamDays(items), [[sent], [capture]]);
  assert.deepEqual(items, [capture, note, sent]);
});

test("a burst stays together until a gap, a reply or a workspace change", () => {
  const first = { ...capture, id: "first" };
  const next = { ...capture, id: "next", updated: "2026-12-14T05:04Z" };
  const later = { ...capture, id: "later", updated: "2026-12-14T05:09Z" };
  const reply = { ...later, id: "reply", meta: { replyTo: first.id } };
  const work = { ...later, id: "work", meta: { work: true } };
  assert.deepEqual(views.clusterMessages([first, next, later, reply, work]), [
    [first, next],
    [later],
    [reply],
    [work],
  ]);
});

test("Library filters can overlap without duplicating or moving entries", () => {
  for (const filter of ["All", "Links", "Files", "Attention", "Queue"])
    assert.ok(views.matches(capture, filter), filter);
  assert.ok(views.matches(note, "Drafts"));
  assert.ok(!views.matches(capture, "Drafts"));
  assert.ok(views.matches(note, "All"));
  assert.ok(views.matches(capture, "All"));
  assert.deepEqual(views.collectionNames([note, capture]), [
    "Letters",
    "References",
  ]);
});

test("search includes text, file names and collections", () => {
  const items = [note, capture];
  assert.deepEqual(views.searchEntries(items, " typeface "), [note]);
  assert.deepEqual(views.searchEntries(items, "PROOF"), [capture]);
  assert.deepEqual(views.searchEntries(items, "references"), items);
});

test("dictation separates adjacent words without doubling spaces", () => {
  assert.equal(views.dictatedText("start", "hello", "end"), " hello ");
  assert.equal(views.dictatedText("start ", " hello", " end"), "hello");
  assert.equal(views.dictatedText("", "hello", ""), "hello");
});

test("dictation uses the latest hypothesis without duplicating earlier words", () => {
  const result = (transcript) => [{ transcript }];
  const first = result(" A thought ");
  assert.equal(
    views.speechSnapshot([first, result("on type")]),
    "A thought on type",
  );
  assert.equal(
    views.speechSnapshot([first, result("on typography")]),
    "A thought on typography",
  );
  assert.equal(views.speechSnapshot([]), "");
});
