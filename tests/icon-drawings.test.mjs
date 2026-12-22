import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { aliases, drawing, iconNames, objectName } from "../src/lib/icon-drawings.ts";

test("the icon picker lists each object once and saved choices still resolve", () => {
  assert.equal(new Set(iconNames).size, iconNames.length);
  for (const alias of Object.keys(aliases)) {
    assert.ok(!iconNames.includes(alias));
    assert.ok(iconNames.includes(objectName(alias)));
  }
  assert.equal(objectName("Queue"), "bookmark");
  assert.equal(objectName("Graph"), "connected-circles");
  assert.equal(objectName("Settings"), objectName("settings"));
  assert.equal(objectName("Drafts"), "pencil");
  assert.equal(objectName("close"), "x");
});

test("small and intermediate controls keep the detail level of the compact fit", () => {
  for (const name of iconNames) {
    for (const [fit, sizes] of [[14, [10, 11, 12, 13, 15]], [16, [17]], [18, [19]]]) {
      for (const size of sizes) assert.deepEqual(drawing(name, size), drawing(name, fit), name);
    }
  }
  assert.equal(drawing("tag", 12).path.match(/M/g).length, 1);
  assert.equal(drawing("code", 15).path.match(/M/g).length, 2);
  assert.equal(drawing("code", 20).path.match(/M/g).length, 3);
});

test("the offline tuner's header uses the shared waveform at its rendered size", () => {
  const page = readFileSync(new URL("../public/tuner/index.html", import.meta.url), "utf8");
  const header = page.match(/<h1>([\s\S]*?)<\/h1>/)[1];
  const { path, grid } = drawing("waveform", 24);
  assert.ok(header.includes(`viewBox="0 0 ${grid} ${grid}"`));
  assert.ok(header.includes(`d="${path}"`));
  assert.ok(header.includes('vector-effect="non-scaling-stroke"'));
});

test("download arrows stay centred over their trays at every fit", () => {
  for (const size of [14, 16, 18, 20]) {
    const { path } = drawing("download", size);
    const [shaft, head, tray] = path.slice(1).split("M");
    const middle = Number(shaft.split(" ")[0]);
    const left = part => Number(part.split(" ")[0]);
    const rightWing = Number(head.match(/L([\d.]+) [\d.]+$/)[1]);
    const rightWall = Number(tray.match(/ ([\d.]+) [\d.]+V[\d.]+$/)[1]);
    assert.equal(left(head) + rightWing, middle * 2);
    assert.equal(left(tray) + rightWall, middle * 2);
  }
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

test("the tongue and crease meet a single mouth arc in every fitted drawing", () => {
  for (const size of [14, 16, 18, 20]) {
    const { path, grid } = drawing("tongue", size);
    assert.equal(grid, size);
    const [mouth, tongue, crease, ...extra] = path.slice(1).split("M");
    assert.deepEqual(extra, []);
    assert.match(mouth, /^[\d.]+ [\d.]+A[\d.]+ [\d.]+ 0 0 0 [\d.]+ [\d.]+$/);
    assert.match(tongue, /^[\d.]+ [\d.]+V[\d.]+A[\d.]+ [\d.]+ 0 0 0 [\d.]+ [\d.]+V[\d.]+$/);
    assert.match(crease, /^[\d.]+ [\d.]+V[\d.]+$/);
    const [left, top, rx, ry, , , , right, end] = mouth.split(/[ A]/).map(Number);
    assert.equal(rx, ry);
    assert.equal(left + right, size);
    assert.equal(top, end);
    const [x, y, base, radius, , , , , x2, , y2] = tongue.split(/[ VA]/).map(Number);
    const [middle, start, stop] = crease.split(/[ V]/).map(Number);
    assert.equal(middle, size / 2);
    assert.equal(x + x2, size);
    const centreY = top - Math.sqrt(rx ** 2 - (middle - left) ** 2);
    for (const [px, py] of [[x, y], [x2, y2], [middle, start]]) {
      assert.ok(Math.abs(Math.hypot(px - middle, py - centreY) - rx) < 0.001);
    }
    assert.ok(stop > start && base + radius - stop > 1);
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
