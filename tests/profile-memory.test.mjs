import { test } from "node:test";
import assert from "node:assert/strict";
import {
  pageIds,
  styleEntry,
  suggestions,
} from "../src/app/workbench/memory.ts";

test("Only sent, independent Personal notes can be suggested", () => {
  for (let mask = 0; mask < 16; mask++) {
    const meta = {
      work: !!(mask & 1),
      draft: !!(mask & 2),
      replyTo: mask & 4 ? "id" : undefined,
      memory: mask & 8 ? {} : undefined,
    };
    for (const body of ["I love this", "I prefer air", "Try this #memory"]) {
      const note = { id: "a", body, meta };
      assert.equal(suggestions([note], []).length, mask === 0 ? 1 : 0);
      assert.equal(
        suggestions([note], [{ meta: { memory: { sourceId: "a" } } }]).length,
        0,
      );
    }
  }
  assert.equal(suggestions([{ id: "x", body: "Ordinary note" }], []).length, 0);
  assert.equal(
    suggestions(
      [{ id: "x", body: "Ordinary note", meta: { collections: ["Memory"] } }],
      [],
    ).length,
    1,
  );
});
test("Markdown stays in memory metadata with a stable ID and revision per page", () => {
  assert.equal(new Set(Object.values(pageIds)).size, 3);
  for (const page of Object.keys(pageIds)) {
    const a = styleEntry(page, "# Heading");
    const b = styleEntry(page, "## Edited\n  ", a);
    assert.equal(a.id, b.id);
    assert.equal(a.id, styleEntry(page, "other device").id);
    assert.equal(b.revision, 2);
    assert.equal(b.body, "Memory");
    assert.equal(b.meta.memory.observation, "## Edited\n  ");
  }
});

test("Profile notes round-trip Markdown and respect newer source edits", async () => {
  const { openPage, exportPage } = await import("../src/app/workbench/style-markdown.ts");
  const text = "# Taste\n\n## Colour\n\nRead [Taste](/workbench#taste).\n\n- **Ink**\n- Paper";
  const doc = openPage(text);
  assert.equal(exportPage(doc), text);
  assert.equal(openPage(text, doc), doc);
  assert.equal(exportPage(openPage("# Revised", doc)), "# Revised");
  assert.equal(openPage("", doc), undefined);
  const columns = {
    type: "doc",
    content: [{ type: "workbenchColumns", content: ["One", "Two"].map(word => ({
      type: "workbenchColumn", content: openPage(word).content,
    })) }],
  };
  assert.equal(exportPage(columns), "One\n\nTwo");
  assert.equal(openPage("One\n\nTwo", columns), columns);
});
