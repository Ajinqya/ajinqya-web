import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/grid-avatar.ts", import.meta.url), "utf8");
const grid = {};
new Function("exports", ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText)(grid);
const { choices, gridPortrait, readRecipe, shuffle, starter } = grid;

test("every editable option changes the rectangle-only drawing and round trips", () => {
  for (const [key, values] of Object.entries(choices)) {
    const variants = new Set();
    for (const value of values) {
      const selected = { ...starter, [key]: value };
      const recipe = readRecipe({ version: 3, ...selected });
      assert.deepEqual(recipe, selected);
      const svg = gridPortrait(recipe);
      assert.deepEqual([...new Set([...svg.matchAll(/<(\w+)/g)].map(m => m[1]))], ["svg", "title", "rect"]);
      assert.doesNotMatch(svg, /undefined|NaN|Infinity|href=|<script/);
      variants.add(svg);
    }
    assert.equal(variants.size, values.length, key);
  }
});

test("import accepts only complete choices, dropping personal data and arbitrary markup", () => {
  const base = { version: 3, ...starter };
  assert.deepEqual(readRecipe({ ...base, seed: "private", photo: "source", notes: "note", svg: "<script/>" }), starter);
  for (const bad of [null, false, {}, [], "Grid", { ...base, version: 4 }])
    assert.equal(readRecipe(bad), null);
  for (const field of Object.keys(choices)) {
    for (const bad of [undefined, null, {}, [], 1, "__proto__", '"><script/>'])
      assert.equal(readRecipe({ ...base, [field]: bad }), null);
  }
});

test("loose hair, eyewear and facial hair remain independent for every presentation", () => {
  for (const presentation of choices.presentation) {
    const initial = { ...starter, presentation, hair: "Flow" };
    assert.equal(shuffle(initial).presentation, presentation);
    const variants = new Set();
    for (const glasses of choices.glasses) {
      for (const beard of choices.beard) {
        variants.add(gridPortrait({ ...initial, glasses, beard }));
      }
    }
    assert.equal(variants.size, choices.glasses.length * choices.beard.length);
  }
});

test("the default avatar uses the same local portrait as a fresh editor", () => {
  const prefix = "data:image/svg+xml;charset=utf-8,";
  const fallback = grid.gridAvatarSrc();
  assert.ok(fallback.startsWith(prefix));
  assert.equal(decodeURIComponent(fallback.slice(prefix.length)), gridPortrait(starter));
  assert.equal(grid.gridAvatarSrc(starter), fallback);
  assert.notEqual(grid.gridAvatarSrc({ ...starter, glasses: "None" }), fallback);
  assert.equal(grid.gridAvatarSrc(), fallback);
});
