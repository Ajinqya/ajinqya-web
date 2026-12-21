import assert from "node:assert/strict";
import test from "node:test";
import {
  findRelated,
  passagesFor,
  rankConnections,
} from "../src/app/workbench/semantic.ts";
import { thoughtGraph } from "../src/app/workbench/thought-graph.ts";

const note = (id, body, meta = {}) => ({ id, body, meta, revision: 1 });
const scan = (items, embed) =>
  findRelated(items, new AbortController().signal, embed);

test("Only eligible Personal passages reach the local model", async () => {
  const seen = [];
  const items = [
    note("test", "Hey hey hey"),
    note("sample", "Test for a prototype"),
    note("short", "d"),
    note("work", "Confidential work discussion", { work: true }),
    note("draft", "Unfinished draft for Saturday", { draft: true }),
    note("file", "Three word picture.png", {
      files: [{ name: "Three word picture.png" }],
    }),
    note("ok", "Explore a new instrument. https://example.com/private"),
  ];
  assert.deepEqual(
    await scan(items, async (text) => {
      seen.push(text);
      return [1, 0];
    }),
    [],
  );
  assert.deepEqual(seen, ["Explore a new instrument."]);
  assert.equal(
    passagesFor(
      note(
        "long",
        Array.from({ length: 90 }, (_, i) => "A different sentence " + i).join(
          "\n",
        ),
      ),
    ).length,
    64,
  );
});

test("Related passages without shared words survive unrelated paragraphs and never change entries", async () => {
  const a = note("a", "My bicycle needs repair.\nConvert speech to text.");
  const b = note("b", "I use dictation on mobile.");
  const items = [a, b],
    before = structuredClone(items);
  const matches = await scan(items, async (text) =>
    text.includes("bicycle") ? [0, 1] : [1, 0],
  );
  assert.equal(matches.length, 1);
  assert.deepEqual(matches[0].evidence, [
    "Convert speech to text.",
    "I use dictation on mobile.",
  ]);
  assert.deepEqual(items, before);
  assert.equal(thoughtGraph(items, matches).edges.length, 1);
  assert.equal(thoughtGraph([a], matches).edges.length, 0);
  assert.equal(
    thoughtGraph([a, { ...b, revision: 2 }], matches).edges.length,
    0,
  );
  for (const meta of [
    { hiddenLinks: ["a"] },
    { links: ["a"] },
    { replyTo: "a" },
  ])
    assert.deepEqual(await scan([a, { ...b, meta }], async () => [1, 0]), []);
});

test("Lexical overlap alone cannot create a suggested connection", () => {
  const indexed = (id, vector) => ({
    entry: note(id, ""),
    passages: [{ text: "Shared subject example", vector }],
  });
  assert.equal(
    rankConnections([indexed("a", [1, 0]), indexed("b", [0, 1])]).length,
    0,
  );
  assert.equal(
    rankConnections([indexed("a", [1, 0]), indexed("b", [0.35, 0.937])]).length,
    1,
  );
});

test("An interrupted scan never returns deleted thoughts", async () => {
  const controller = new AbortController();
  await assert.rejects(
    findRelated(
      [note("a", "A longer note. With another sentence.")],
      controller.signal,
      async () => {
        controller.abort();
        return [1, 0];
      },
    ),
    { name: "AbortError" },
  );
});

test("Weak similarities need an uncommon topic and remain labelled", async () => {
  const items = [
    note("a", "Restore an upright piano with walnut panels."),
    note("b", "Plant a walnut tree."),
  ];
  const embed = async (text) =>
    text.startsWith("Plant") ? [0.15, 0.989] : [1, 0];
  assert.equal((await scan(items, embed))[0].topic, "walnut");
  const results = await scan(
    [...items, note("c", "Sketch a walnut shell.")],
    embed,
  );
  assert.ok(results.every((m) => !m.topic));
});
