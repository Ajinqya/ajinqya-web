import assert from "node:assert/strict";
import test from "node:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { drawing, iconNames } from "../src/lib/icon-drawings.ts";
import {
  changeParts, contours, initialFrame, move, resultPath, scale, sizes, validFrame,
} from "../src/lib/icon-transforms.ts";
import { localRequest, saveDrawing } from "../src/lib/icon-storage.ts";

test("every drawing can be split, moved and scaled on each canvas", () => {
  for (const name of iconNames) {
    for (const size of sizes) {
      const source = drawing(name, size);
      const start = initialFrame(source, size);
      const all = start.parts.map((_, i) => i);
      assert.ok(validFrame(start), name);
      if (source.grid === size) {
        assert.equal(resultPath(source, size, start).replaceAll(" ", ""), source.path.replaceAll(" ", ""));
      }
      const resized = scale(move(start, all, 0.25, -0.125), all, 5, 5, 1.5, 0.75);
      for (const path of contours(source, size, resized)) {
        assert.match(path, /^M/);
        assert.doesNotMatch(path, /NaN|undefined|Infinity/);
      }
    }
  }
});

test("a grouped translation preserves the tray and relative segments", () => {
  const source = { grid: 20, path: "M9.5 3V13.4M5.5 9.75l4 4L13.5 9.75M3.5 13.5V15" };
  const moved = move(initialFrame(source, 20), [0, 1], 0.5, 0);
  assert.equal(resultPath(source, 20, moved), "M10 3V13.4M6 9.75l4 4L14 9.75M3.5 13.5V15");
  const hidden = changeParts(moved, [2], p => ({ ...p, hidden: true }));
  assert.equal(resultPath(source, 20, hidden), "M10 3V13.4M6 9.75l4 4L14 9.75");
  assert.equal(moved.parts[2].hidden, false);
});

test("resizing about an anchor scales arc radii but leaves flags intact", () => {
  const source = { grid: 20, path: "M5 10A2 4 0 1 0 9 10a2 4 0 1 0 -4 0Z" };
  const next = scale(initialFrame(source, 20), [0], 5, 10, 2, 0.5);
  assert.equal(resultPath(source, 20, next), "M5 10A4 2 0 1 0 13 10a4 2 0 1 0 -8 0Z");
});

test("nudge amounts are in target pixels when reusing a different grid", () => {
  const shape = { grid: 16, path: "M2 2H10" };
  const start = initialFrame(shape, 16);
  assert.equal(resultPath(shape, 20, move(start, [0], 0.125, 0)), "M2.625 2.5H12.625");
  assert.equal(validFrame(move(start, [0], Infinity, 0)), false);
  assert.equal(validFrame(scale(start, [0], 1, 1, 0, 1)), false);
  assert.equal(validFrame(changeParts(start, [0], p => ({ ...p, hidden: true }))), false);
});

test("only same-origin, loopback development pages can request a library write", () => {
  const headers = new Headers({
    host: "localhost:3000", origin: "http://localhost:3000",
    "sec-fetch-site": "same-origin", "content-type": "application/json",
  });
  assert.ok(localRequest(headers, "development"));
  assert.equal(localRequest(headers, "production"), false);
  headers.set("origin", "http://example.org");
  assert.equal(localRequest(headers, "development"), false);
  headers.set("host", "example.org");
  assert.equal(localRequest(headers, "development"), false);
});

test("apply writes only the fit, logs why, and rejects stale data", t => {
  const root = mkdtempSync(join(tmpdir(), "icon-store-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "src/lib"), { recursive: true });
  mkdirSync(join(root, "docs"));
  const file = join(root, "src/lib/icon-paths.json");
  const before = { grid: 20, path: "M5 4V16" };
  writeFileSync(file, JSON.stringify({ line: { 20: before.path }, sibling: { 20: "M1 5H10" } }));
  const frame = move(initialFrame(before, 16), [0], 0.25, 0);
  const edit = { name: "line", size: 16, before, reference: before, frame,
    after: resultPath(before, 16, frame), reason: "Balance the left edge." };
  assert.ok(saveDrawing(root, edit));
  assert.equal(saveDrawing(root, edit), false);
  assert.equal(saveDrawing(root, { ...edit, name: "__proto__" }), false);
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), {
    line: { 16: "M4.25 3.2V12.8", 20: before.path }, sibling: { 20: "M1 5H10" },
  });
  const { date, ...saved } = JSON.parse(readFileSync(join(root, "docs/icon-adjustments.jsonl"), "utf8"));
  assert.ok(Date.parse(date));
  assert.deepEqual(saved, edit);
});
