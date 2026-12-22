import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { featureId, latestFeatures, parseChanges, projects } from "../src/lib/changelog.ts";

test("The changelog ignores navigation and templates, resets types and preserves link text", () => {
  const source = [
    "# Project", "- Navigation", "## 2026-12-20", "### Fixed",
    "- [Keyboard](guide.md#keys) and `Escape`.", "## 2026-12-19",
    "- Added a view.", "- Removed a button.", "- A new default.",
    "## Unreleased", "- Placeholder",
  ];
  const changes = parseChanges(source.join("\r\n"), "Test");
  assert.deepEqual(changes.map(({ date, kind, text }) => [date, kind, text]), [
    ["2026-12-20", "Fixed", "Keyboard and Escape."],
    ["2026-12-19", "Added", "Added a view."],
    ["2026-12-19", "Removed", "Removed a button."],
    ["2026-12-19", "Changed", "A new default."],
  ]);
});

test("Each published update has its own illustration across all project histories", () => {
  const illustrated = new Map();
  for (const [file, project] of Object.entries(projects)) {
    const source = readFileSync(new URL("../docs/changes/" + file + ".md", import.meta.url), "utf8");
    for (const item of parseChanges(source, project)) {
      const label = project + " / " + (item.title ?? item.text);
      assert.ok(item.preview, label + " needs a recognised preview marker");
      assert.ok(!illustrated.has(item.preview),
        label + " reuses " + item.preview + " from " + illustrated.get(item.preview));
      illustrated.set(item.preview, label);
    }
  }
});

test("Each project bullet appears once under a real calendar date", () => {
  for (const [file, name] of Object.entries(projects)) {
    const source = readFileSync(new URL("../docs/changes/" + file + ".md", import.meta.url), "utf8");
    const changes = parseChanges(source, name);
    assert.ok(changes.length, name);
    assert.equal(changes.length, source.match(/^- /gm).length, name);
    for (const item of changes) {
      assert.equal(item.project, name);
      assert.equal(new Date(item.date).toISOString().slice(0, 10), item.date);
      assert.doesNotMatch(item.text, /\]\(|`/);
    }
  }
});

test("Grouped release notes show one headline and keep supporting bullets in Markdown", () => {
  const source = [
    "## 2026-12-20", "### Added", "- **New colours** Search by name.",
    "  - Changed the palette.", "  - Added a shortcut.",
  ];
  assert.deepEqual(parseChanges(source.join("\n"), "Studio"), [{
    project: "Studio", date: "2026-12-20", kind: "Added",
    title: "New colours", text: "Search by name.",
  }]);
});

test("New in Workbench keeps the first three additions and skips unrelated updates", () => {
  const feature = { project: projects.workbench, kind: "Added", date: "2026-12-20", text: "Details" };
  const additions = ["A / B", "Two", "Three", "Four"].map(title => ({ ...feature, title }));
  const other = [
    { ...feature, project: projects.voice },
    ...["Changed", "Fixed", "Removed"].map(kind => ({ ...feature, kind })),
  ];
  assert.deepEqual(latestFeatures(other), []);
  assert.deepEqual(latestFeatures([...other, ...additions]), additions.slice(0, 3));
  assert.equal(featureId(additions[0]), "2026-12-20-A%20%2F%20B");
  assert.equal(featureId({ ...additions[0], text: "Revised" }), featureId(additions[0]));
  assert.notEqual(featureId({ ...additions[0], date: "2026-12-21" }), featureId(additions[0]));
});

test("Artwork metadata stays out of the headline, body and feature link", () => {
  const source = "## 2026-12-20\n### Added\n- **New feature** Read more.";
  const [plain] = parseChanges(source, projects.workbench);
  for (const name of ["sheets", "avatar", "sound", "unknown"]) {
    const [change] = parseChanges(source + " <!-- preview: " + name + " --> ", projects.workbench);
    assert.equal(change.preview, name === "unknown" ? undefined : name);
    assert.equal(change.text, plain.text);
    assert.equal(featureId(change), featureId(plain));
  }
});
