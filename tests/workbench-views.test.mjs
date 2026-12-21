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

test("Library finds links behind formatted labels and ignores unsupported marks", () => {
  const link = href => ({ type: "link", attrs: { href } });
  const label = { type: "text", text: "Read the brief", marks: [
    { type: "bold" }, link("mailto:someone@example.org"), link("https://example.org/brief"),
  ] };
  const doc = { type: "doc", content: [{ type: "blockquote", content: [
    { type: "paragraph", content: [label] },
  ] }] };
  const entry = { ...note, body: label.text, meta: { doc } };
  assert.equal(views.matches(entry, "Links"), true);
  assert.equal(views.urlOf(entry), "https://example.org/brief");
  label.marks.pop();
  assert.equal(views.matches(entry, "Links"), false);
  assert.equal(views.urlOf({ ...entry, body: capture.body }), capture.body);
});

test("only moving existing content across workspaces needs reply confirmation", () => {
  const work = { ...note, meta: { work: true } };
  for (const parent of [note, work]) {
    for (const target of [false, true])
      assert.equal(views.replyMove(false, target, parent), null);
  }
  assert.equal(views.replyMove(true, false, note), null);
  assert.equal(views.replyMove(true, true, work), null);
  assert.equal(views.replyMove(true, true, note), "Personal");
  assert.equal(views.replyMove(true, false, work), "Clueso");
});

test("recovery keeps earlier offers through edits, erasure and successive reloads", () => {
  const first = { body: "first", work: true, note: true };
  const pending = views.readRecovery(JSON.stringify(first));
  const current = { body: "second", work: false, newId: "stable", replyId: "original" };
  const reload = views.readRecovery(views.recoveryText(pending, current));
  assert.deepEqual(reload, [current, first]);
  assert.deepEqual(views.readRecovery(views.recoveryText(reload, { body: "third" })),
    [{ body: "third" }, current, first]);
  for (const erased of [undefined, { body: "" }, { body: "   " }]) {
    assert.deepEqual(views.readRecovery(views.recoveryText(pending, erased)), [first]);
    assert.equal(views.recoveryText([], erased), null);
  }
  assert.deepEqual(views.readRecovery(null), []);
  assert.throws(() => views.readRecovery('[{"body":false}]'));
});

test("note names follow the first nonempty H1 until explicitly renamed", () => {
  const text = value => ({ type: "text", text: value });
  const heading = (level, ...content) => ({ type: "heading", attrs: { level }, content });
  const doc = { type: "doc", content: [
    { type: "paragraph", content: [text("Introduction")] },
    heading(2, text("Subtitle")), heading(1),
    { type: "workbenchColumns", content: [
      { type: "workbenchColumn", content: [
        heading(1, text("First "), { ...text("title"), marks: [{ type: "bold" }] }),
      ] },
    ] },
    heading(1, text("Later")),
  ] };
  assert.equal(views.noteTitle({ doc }), "First title");
  assert.equal(views.noteTitle({ doc, draftName: "Manual" }), "Manual");
  assert.equal(views.noteTitle({ doc: { content: [heading(2, text("Subtitle"))] } }), undefined);
});

test("header titles stop at a whole word for both the cap and the available width", () => {
  const prefix = "A title ".repeat(7);
  assert.equal(views.headerTitle(prefix + "continues here"), prefix.trimEnd() + "…");
  const fits = text => text.length <= 13;
  assert.equal(views.headerTitle("Today, we’re writing", fits), "Today, we’re…");
  assert.equal(views.headerTitle("Today, we’re writing", text => text.length < 13), "Today,…");
  assert.equal(views.headerTitle("A short note", fits), "A short note");
});

test("the header includes the ellipsis in its 60-character limit without splitting emoji", () => {
  const prefix = "a".repeat(58) + "👩🏽‍💻";
  assert.equal(views.headerTitle(prefix + "b"), prefix + "b");
  assert.equal(views.headerTitle(prefix + "bc"), prefix + "…");
  assert.equal(views.headerTitle("a".repeat(60)), "a".repeat(60));
  assert.equal(views.headerTitle("a".repeat(61)), "a".repeat(59) + "…");
});
