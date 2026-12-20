import assert from "node:assert/strict";
import test from "node:test";
import { aliases, drawing, iconNames, objectName } from "../src/lib/icon-drawings.ts";

test("the icon picker lists each object once and saved choices still resolve", () => {
  assert.equal(new Set(iconNames).size, iconNames.length);
  for (const alias of Object.keys(aliases)) {
    assert.ok(!iconNames.includes(alias));
    assert.ok(iconNames.includes(objectName(alias)));
  }
  assert.equal(objectName("Queue"), "bookmark");
  assert.equal(objectName("Settings"), objectName("settings"));
  assert.equal(objectName("Drafts"), "pencil");
  assert.equal(objectName("close"), "x");
});

test("the compact panel keeps the same closed frame and centres a half-height divider", () => {
  for (let size = 12; size <= 24; size++) {
    const { path, grid } = drawing("open-panel", size);
    const expanded = drawing("Sidebar", size);
    assert.equal(grid, expanded.grid);
    const [frame, inset, ...extra] = path.slice(1).split("M");
    const [outline, divider] = expanded.path.slice(1).split("M");
    assert.match(frame, /Z$/);
    assert.equal(frame, outline);
    assert.match(inset, /^[\d.]+ [\d.]+V[\d.]+$/);
    const [x, top, bottom] = divider.split(/[ V]/).map(Number);
    const gap = (bottom - top) / 4;
    assert.deepEqual(inset.split(/[ V]/).map(Number), [x, top + gap, bottom - gap]);
    assert.equal(top + bottom, grid);
    assert.deepEqual(extra, []);
  }
});

test("all objects have a 20px master and fit only on their intended canvas", () => {
  for (const name of iconNames) {
    assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    const master = drawing(name, 20);
    assert.equal(master.grid, 20);
    assert.deepEqual(drawing(name, 24), master);
    for (const size of [14, 16, 18, 20]) {
      const { grid, path } = drawing(name, size);
      assert.ok(grid === size || grid === 20, name);
      assert.match(path, /^M[\d.]/, name);
      assert.doesNotMatch(path, /undefined|NaN/, name);
    }
  }
  assert.equal(drawing("Home", 18).grid, 18);
  assert.equal(drawing("paperclip", 16).grid, 16);
  assert.equal(drawing("tag", 14).path.match(/M/g).length, 1);
  assert.equal(drawing("tag", 16).path.match(/M/g).length, 2);
});
