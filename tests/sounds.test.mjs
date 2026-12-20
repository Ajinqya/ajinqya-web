import assert from "node:assert/strict";
import test from "node:test";
import { glass, wood, synth } from "@anaarsonist/ruido/themes";
import { cues, defaults, interactions, levels, readMap, themes } from "../src/app/workbench/sound-map.ts";

test("Every Ruido sound can be assigned independently at each emphasis", () => {
  const library = { Glass: glass, Wood: wood, Synth: synth };
  assert.deepEqual(themes, Object.keys(library));
  assert.deepEqual(levels, ["subtle", "normal", "strong"]);
  for (const theme of themes) {
    assert.deepEqual([...cues].sort(), Object.keys(library[theme].cues).sort());
    for (const cue of cues) {
      for (const emphasis of levels) {
        for (const key of interactions) {
          const choice = { cue, theme, emphasis };
          assert.deepEqual(readMap(JSON.stringify({ [key]: choice })), { ...defaults, [key]: choice });
        }
      }
    }
  }
});

test("Mute survives reload and invalid choices only reset the affected interaction", () => {
  assert.deepEqual(readMap("{"), defaults);
  assert.deepEqual(readMap(null), defaults);
  for (const key of interactions) {
    assert.deepEqual(readMap(JSON.stringify({ [key]: null })), { ...defaults, [key]: null });
  }
  const reply = { cue: "open", theme: "Wood", emphasis: "normal" };
  for (const field of Object.keys(reply)) {
    const saved = { reply, navigate: null, send: { ...reply, [field]: "invalid" } };
    assert.deepEqual(readMap(JSON.stringify(saved)), { ...defaults, reply, navigate: null });
  }
});
