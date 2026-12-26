import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";
import { loadSource, brand, foundations, appearance, colors, wb, studio } from "../scripts/workbench-design.mjs";
const require = createRequire(import.meta.url);
const resolve = (changes, item = appearance.builtins[0]) => wb.resolveFoundation(item, ["#7565ea","#9484ec"],changes);
const direction = {
  name: "Workbench", value: appearance.builtins[0].value,
  brands: ["#7565ea", "#9484ec"], changes: {}, narrow: 100,
};

test("Linked corners share a centre until the available radius runs out", () => {
  function check(parent, child, distance, inputs) {
    const valid = parent <= distance ? child === 0 : child + distance === parent;
    if (!valid) assert.fail(JSON.stringify({ inputs, parent, child, distance }));
  }
  for (let frame = 0; frame <= 48; frame++) {
    for (let border = 0; border <= 3; border++) {
      for (let frameInset = 4; frameInset <= 24; frameInset++) {
        for (let panelInset = 4; panelInset <= 24; panelInset++) {
          const inputs = { frame, border, frameInset, panelInset };
          const { panel, surface } = studio.cornerValues(inputs);
          check(frame, panel, frameInset + border, inputs);
          check(panel, surface, panelInset + border, inputs);
        }
      }
    }
  }
});

test("Explicit radii including zero survive parent edits until relinked", () => {
  for (let override = 0; override <= 48; override++) {
    for (const frame of [0, 24, 48]) {
      const settings = { ...studio.cornerDefaults, frame, panel: override, surface: override };
      const fixed = studio.cornerValues(settings);
      assert.equal(fixed.panel, override);
      assert.equal(fixed.surface, override);
      const linked = studio.cornerValues({ ...settings, surface: undefined });
      assert.equal(linked.surface, Math.max(0, override - settings.panelInset - settings.border));
      const independent = studio.cornerValues({ ...settings, panel: undefined });
      assert.equal(independent.surface, override);
      assert.equal(independent.panel, Math.max(0, frame - settings.frameInset - settings.border));
    }
  }
});

test("Three nested corners follow each real inset until individually overridden", () => {
  const radii = changes => {
    const { frame, panel, surface } = studio.cornerValues({ ...studio.cornerDefaults, ...changes });
    return [frame, panel, surface];
  };
  assert.deepEqual(radii({}), [24, 15, 6]);
  assert.deepEqual(radii({ frame: 32 }), [32, 23, 14]);
  assert.deepEqual(radii({ frameInset: 4, panelInset: 12, border: 2 }), [24, 18, 4]);
  assert.deepEqual(radii({ frame: 4 }), [4, 0, 0]);
  assert.deepEqual(radii({ frame: 32, panel: 0 }), [32, 0, 0]);
  assert.deepEqual(radii({ frame: 40, panel: 12 }), [40, 12, 3]);
  assert.deepEqual(radii({ frame: 40, panel: undefined, surface: 11 }), [40, 31, 11]);
});

test("Graphite retains reviewed tooltips, sliders and menus without changing shared recipes", () => {
  const direction = studio.workbenchDirection;
  const [saved] = studio.revisions(JSON.stringify([{
    schema: 1, id: "controls", parent: null, created: "today", rationale: "", direction,
  }]));
  const c = saved.direction.changes;
  assert.deepEqual(c.tooltip, { variant: "Inverted", radius: 0, delay: 150, duration: 120 });
  assert.equal(wb.tooltipRecipe(c).delay, 150);
  assert.equal(wb.tooltipRecipe({}).delay, 300);
  assert.deepEqual(c.slider, {
    track: 2, thumb: 12, growth: 0,
    roles: { rail: "border-neutral-subtle", fill: "bg-brand-strong", handle: "bg-brand-strong" },
  });
  assert.equal(wb.sliderDefaults.thumb, 14);
  assert.deepEqual(wb.menuRecipe(c).surface, { ...wb.menuRecipe({}).surface, inset: 3, radius: 0 });
  assert.equal(wb.menuRecipe({}).surface.inset, 4);
  assert.equal(wb.menuRole("fill", c), "bg-neutral");
  assert.equal(wb.menuRole("icon", c), "icon-neutral-normal");
  const { issues, blocked } = studio.resolveDirection(saved.direction);
  assert.equal(blocked, false);
  assert.ok(!issues.some(issue => issue.includes("dark · Menu / Icons")));
});

test("Graphite keeps the tab fills and medium corners local to the product", () => {
  const d = studio.workbenchDirection;
  const c = d.changes;
  const { pair, issues } = studio.resolveDirection(d);
  assert.deepEqual(c.tabs.roles, { selection: "bg-neutral", track: "bg-neutral-normal" });
  for (const size of wb.tabSizes) {
    assert.equal(wb.tabRecipe(c, size).radius, 0);
    assert.equal(wb.tabRecipe(c, size).trackRadius, 0);
  }
  assert.equal(wb.tabRecipe({}).trackRadius, 0);
  assert.equal(c.tabs.sizes.sm.radius, 0);
  assert.deepEqual(studio.cornerValues(d.corners), {
    frame: 24, frameInset: 8, panel: 16, panelInset: 8, surface: 8, border: 0, composer: 0,
  });
  const vars = studio.variables(d, pair, "light");
  for (const part of ["button", "input", "select"])
    assert.equal(vars["--" + part + "-md-radius"], "1px");
  assert.equal(vars["--tab-md-radius"], "0px");
  assert.equal(vars["--tab-md-track-radius"], "0px");
  assert.equal(vars["--tab-selection"], "var(--bg-neutral)");
  assert.equal(vars["--tab-track"], "var(--bg-neutral-normal)");
  assert.ok(issues.some(issue => issue.includes("Tabs / Unselected / rest: 3.47")));
});

test("Corner drafts preserve links, independent controls and square overrides", () => {
  const d = structuredClone(studio.workbenchDirection);
  const save = () => studio.revisions(JSON.stringify([{
    schema: 1, id: "corners", created: "today", rationale: "", direction: d,
  }]))[0].direction;
  assert.deepEqual(save().changes, d.changes);
  d.changes = studio.sizeGroup(d.changes, "md", { radius: 0 });
  assert.equal(wb.tabRecipe(save().changes).trackRadius, 0);
  d.corners = { ...d.corners, frame: 32, surface: 0, composer: 18 };
  d.changes = studio.sizeGroup(d.changes, "md", { radius: 6 });
  assert.deepEqual(save().corners, d.corners);
  const css = studio.cssExport(save());
  for (const [name, n] of Object.entries({
    "corner-frame": 32, "corner-panel": 24, "corner-surface": 0, "radius-outer": 18,
    "tab-md-track-radius": 9, "tab-md-radius": 6, "input-md-radius": 6, "select-md-radius": 6,
  })) assert.ok(css.includes("--" + name + ": " + n + "px;"), name);
  const valid = d.corners;
  for (const bad of [{ frameInset: 2 }, { border: 4 }, { panel: -1 }, { surface: 1.5 }, { composer: 49 }]) {
    d.corners = { ...valid, ...bad };
    assert.throws(save, /Incompatible/);
  }
  delete d.corners;
  assert.equal(save().corners, undefined);
});

test("Component colour fields recommend their own family and accept every semantic token", () => {
  for (const [app, list] of [
    ["bg", wb.tabParts.selection[1]], ["text", studio.options.color],
    ["border", wb.buttonParts.border[1]], ["icon", wb.inputParts.icon[1]],
  ]) {
    for (const role of colors.semanticColors(app)) assert.ok(list.includes(role), role);
    assert.equal(new Set(list).size, list.length);
  }
  const tokens = new Set(["bg-neutral", "static-white", "static-black", "ring-focus",
    "overlay-hover", "overlay-selected", "overlay-disabled"]);
  for (const app of ["bg", "text", "border", "icon"])
    for (const sentiment of ["neutral", "brand", "accent", "positive", "negative", "inverted"])
      for (const emphasis of ["subtle", "normal", "strong"]) tokens.add([app, sentiment, emphasis].join("-"));
  assert.equal(tokens.size, 79);
  assert.equal(wb.componentTokens.length, 79);
  assert.deepEqual(new Set(wb.componentTokens), tokens);
  const { pair: baseline } = studio.resolveDirection(studio.workbenchDirection);
  const css = colors.colorCss(studio.resolveDirection(studio.workbenchDirection).colors);
  const exported = [...css.matchAll(/--([a-z0-9-]+):/g)].map(m => m[1])
    .filter(name => !/^(grey|green|red|blue|yellow|purple)-[0-9]+$/.test(name));
  assert.deepEqual(exported.sort(), [...tokens].sort());
  for (const name of tokens) {
    assert.ok(baseline.light["--" + name], name);
    assert.ok(css.includes("--" + name + ":"), name);
  }
  for (const [family, list] of [["text", studio.options.color], ["bg", wb.kbdColors.fill],
    ["border", wb.kbdColors.borderColor], ["text", wb.kbdColors.textColor],
    ["border", wb.resizeColors], ["icon", wb.scrollColors], ["border", wb.inputParts.active[1]]]) {
    assert.equal(list.family, family);
    assert.equal(list.length, tokens.size);
    assert.deepEqual(new Set(list), tokens);
  }
  for (const [field, list] of Object.entries(wb.toastColors)) {
    assert.deepEqual(new Set(list), tokens);
    assert.equal(list.family, field.endsWith("Text") ? "text" : field.endsWith("IconColor") ? "icon" :
      field.endsWith("Border") ? "border" : "bg");
  }
  for (const parts of [wb.tabParts, wb.buttonParts, wb.selectParts, wb.menuParts, wb.inputParts,
    wb.sliderParts, wb.lineTabParts, wb.sidebar, wb.composer]) {
    for (const [, list] of Object.values(parts)) if (list.length > 1) assert.deepEqual(new Set(list), tokens);
  }
  const mixed = { input: { roles: { border: "bg-brand-normal" } }, tabs: { roles: { selection: "text-negative-normal" } },
    composer: { icon: "text-inverted-strong" }, toast: { progressColor: "overlay-disabled" } };
  assert.deepEqual(wb.readChanges(JSON.stringify(mixed)), mixed);
  const direction = structuredClone(studio.workbenchDirection);
  direction.changes = mixed;
  direction.colors.interactions.disabled = 12;
  const { pair: preview } = studio.resolveDirection(direction);
  assert.equal(preview.dark["--overlay-disabled"], "rgb(0 0 0 / 12%)");
  assert.match(studio.cssExport(direction), /--toast-progress-color: var\(--overlay-disabled\)/);
  const changes = {
    tabs: { roles: { track: "bg-neutral", selection: "bg-positive-strong", active: "text-inverted-strong" } },
    input: { roles: { icon: "icon-brand-strong", border: "border-accent-normal" } },
    menu: { roles: { icon: "icon-inverted-normal" } },
    select: { roles: { selection: "static-black" } },
    sidebar: { selection: "bg-accent-subtle" }, composer: { selection: "bg-brand-normal" },
  };
  assert.deepEqual(wb.readChanges(JSON.stringify(changes)), changes);
  assert.ok(resolve(changes).light["--icon-brand-strong"]);
  const d = { ...structuredClone(studio.workbenchDirection), changes };
  const { pair, colors: palette } = studio.resolveDirection(d);
  for (const mode of wb.modes) {
    const values = pair[mode];
    assert.equal(values["--bg-positive-strong"], palette.values["--bg-positive-strong"]);
    assert.equal(values["--static-black"], "#000000");
    assert.equal(wb.tabChecks(values, changes)[0].score,
      foundations.contrastRatio(values["--bg-positive-strong"], values["--bg-neutral"]));
  }
  assert.match(studio.cssExport(d), /--tab-selection: var\(--bg-positive-strong\)/);
  d.colors.ramps.positive = "red";
  assert.equal(studio.resolveDirection(d).pair.light["--bg-positive-strong"], pair.light["--bg-negative-strong"]);
  assert.equal(wb.selectionCss(), wb.selectionCss("overlay-selected"));
  assert.equal(wb.selectionCss("bg-neutral-strong"), "var(--bg-neutral-strong)");
});

test("Colors generates ten ordered steps from each of six bases", () => {
  const plan = structuredClone(colors.defaultColors);
  const { ramps, tokens, shades } = colors.resolveColors(plan);
  assert.equal(Object.keys(ramps).length, 6);
  assert.equal(Object.keys(tokens).length, 72);
  assert.equal(Object.keys(shades).length, 63);
  const Color = require("colorjs.io").default;
  for (const hue of colors.hues) {
    const ramp = Object.values(ramps[hue]);
    assert.equal(ramp.length, 10);
    assert.equal(new Set(ramp).size, 10);
    for (let i = 1; i < ramp.length; i++)
      assert.ok(new Color(ramp[i-1]).luminance > new Color(ramp[i]).luminance, hue);
  }
  assert.equal(tokens["bg-positive-subtle"], ramps.green["10"]);
  assert.equal(tokens["icon-brand-normal"], ramps.purple["70"]);
  plan.bases.green.h = 178;
  const next = colors.resolveColors(plan);
  assert.notEqual(tokens["bg-positive-subtle"], next.tokens["bg-positive-subtle"]);
  assert.deepEqual(next.ramps.blue, ramps.blue);
});

test("Colors starts with separate Neutral steps and Positive steps on each coloured ramp", () => {
  const plan = structuredClone(colors.defaultColors);
  const { colors: palette, issues } = studio.resolveDirection({ ...direction, colors: plan });
  const neutral = { bg: ["10","20","30"], text: ["60","80","100"], border: ["20","30","90"], icon: ["70","80","90"] };
  const positive = { bg: ["10","20","60"], text: ["60","70","90"], border: ["30","40","50"], icon: ["60","70","90"] };
  for (const [sentiment, hue] of Object.entries({
    neutral: "grey", positive: "green", negative: "red", accent: "blue", brand: "purple",
  })) {
    const steps = sentiment === "neutral" ? neutral : positive;
    for (const app of colors.applications) for (const [i, level] of colors.emphases.entries()) {
      const token = [app, sentiment, level].join("-");
      assert.equal(palette.shades[token], steps[app][i], token);
      assert.equal(palette.css["--" + token], "var(--" + hue + "-" + steps[app][i] + ")");
    }
  }
  assert.ok(issues.some(issue => issue.includes("Placeholder")));
  assert.ok(issues.some(issue => issue.includes("Separators")));
  plan.shades["text-positive-subtle"] = "80";
  const changed = colors.resolveColors(plan);
  assert.equal(changed.shades["text-negative-subtle"], "60");
  assert.deepEqual(changed.inverted, palette.inverted);
});

test("Grey tint can follow Brand without changing the custom hue or fixed colours", () => {
  const plan = structuredClone(colors.defaultColors);
  plan.bases.grey.h = 260;
  const original = colors.resolveColors(plan);
  plan.greyTint = "brand";
  assert.deepEqual(colors.resolveColors(plan).ramps.grey, original.ramps.grey);
  plan.bases.grey.c = 0.025;
  const tinted = colors.resolveColors(plan);
  assert.equal(colors.baseFor(plan, "grey").h, 287);
  assert.notEqual(tinted.ramps.grey["60"], original.ramps.grey["60"]);
  plan.ramps.brand = "blue";
  assert.equal(colors.baseFor(plan, "grey").h, 257);
  plan.bases.blue.h = 222;
  assert.equal(colors.baseFor(plan, "grey").h, 222);
  const remapped = colors.resolveColors(plan);
  assert.notEqual(remapped.ramps.grey["60"], tinted.ramps.grey["60"]);
  assert.equal(remapped.values["--grey-0"], "#ffffff");
  assert.equal(plan.bases.grey.h, 260);
  assert.equal(colors.removeHue(plan, "grey", "blue").greyTint, undefined);
  assert.equal(colors.validColors({ ...plan, greyTint: "removed" }), false);
  delete plan.greyTint;
  assert.equal(colors.baseFor(plan, "grey").h, 260);
  const css = colors.colorCss(remapped);
  assert.ok(css.startsWith(":root {\n  --static-white: #ffffff;\n  --static-black: #000000;\n}"));
});

test("The Workbench default uses the reviewed Graphite light decisions with advisory colour checks", () => {
  const draft = studio.workbenchDirection;
  const { colors: palette, issues, blocked, pair } = studio.resolveDirection(draft);
  assert.equal(draft.name, "Graphite light");
  assert.equal(draft.value.mode, "light");
  assert.deepEqual(draft.colors.bases.grey, { l: 0.6, c: 0, h: 360 });
  assert.deepEqual(palette.interactions, { hover: 4, selected: 6, disabled: 50 });
  assert.equal(palette.shades["text-neutral-subtle"], "60");
  assert.equal(palette.shades["border-neutral-subtle"], "20");
  assert.equal(palette.shades["text-brand-normal"], "70");
  assert.equal(palette.shades["bg-inverted-strong"], "100");
  assert.equal(palette.inverted.alpha["text-inverted-subtle"], 50);
  assert.ok(issues.some(issue => issue.includes("Separators")));
  assert.equal(blocked, false);
  assert.ok(wb.failures({ name: draft.name, value: draft.value }, pair).length > 0);
  assert.ok(studio.resolveDirection({ ...draft, changes: { heights: { md: 32 } } }).blocked);
  const light = studio.variables(draft, pair, "light");
  assert.deepEqual(wb.steps.map(step => light["--text-" + step]), ["10px","12px","14px","16px","20px","24px","32px","40px"]);
  assert.equal(light["--canvas"], "#ffffff");
  assert.equal(light["--foreground"], palette.ramps.grey["80"]);
  assert.equal(light["--dim"], palette.ramps.grey["60"]);
  assert.equal(light["--line"], palette.ramps.grey["20"]);
  assert.equal(light["--border"], palette.ramps.grey["30"]);
  assert.equal(light["--ring"], palette.ramps.blue["60"]);
  assert.equal(pair.dark["--ring-focus"], palette.ramps.blue["60"]);
  assert.equal(light["--primary"], palette.ramps.grey["100"]);
  assert.equal(light["--primary-foreground"], palette.tokens["text-inverted-strong"]);
  assert.ok(!issues.some(text => text.includes("Pressed opacity")));
  assert.equal(light["--overlay-selected"], "rgb(0 0 0 / 6%)");
  assert.equal(light["--overlay-disabled"], "rgb(255 255 255 / 50%)");
  assert.equal(pair.dark["--overlay-disabled"], "rgb(0 0 0 / 50%)");
  assert.equal(pair.dark["--overlay-selected"], "rgb(255 255 255 / 6%)");
  const legacy = structuredClone(draft);
  delete legacy.colors.interactions;
  assert.equal(studio.resolveDirection(legacy).colors.interactions.selected, 6);
  assert.equal(studio.variables(legacy, studio.resolveDirection(legacy).pair, "light")["--overlay-selected"], "rgb(0 0 0 / 6%)");
});

test("Interaction studies preserve zero and resolve the same layers for checks and export", () => {
  const plan = structuredClone(colors.defaultColors);
  const baseline = studio.resolveDirection({ ...direction, colors: plan });
  plan.interactions = { hover: 0, selected: 15, disabled: 55 };
  const rev = { schema: 1, id: "layers", created: "2026-12-19", rationale: "",
    direction: { ...direction, colors: plan } };
  const [saved] = studio.revisions(JSON.stringify([rev]));
  assert.deepEqual(saved, rev);
  const result = studio.resolveDirection(saved.direction);
  assert.equal(result.pair.light["--overlay-hover"], "rgb(0 0 0 / 0%)");
  assert.equal(result.pair.light["--overlay-pressed"], undefined);
  assert.equal(result.pair.light["--overlay-selected"], "rgb(0 0 0 / 15%)");
  assert.equal(baseline.pair.light["--overlay-selected"], "rgb(0 0 0 / 6%)");
  assert.equal(result.pair.dark["--overlay-disabled"], "rgb(0 0 0 / 55%)");
  const css = colors.colorCss(result.colors);
  for (const rule of ["--overlay-hover: rgb(0 0 0 / 0%)", "--overlay-selected: rgb(0 0 0 / 15%)",
    "--overlay-disabled: rgb(255 255 255 / 55%)"]) assert.ok(css.includes(rule));
  assert.ok(!css.includes("pressed"));
  for (const invalid of [null, {}, { ...plan.interactions, selected: -1 }, { ...plan.interactions, hover: 101 },
    { ...plan.interactions, pressed: 8 }])
    assert.equal(colors.validColors({ ...plan, interactions: invalid }), false);
});

test("Colors shares curves until a hue overrides one or both sides", () => {
  const legacy = structuredClone(colors.defaultColors);
  delete legacy.curves;
  assert.ok(colors.validColors(legacy));
  const original = colors.resolveColors(legacy);
  assert.deepEqual(colors.resolveColors(colors.defaultColors), original);
  const custom = colors.overrideCurve(legacy, "blue", "shades", 1);
  const global = { ...custom, curves: { tints: 1.1, shades: 0.9 } };
  const result = colors.resolveColors(global);
  for (const id of colors.hues) {
    assert.equal(result.ramps[id]["60"], original.ramps[id]["60"]);
    assert.notEqual(result.ramps[id]["30"], original.ramps[id]["30"]);
    assert.equal(result.ramps[id]["80"] === original.ramps[id]["80"], id === "blue");
  }
  assert.equal(result.tokens["text-accent-normal"], original.tokens["text-accent-normal"]);
  const both = colors.overrideCurve(global, "blue", "tints", 0.75);
  const v = { schema: 1, id: "test", created: "2026-12-19", rationale: "Blue tints",
    direction: { ...direction, colors: both } };
  assert.deepEqual(studio.revisions(JSON.stringify([v]))[0], v);
  const one = colors.overrideCurve(both, "blue", "shades");
  assert.deepEqual(colors.curvesFor(one, "blue"), { tints: 0.75, shades: 0.9 });
  const linked = colors.overrideCurve(one, "blue", "tints");
  assert.equal(linked.overrides, undefined);
  assert.notEqual(colors.resolveColors(linked).tokens["text-accent-normal"], original.tokens["text-accent-normal"]);
  assert.equal(legacy.overrides, undefined);
  for (const patch of [{ curves: { tints: 0 } }, { overrides: { unknown: { tints: 1 } } },
    { overrides: { blue: { tints: -1 } } }, { overrides: { blue: { removed: 1 } } }])
    assert.equal(colors.validColors({ ...global, ...patch }), false);
});

test("Colors keeps emphasis independent and shares accent 60 across focus previews", () => {
  const plan = structuredClone(colors.defaultColors);
  // Use a passing baseline for this propagation check, without changing the study.
  plan.bases.blue.l = 0.58;
  plan.shades["text-neutral-subtle"] = "70";
  plan.shades["border-neutral-subtle"] = "40";
  const draft = { ...direction, colors: plan, changes: { typography: { sizes: { lg: 19 } } } };
  const a = studio.resolveDirection(draft);
  assert.deepEqual(a.issues, []);
  plan.ramps.positive = "blue";
  plan.shades["text-positive-normal"] = "80";
  plan.shades["border-neutral-normal"] = "60";
  plan.ramps.accent = "green";
  const b = studio.resolveDirection(draft);
  assert.equal(b.colors.tokens["text-positive-normal"], b.colors.ramps.blue["80"]);
  assert.equal(b.colors.tokens["text-positive-strong"], b.colors.ramps.blue["90"]);
  assert.equal(b.pair.light["--border"], b.colors.ramps.grey["60"]);
  assert.equal(b.pair.light["--ring"], b.colors.ramps.green["60"]);
  assert.equal(b.pair.light["--primary"], a.pair.light["--primary"]);
  assert.equal(b.pair.light["--overlay-hover"], a.pair.light["--overlay-hover"]);
  assert.equal(b.pair.dark["--ring-focus"], b.colors.ramps.green["60"]);
  assert.deepEqual(b.pair.dark, { ...a.pair.dark, "--ring-focus": b.pair.light["--ring"], "--ring": b.pair.light["--ring"] });
  assert.equal(studio.variables(draft,b.pair,"light")["--text-lg"],"19px");
  const css = colors.colorCss(b.colors);
  assert.match(css,/--text-positive-normal: var\(--blue-80\)/);
  assert.doesNotMatch(css,/dark|--primitive-|--text-lg/);
  for (const name of ["--bg-neutral", "--bg-inverted-strong", "--text-inverted-strong"]) {
    assert.equal(b.colors.values[name], b.pair.light[name]);
    assert.ok(css.includes(name + ": " + b.colors.css[name] + ";"));
  }
  plan.shades["text-neutral-normal"] = "10";
  assert.ok(studio.resolveDirection(draft).issues.some(text => text.includes("Headings and entered text")));
});

test("Colors restores decisions and rejects stale references without resetting the library", () => {
  const plan = structuredClone(colors.defaultColors);
  plan.shades["icon-brand-subtle"] = "60";
  const rev = { schema: 1, id: "one", parent: null, created: "2026-12-19",
    rationale: "Brand icons", direction: { ...direction, colors: plan } };
  assert.deepEqual(studio.revisions(JSON.stringify([rev]))[0], rev);
  for (const invalid of [
    { ramps: { ...plan.ramps, warning: "removed" } },
    { shades: { "icon-retired-strong": "8" } }, { shades: { "text-negative-normal": "11" } },
    { bases: { ...plan.bases, grey: { l: 23, c: 0, h: 0 } } },
  ]) {
    const copy = structuredClone(rev);
    Object.assign(copy.direction.colors, invalid);
    assert.throws(() => studio.revisions(JSON.stringify([copy])));
  }
});

test("Colors restores old tone 10 as 100 without reinterpreting new 10", () => {
  const plan = structuredClone(colors.defaultColors);
  delete plan.numbering;
  plan.shades = { "bg-neutral-normal": "1", "icon-brand-normal": "10" };
  const revision = { schema: 1, id: "old", created: "2026-12-19", rationale: "",
    direction: { ...direction, colors: plan } };
  const [v] = studio.revisions(JSON.stringify([revision]));
  assert.deepEqual(v.direction.colors.shades, { "bg-neutral-normal": "10", "icon-brand-normal": "100" });
  const { shades } = colors.resolveColors(v.direction.colors);
  assert.equal(shades["icon-brand-normal"], "100");
  assert.equal(shades["text-brand-normal"], "90");
  assert.equal(shades["bg-accent-strong"], "70");
  assert.deepEqual(studio.revisions(JSON.stringify([v]))[0], v);
  const { values } = colors.resolveColors(v.direction.colors);
  assert.equal(values["--grey-0"], "#ffffff");
  assert.deepEqual(Object.keys(values).filter(k => k.endsWith("-0")), ["--grey-0"]);
});

test("Colors adds hues from a base and replaces all users before removal", () => {
  const initial = { ...colors.defaultColors, curves: { tints: 0.31, shades: 1.4 } };
  const { id, colors: added } = colors.addHue(initial, colors.parseBase("#008b82"));
  assert.ok(colors.validColors(added));
  assert.equal(colors.resolveColors(added).ramps[id]["60"], "#008b82");
  assert.equal(colors.parseBase("not-a-colour"), null);
  assert.equal(colors.parseBase("rgb(0 0 0 / 0.5)"), null);
  assert.notEqual(colors.addHue(added, colors.parseBase("oklch(0.6 0.1 180)")).id, id);
  const next = colors.overrideCurve(added, id, "tints", 0.2);
  next.ramps = { ...next.ramps, positive: id, brand: id };
  assert.throws(() => colors.removeHue(next, id));
  assert.throws(() => colors.removeHue(next, id, id));
  const removed = colors.removeHue(next, id, "blue");
  assert.ok(colors.validColors(removed));
  assert.equal(removed.overrides, undefined);
  assert.equal(removed.ramps.positive, "blue");
  assert.equal(removed.ramps.brand, "blue");
  assert.ok(!colors.colorCss(colors.resolveColors(removed)).includes("--" + id + "-"));
  assert.deepEqual(colors.removeHue(added, id), initial);
  assert.equal(colors.validColors({ ...added, bases: { ...added.bases, "bad;id": added.bases[id] } }), false);
});

test("Inversion is a light-surface decision with solid fills and composited white ink", () => {
  const legacy = structuredClone(colors.defaultColors);
  const before = studio.resolveDirection(direction);
  const { colors: palette, pair } = studio.resolveDirection({ ...direction, colors: legacy });
  assert.equal(pair.dark["--bg-inverted-strong"], before.pair.dark["--bg-inverted-strong"]);
  for (const [index, level] of colors.emphases.entries())
    assert.equal(pair.light["--bg-inverted-" + level], palette.ramps.grey[["80","90","100"][index]]);
  legacy.ramps.inverted = "green";
  const remapped = studio.resolveDirection({ ...direction, colors: legacy });
  assert.equal(remapped.pair.light["--primary"], palette.ramps.green["100"]);
  assert.equal(legacy.inverted, undefined);
  const fill = palette.values["--bg-inverted-strong"];
  for (const role of colors.inkRoles) {
    const levels = colors.emphases.map(e => colors.invertedInk(role, e));
    assert.deepEqual(levels.map(key => palette.inverted.alpha[key]),
      role === "border" ? [15, 25, 40] : [50, 81, 96]);
    let prior = 1;
    for (const key of levels) {
      const contrast = foundations.contrastRatio(palette.values["--" + key], fill);
      assert.ok(contrast > prior, key);
      prior = contrast;
    }
  }
  const css = colors.colorCss(palette) + studio.cssExport(studio.workbenchDirection);
  for (const sentiment of colors.sentiments) {
    const old = colors.inkRoles.flatMap(role => colors.emphases.map(e => role + "-" + sentiment + "-inverted-" + e));
    if (sentiment !== "neutral") old.push("bg-" + sentiment + "-inverted");
    for (const id of old) {
      assert.ok(!wb.componentTokens.includes(id), id);
      assert.ok(!css.includes("--" + id + ":"), id);
    }
  }
});

test("Saved neutral shorthand migrates in recipes, raw bindings and typography", () => {
  const changes = { roles: { "text-normal": ["grey-925","grey-75"] }, input: { roles: {
    placeholder: "text-subtle", value: "text-strong", border: "border-normal" } },
    kbd: { borderColor: "border-subtle" } };
  const [v] = studio.revisions(JSON.stringify([{ schema:1, id:"old", created:"today", rationale:"",
    direction:{...direction, changes, styles:{md:{color:"text-normal"}}} }]));
  assert.equal(v.direction.styles.md.color, "text-neutral-normal");
  assert.deepEqual(v.direction.changes.roles["text-neutral-normal"], changes.roles["text-normal"]);
  assert.deepEqual(v.direction.changes.input.roles, { placeholder:"text-neutral-subtle",
    value:"text-neutral-strong", border:"border-neutral-normal" });
  assert.equal(v.direction.changes.kbd.borderColor, "border-neutral-subtle");
  assert.deepEqual(wb.readChanges(JSON.stringify(changes)), v.direction.changes);
});

test("Older sentiment and overlay settings migrate without restoring extra tokens", () => {
  const plan = structuredClone(colors.defaultColors);
  delete plan.ramps.inverted;
  plan.ramps.warning = "yellow";
  plan.shades["icon-warning-normal"] = "70";
  plan.inverted = { ...colors.defaultInverted, backgrounds: { neutral: "90" },
    overrides: { "text-neutral-inverted-normal": 77 } };
  plan.interactions = { hover: 4, selected: 6, invertedHover: 6, invertedSelected: 10, disabledInk: 40 };
  const changes = { menu: { roles: { fill: "bg-positive-inverted", icon: "icon-warning-normal",
    item: "text-brand-inverted-normal" } }, kbd: { textColor: "text-on-brand" },
    lineTabs: { roles: { indicator: "border-emphasis" } }, composer: { icon: "text-on-brand" } };
  const rev = { schema: 1, id: "old", created: "today", rationale: "", direction: { ...direction, colors: plan, changes } };
  const [saved] = studio.revisions(JSON.stringify([rev]));
  assert.deepEqual(saved.direction.changes.menu.roles, {fill:"bg-inverted-strong", icon:"icon-neutral-normal", item:"text-inverted-normal"});
  assert.equal(saved.direction.changes.composer.icon, "icon-inverted-strong");
  assert.equal(saved.direction.changes.lineTabs.roles.indicator, "border-neutral-strong");
  assert.equal(saved.direction.changes.kbd.textColor, "text-inverted-strong");
  const {pair} = studio.resolveDirection(saved.direction);
  assert.equal(pair.light["--text-inverted-normal"], "rgb(255 255 255 / 77%)");
  assert.equal(pair.light["--overlay-disabled"], "rgb(255 255 255 / 60%)");
  assert.equal(pair.light["--bg-inverted-strong"], pair.light["--grey-90"]);
  assert.deepEqual(studio.revisions(JSON.stringify([saved])), [saved]);
  assert.doesNotMatch(studio.cssExport(saved.direction), /--(?:text-on-brand|border-emphasis|overlay-pressed|overlay-inverted|icon-warning)/);
  for (const value of [101, -1, "50", null]) {
    const copy = structuredClone(saved);
    copy.direction.colors.inverted.alpha["icon-inverted-normal"] = value;
    assert.throws(() => studio.revisions(JSON.stringify([copy])));
  }
});

test("Disabled overlay composites over the entire control and preserves zero", () => {
  for (const disabled of [0, 50, 100]) {
    const d = structuredClone(studio.workbenchDirection);
    d.colors.interactions.disabled = disabled;
    const {pair} = studio.resolveDirection(d);
    for (const mode of wb.modes) {
      const palette = pair[mode];
      const layer = palette["--overlay-disabled"];
      const fill = palette["--bg-inverted-strong"];
      const ink = foundations.compositeColor(palette["--text-inverted-strong"], fill);
      const check = wb.buttonChecks(palette, d.changes).find(c => c.name === "solid / disabled");
      assert.equal(check.score, foundations.contrastRatio(foundations.compositeColor(layer, ink),
        foundations.compositeColor(layer, fill)));
      if (disabled === 100) assert.equal(check.score, 1);
    }
  }
});

test("Alpha preview matches the solid on white and responds to the fill", () => {
  const solid = "#4075b4";
  const alpha = colors.alphaBorder(solid);
  assert.ok(Math.abs(foundations.contrastRatio(alpha, "#fff") - foundations.contrastRatio(solid, "#fff")) < 0.03);
  assert.notEqual(foundations.contrastRatio(alpha, "#ccc"), foundations.contrastRatio(solid, "#ccc"));
});

function historicalPreset(d, name) {
  const warm = name === "Linen";
  let changes = {
    ...d.changes, family: warm ? "Aspekta" : "Overused Grotesk",
    curve: warm ? 12 : 32,
    typography: { ...d.changes.typography, sizes: studio.generatedScale(warm ? 16 : 15, warm ? 1.25 : 1.2) },
  };
  for (const id of wb.controlSizes)
    changes = studio.sizeGroup(changes, id, { radius: warm ? 8 : 0, padding: warm ? 12 : 8 });
  return {
    ...d, name, changes, narrow: warm ? 76 : 88,
    scale: { base: warm ? 16 : 15, ratio: warm ? 1.25 : 1.2, fixed: [] },
    value: { ...d.value, hue: warm ? 72 : 258, tint: warm ? 62 : 14,
      contrast: 50, accent: warm ? "#a64b2a" : "#344bc2", intensity: 90 },
  };
}

test("Historical Studio presets retain their role names without mutating the original", () => {
  const original = structuredClone(direction);
  const ink = historicalPreset(direction, "Ink");
  const linen = historicalPreset(direction, "Linen");
  const a = studio.resolveDirection(ink);
  const b = studio.resolveDirection(linen);
  assert.deepEqual(a.issues, []);
  assert.deepEqual(b.issues, []);
  for (const mode of ["light", "dark"]) {
    assert.deepEqual(Object.keys(a.pair[mode]), Object.keys(b.pair[mode]));
    assert.notEqual(a.pair[mode]["--bg-neutral-normal"], b.pair[mode]["--bg-neutral-normal"]);
  }
  assert.notEqual(ink.changes.family, linen.changes.family);
  assert.deepEqual(direction, original);
});

test("Studio applies just the selected size and field, including explicit zero", () => {
  const initial = historicalPreset(direction, "Linen").changes;
  const changed = studio.sizeGroup(initial, "sm", { gap: 0, radius: 0 });
  for (const kind of ["input", "select", "button"]) {
    assert.equal(changed[kind].sizes.sm.gap, 0);
    assert.equal(changed[kind].sizes.sm.radius, 0);
    assert.equal(changed[kind].sizes.sm.padding, initial[kind].sizes.sm.padding);
    assert.deepEqual(changed[kind].sizes.md, initial[kind].sizes.md);
    assert.equal(initial[kind].sizes.sm.radius, 8);
  }
  assert.equal(changed.tabs.sizes.sm.iconGap, 0);
  assert.equal(changed.tabs.radius, 8);
  assert.deepEqual(wb.controlSizes.map(id => wb.controlHeight(changed, id)), [24, 28, 32]);
});

test("Studio restores version ancestry and rationale and rejects renamed dependencies", () => {
  const draft = historicalPreset(direction, "Linen");
  const v = { schema: 1, id: "first", created: "2026-12-19T12:00:00Z",
    rationale: "Compare corners", parent: null, direction: draft };
  const list = [{ ...v, id: "second", parent: "first" }, v];
  assert.deepEqual(studio.revisions(JSON.stringify(list)), list);
  for (const patch of [{ roles: { "text-neutral-normal": ["grey-removed", "grey-0"] } },
    { raw: { "retired-stop": "#ffffff" } }]) {
    const copy = structuredClone(list);
    Object.assign(copy[0].direction.changes, patch);
    assert.throws(() => studio.revisions(JSON.stringify(copy)));
  }
});

test("Studio exports both modes and scales display type independently of control labels", () => {
  for (const base of [14, 15, 16, 17]) for (const ratio of [1.12, 1.27]) {
    const sizes = studio.generatedScale(base, ratio);
    assert.equal(sizes.xs, 10);
    assert.deepEqual(wb.typeIssues({ sizes }), []);
  }
  const linen = historicalPreset(direction, "Linen");
  const css = studio.cssExport(linen);
  assert.match(css, /data-theme="light"/);
  assert.match(css, /data-theme="dark"/);
  assert.match(css, /--text-4xl: clamp\(.*vw/);
  assert.match(css, /--control-height-md: 28px/);
  assert.match(css, /--button-sm-radius: 8px/);
  assert.doesNotMatch(css, /--text-xs: clamp/);
  const { pair } = studio.resolveDirection(linen);
  assert.match(studio.variables(linen, pair, "dark", "cqi")["--text-4xl"], /cqi/);
});

test("Studio reports invalid type, overlapping sizes and low contrast before preview", () => {
  for (const changes of [{ typography: { sizes: { md: 11 } } }, { heights: { md: 24 } },
    { roles: { "text-neutral-normal": ["grey-925", "grey-1000"] } }]) {
    assert.ok(studio.resolveDirection({ ...direction, changes }).issues.length, JSON.stringify(changes));
  }
});

test("Studio starts with the curated shared scale and only xl linked", () => {
  const defaults = studio.scaleSettings(direction);
  assert.deepEqual(defaults, { base: 15, ratio: 1.25, fixed: ["xs","sm","md","lg","2xl","3xl","4xl"] });
  const draft = studio.rescale(direction, defaults);
  assert.deepEqual(wb.steps.map(wb.typography(draft.changes.typography).size), wb.steps.map(wb.typography().size));
  const changed = studio.rescale(direction, { ...defaults, base: 16 });
  assert.deepEqual(wb.steps.map(wb.typography(changed.changes.typography).size), [10,12,14,16,21,24,32,40]);
  for (const mode of ["light", "dark"]) {
    const vars = studio.variables(direction, studio.resolveDirection(direction).pair, mode);
    assert.equal(vars["--text-4xl-color"], "var(--text-neutral-normal)");
    assert.equal(vars["--text-4xl-casing"], "none");
    assert.equal(vars["--text-4xl-decoration"], "none");
    assert.equal(vars["--text-4xl-slant"], "normal");
  }
});

test("Studio links sizes without erasing manual or legacy exceptions", () => {
  const input = { ...direction, changes: { typography: { sizes: { xl: 24 } } } };
  const settings = studio.scaleSettings(input);
  assert.ok(settings.fixed.includes("xl"));
  const a = studio.rescale(input, { ...settings, base: 17, fixed: ["xl"] });
  assert.equal(a.changes.typography.sizes.xl, 24);
  assert.equal(a.changes.typography.sizes.md, 17);
  assert.equal(a.changes.typography.sizes.xs, 10);
  const b = studio.rescale(a, { ...a.scale, ratio: 1.2, fixed: [] });
  assert.equal(b.changes.typography.sizes.xl, 22);
  assert.ok(b.changes.typography.sizes["4xl"] < a.changes.typography.sizes["4xl"]);
});

test("Studio resolves wall samples through stable IDs, aliases and separate mode bindings", () => {
  const brand = studio.startWall(direction, "brand");
  const draft = { ...direction, walls: { brand }, names: { "brand-600": "iris" },
    changes: { raw: { "brand-400": "#c7c4ff" }, roles: { "ring-focus": ["brand-600", "brand-300"] } } };
  const a = studio.resolveDirection(draft).pair;
  const b = studio.resolveDirection({ ...draft, walls: {
    brand: { ...brand, hue: 123, interval: 1.35, count: 17, interpolation: "Smooth" },
  } }).pair;
  assert.equal(studio.samples(brand).length, brand.count);
  assert.equal(b.dark["--ring-focus"], b.palette["brand-300"]);
  assert.equal(b.light["--ring-focus"], b.palette["brand-600"]);
  assert.notEqual(a.light["--ring-focus"], b.light["--ring-focus"]);
  const moved = studio.resolveDirection({ ...draft, positions: { "brand-600": 700 } }).pair;
  assert.equal(moved.light["--ring-focus"], a.palette["brand-700"]);
  assert.equal(moved.dark["--ring-focus"], a.dark["--ring-focus"]);
  assert.equal(b.dark["--bg-brand-strong"], "#c7c4ff");
  assert.equal(studio.validAlias(draft.names, "grey-25", "iris"), false);
  assert.equal(studio.validAlias({}, "grey-25", "grey-50"), false);
  assert.match(studio.cssExport(draft), /--alias-iris: var\(--primitive-brand-600\)/);
});

test("Space keeps linked details close and adjusts edges independently at narrow widths", () => {
  const d = structuredClone(studio.workbenchDirection);
  const render = () => studio.variables(d, studio.resolveDirection(d).pair, "light");
  const home = render();
  assert.equal(home["--space-caption"], "var(--space-1)");
  assert.equal(home["--space-heading"], "var(--space-3)");
  assert.equal(home["--space-gap"], "var(--space-2)");
  assert.equal(home["--space-tools"], "var(--space-6)");
  assert.equal(home["--space-inset"], "var(--space-2)");
  assert.equal(home["--space-stack"], "var(--space-12)");
  assert.equal(home["--space-narrow-inset"], "var(--space-2)");
  assert.equal(home["--space-narrow-stack"], "var(--space-6)");
  assert.equal(home["--space-gutter"], "var(--space-10)");
  assert.equal(home["--space-narrow-gutter"], "var(--space-4)");
  assert.equal(studio.spaceLimits.inset[0], 4);
  assert.equal(studio.spaceLimits.narrowInset[0], 4);
  d.space.caption = 2;
  d.space.inset = 4;
  d.space.gap = 0;
  const edited = render();
  assert.equal(edited["--space-half"], "2px");
  assert.equal(edited["--space-caption"], "var(--space-half)");
  assert.equal(edited["--space-inset"], "var(--space-1)");
  assert.equal(edited["--space-tools"], home["--space-tools"]);
  assert.equal(edited["--space-narrow-inset"], home["--space-narrow-inset"]);
  assert.equal(edited["--space-gap"], "var(--space-0)");
  assert.equal(edited["--radius-outer"], "0px");
  const v = { schema: 1, id: "gaps", parent: null, created: "2026-12-19", rationale: "Group tools", direction: d };
  assert.deepEqual(studio.revisions(JSON.stringify([v]))[0], v);
  assert.match(studio.cssExport(d), /--space-caption: var\(--space-half\)/);
  const previous = { ...v, direction: { ...d, space: { ...d.space, inset: 0, narrowInset: 0 } } };
  assert.deepEqual(studio.revisions(JSON.stringify([previous]))[0], previous);
  for (const bad of [{ caption: 1 }, { gap: -2 }, { stack: 14 }, { narrowGutter: 36 }, { renamed: 4 }]) {
    const direction = { ...d, space: { ...d.space, ...bad } };
    assert.throws(() => studio.revisions(JSON.stringify([{ ...v, direction }])));
  }
});

test("Studio preserves custom style, legacy spacing and mode settings across JSON and CSS", () => {
  const d = { ...direction, space: { unit: 4, phone: 75, inset: 3, gap: 0, stack: 4, gutter: 6, radius: 18 },
    styles: { md: { weight: 455, family: "Inter", tracking: -0.012, numbers: "tabular-nums", color: "text-neutral-strong" } },
    walls: { grey: studio.startWall(direction, "grey") } };
  const v = { schema: 1, id: "one", parent: null, created: "2026-12-19", rationale: "Try smaller gaps", direction: d };
  assert.deepEqual(studio.revisions(JSON.stringify([v]))[0], v);
  assert.equal(studio.innerRadius(18, 13), 5);
  assert.equal(studio.innerRadius(8, 13), 0);
  const css = studio.cssExport(d);
  assert.match(css, /--space-gap: var\(--space-0\)/);
  assert.match(css, /--space-stack: clamp\(.*vw/);
  assert.match(css, /--text-md-tracking: -0.012em/);
  assert.match(css, /--font-md: normal 455 .*Workbench Inter/);
  assert.match(studio.cssExport({ ...d, localFace: "Switzer" }), /--face: "Switzer",/);
  assert.equal(studio.validFace('Example"; color: red'), false);
  for (const patch of [{ styles: { md: { family: "missing" } } }, { walls: { grey: { ...d.walls.grey, count: 1 } } },
    { names: { "grey-25": "x; color: red" } }, { styles: { renamed: {} } }]) {
    assert.throws(() => studio.revisions(JSON.stringify([{ ...v, direction: { ...d, ...patch } }])));
  }
});

test("Workbench checks both modes and blocks broken consumer pairs", () => {
  for (const theme of appearance.themeLibrary(null,null,null).themes) assert.deepEqual(wb.failures(theme,resolve({},theme)),[]);
  const broken = resolve({roles:{"text-neutral-normal":["grey-925","grey-1000"]}});
  const problems = wb.failures(appearance.builtins[0],broken);
  assert.ok(problems.length && problems.every(p=>p.includes("dark")));
  assert.ok(wb.failures(appearance.builtins[0],resolve({roles:{"bg-neutral-strong":["grey-25","grey-975"]}})).length);
});

test("neutral emphasis is independent of the surface and interaction state", () => {
  const pair = resolve({});
  for (const [mode, stops] of [["light", [0, 25, 50, 100]], ["dark", [1000, 975, 950, 900]]]) {
    const colors = pair[mode];
    assert.equal(colors["--canvas"], colors["--background"]);
    assert.deepEqual(["", "-subtle", "-normal", "-strong"].map(s => colors["--bg-neutral" + s]), stops.map(n => pair.palette["grey-" + n]));
    assert.ok(!wb.roleIds.some(id => id.includes("interactive") || id.startsWith("bg-") && id.endsWith("-hover")));
    for (const fill of ["--selected", "--primary"]) {
      const check = wb.contrastChecks(colors).find(c => c.fill === fill && c.state === "hover");
      const over = foundations.compositeColor(colors["--overlay-hover"], colors[fill]);
      assert.equal(check.score, foundations.contrastRatio(colors[check.ink], over));
    }
  }
});

test("solid buttons and Send invert independently of the brand accent", () => {
  const neutral = resolve({});
  const accented = resolve({}, { ...appearance.builtins[0], value: { ...appearance.defaults, accent: "#4d24ee" } });
  for (const mode of wb.modes) {
    const colors = accented[mode];
    assert.notEqual(colors["--bg-brand-strong"], neutral[mode]["--bg-brand-strong"]);
    assert.equal(colors["--primary"], neutral[mode]["--primary"]);
    assert.equal(colors["--primary"], colors["--" + wb.composerRole("action", {})]);
    assert.equal(colors["--primary-foreground"], colors["--" + wb.composerRole("icon", {})]);
    const opposite = accented[mode === "dark" ? "light" : "dark"];
    assert.equal(colors["--bg-inverted-strong"], opposite["--canvas"]);
    assert.equal(colors["--opposite-hover"], undefined);
    const checks = wb.buttonChecks(colors, {});
    assert.equal(checks.length, 16);
    assert.equal(checks.find(c=>c.name==="solid / disabled").role,"text-inverted-strong");
    assert.ok(wb.primitiveChoices("bg-inverted-strong").every(id=>id.startsWith("grey-")));
    assert.ok(checks.every(c => c.score >= c.min));
    const pressed = foundations.compositeColor(colors["--overlay-hover"], colors["--bg-inverted-strong"]);
    assert.equal(checks.find(c => c.name === "solid / pressed").score,
      foundations.contrastRatio(colors["--text-inverted-strong"], pressed));
  }
});

test("button control sizes and label sizes are independent decisions", () => {
  assert.deepEqual(wb.controlSizes.map(id => {
    const { padding, gap, radius, icon, text } = wb.buttonDefaults[id];
    const height = wb.controlHeight({}, id);
    return [id, height, padding, gap, radius, icon, text.size, text.weight, text.line];
  }), [
    ["sm", 24, 8, 4, 0, 14, "xs", "medium", "tight"],
    ["md", 28, 8, 6, 0, 16, "sm", "medium", "tight"],
    ["lg", 32, 12, 8, 0, 20, "md", "medium", "tight"],
  ]);
  assert.deepEqual(wb.buttonMotion, { duration: 150, press: 97 });
  assert.equal(wb.buttonRole("border"), "border-neutral-subtle");
  const colors = resolve({}).dark;
  const ghost = wb.composerChecks(colors, {}).find(c => c.name === "ghost / pressed");
  const bg = foundations.compositeColor(colors["--overlay-hover"], colors["--bg-neutral-normal"]);
  assert.equal(ghost.score, foundations.contrastRatio(colors["--text-neutral-normal"], bg));
});

test("button sizes, motion and semantic edits survive storage with guardrails", () => {
  const sizes = { md: { ...wb.buttonDefaults.md, padding: 10 } };
  const button = { sizes, motion: { duration: 120, press: 97 }, roles: { border: "border-neutral-normal" } };
  const read = value => wb.readChanges(JSON.stringify({ curve: 20, button: value }));
  assert.deepEqual(read(button), { curve: 20, button });
  assert.deepEqual(wb.controlSizeIssues({ button }), []);
  assert.ok(wb.usages("border-neutral-normal", {button}).includes("Button / Outline border"));
  for (const invalid of [{ roles: { soft:"grey-100" } }, { motion: { duration: -1, press: 110 } },
    { sizes: { md: { ...sizes.md, padding: 41 } } }])
    assert.deepEqual(read(invalid), { curve:20 });
  assert.ok(wb.controlSizeIssues({ heights: {md:32} }).length);
  const broken = resolve({roles: { "text-inverted-strong": ["grey-1000", "grey-0"] }});
  assert.ok(wb.failures(appearance.builtins[0], broken).some(issue=>issue.includes("Button / solid")));
});

test("Button and tab heights share a scale, including both track insets", () => {
  const changes = { heights:{sm:25, md:29, lg:31}, tabs:{inset:2} };
  assert.deepEqual(wb.readChanges(JSON.stringify(changes)), changes);
  for (const input of [{}, changes]) {
    for (const size of wb.tabSizes) {
      const tab = wb.tabRecipe(input,size);
      assert.equal(tab.height + 2*tab.inset, wb.controlHeight(input,size));
    }
  }
  assert.deepEqual(wb.controlSizeIssues(changes), []);
  assert.ok(wb.controlSizeIssues({tabs:{sizes:{sm:{icon:24}}}}).length);
  for (const heights of [{lg:44},{xs:24},{md:28.5}])
    assert.deepEqual(wb.readChanges(JSON.stringify({heights,curve:20})),{curve:20});
});

test("Old per-component heights retire without losing local geometry", () => {
  const lg = {...wb.buttonDefaults.lg, padding:14};
  const saved = wb.readChanges(JSON.stringify({
    button:{sizes:{lg:{...lg,height:44}}},
    tabs:{height:28, gap:6, sizes:{sm:{height:24,icon:14},lg:{height:32,inset:4}}}
  }));
  assert.deepEqual(saved.button.sizes.lg,lg);
  assert.deepEqual(saved.tabs,{gap:6,sizes:{sm:{icon:14}}});
  assert.deepEqual(wb.controlSizes.map(size => wb.controlHeight(saved,size)),[24,28,32]);
});

test("Select shares control heights and saves independent geometry and menu decisions", () => {
  const select = {
    size: "md", variant: "outline", sizes: {md: {...wb.buttonDefaults.md, radius: 5}},
    menu: {offset: 6, duration: 0}, icons: {Personal: null, Clueso: "monitor"},
    roles: {active: "text-neutral-strong"},
  };
  const other = {tabs: {gap: 3}, heights: {md: 29}};
  const read = patch => wb.readChanges(JSON.stringify({...other, select: {...select, ...patch}}));
  assert.deepEqual(read({}), {...other, select});
  assert.equal(wb.selectRecipe(read({})).height, 29);
  assert.equal(wb.selectRecipe(read({})).radius, 5);
  assert.equal(wb.selectRecipe(read({}), "sm").radius, wb.buttonDefaults.sm.radius);
  assert.equal(wb.selectRecipe(read({})).menu.duration, 0);
  assert.ok(wb.usages("text-neutral-strong", read({})).includes("Select / Selected label"));
  for (const invalid of [{variant:"solid"}, {size:"xl"}, {menu:{inset:99}}, {roles:{label:"bg-unknown"}},
    {sizes:{lg:null}}, {icons:{All:"home"}}, {sizes:{md:{...wb.buttonDefaults.md, gap:33}}}]) {
    assert.deepEqual(read(invalid), other);
  }
  const oversized = read({sizes:{sm:{...wb.buttonDefaults.sm, icon:24}}});
  assert.ok(wb.controlSizeIssues(oversized).some(issue => issue.includes("Select sm")));
});

test("Select uses the applied outline and separates trigger and option spacing", () => {
  const recipe = wb.selectRecipe({});
  assert.equal(recipe.variant, "outline");
  assert.equal(recipe.height, 32);
  assert.equal(recipe.menu.radius, 0);
  assert.equal(wb.selectRole("border", {}), "border-neutral-subtle");
  const read = triggerGap => wb.readChanges(JSON.stringify({select:{sizes:{lg:{...wb.buttonDefaults.lg, gap:6, triggerGap}}},curve:22}));
  assert.equal(wb.selectRecipe(read(undefined)).triggerGap, 6);
  assert.equal(wb.selectRecipe(read(0)).triggerGap, 0);
  assert.equal(wb.selectRecipe(read(20)).gap, 6);
  assert.deepEqual(read(33), {curve:22});
});

test("Input defaults match the applied square Workbench fields", () => {
  assert.equal(wb.inputRecipe({}).height,32);
  assert.equal(wb.inputRole("value",{}),"text-neutral-strong");
  assert.deepEqual(wb.controlSizes.map(size=>{
    const r=wb.inputGeometry(size);
    return [r.padding,r.icon,r.gap,r.radius,r.text.size,r.text.weight,r.text.line];
  }),[
    [6,12,6,0,"xs","regular","tight"],
    [8,14,8,0,"sm","regular","tight"],
    [8,16,8,0,"md","regular","tight"],
  ]);
});

test("Tooltip and Slider start from the applied square presets", () => {
  assert.deepEqual(wb.tooltipDefaults,{
    variant:"Inverted",text:{size:"xs",weight:"medium",line:"normal"},
    padding:8,vertical:5,radius:0,offset:8,delay:300,duration:120,
  });
  assert.deepEqual(wb.sliderDefaults,{track:2,thumb:14,radius:0,growth:0,duration:150});
  assert.deepEqual(wb.sliderPartIds.map(id=>wb.sliderRole(id,{})),["border-neutral-normal","bg-inverted-strong","bg-inverted-strong"]);
});

test("Menu starts with the reviewed Workbench preset without saved edits", () => {
  const menu = wb.menuRecipe({});
  assert.equal(wb.defaultMenuSize, "md");
  assert.equal(menu.height, 28);
  assert.equal(menu.icons, true);
  assert.deepEqual(menu.surface, { inset: 4, radius: 0, offset: 4, duration: 250 });
  assert.deepEqual(wb.controlSizes.map(size => {
    const r = wb.menuRecipe({}, size);
    return [r.height, r.padding, r.radius, r.icon, r.gap, r.text.size, r.text.weight, r.text.line];
  }), [
    [24, 6, 0, 12, 6, "xs", "regular", "tight"],
    [28, 8, 0, 14, 8, "sm", "regular", "tight"],
    [32, 8, 0, 16, 8, "md", "regular", "tight"],
  ]);
  assert.deepEqual(Object.fromEntries(wb.menuPartIds.map(id => [id, wb.menuRole(id, {})])), {
    fill: "bg-neutral-subtle", border: "border-neutral-subtle", item: "text-neutral-normal",
    icon: "icon-neutral-subtle", divider: "border-neutral-subtle",
  });
});

test("Menu inherits the Select popup until overridden without changing Select", () => {
  const select={menu:{radius:6,duration:200},roles:{item:"text-neutral-strong",border:"border-neutral-normal"}};
  const menu={size:"sm",surface:{radius:0},roles:{item:"text-neutral-normal"},icons:false,
    sizes:{sm:{...wb.inputGeometry("sm"),icon:24}}};
  const read=patch=>wb.readChanges(JSON.stringify({select,menu:{...menu,...patch}}));
  assert.deepEqual(read({}),{select,menu});
  assert.equal(wb.menuRecipe(read({})).height,24);
  assert.equal(wb.menuRecipe(read({})).surface.duration,200);
  assert.equal(wb.menuRecipe(read({})).surface.radius,0);
  assert.equal(wb.selectRecipe(read({})).menu.radius,6);
  assert.equal(wb.menuRole("divider",read({})),"border-neutral-normal");
  assert.equal(wb.menuRole("item",{select}),"text-neutral-strong");
  assert.ok(wb.usages("text-neutral-normal",read({})).includes("Menu / Label"));
  assert.deepEqual(wb.controlSizeIssues(read({})),[]);
  assert.ok(wb.controlSizeIssues(read({icons:true})).some(s=>s.includes("Menu sm")));
  for(const patch of [{size:"xl"},{surface:{offset:60}},{roles:{item:"border-unknown"}},{icons:0},{sizes:{sm:null}}])
    assert.deepEqual(read(patch),{select});
});

test("Menu checks text and icons against the actual background and overlays", () => {
  const changes={menu:{roles:{fill:"bg-neutral-subtle"}}};
  const pair=resolve(changes);
  for(const mode of wb.modes){
    const colors=pair[mode];
    const checks=wb.menuChecks(colors,changes);
    assert.equal(checks.filter(c=>c.min===4.5).length,3);
    assert.ok(checks.every(c=>c.score>=c.min));
    const broken=wb.menuChecks({...colors,"--text-neutral-normal":colors["--bg-neutral-subtle"]},changes);
    assert.ok(broken.some(c=>c.name==="Label / pressed" && c.score<c.min));
  }
});

test("Tooltip and Slider settings validate independently and preserve neighboring edits", () => {
  const input = {size:"md"};
  const tooltip = {variant:"Neutral", delay:0, duration:0, text:{size:"sm",weight:"regular",line:"tight"}};
  const slider = {thumb:16, track:6, growth:0, roles:{handle:"text-neutral-normal"}};
  const read = changes=>wb.readChanges(JSON.stringify({input,tooltip,slider,...changes}));
  assert.deepEqual(read({}),{input,tooltip,slider});
  assert.equal(wb.tooltipRecipe(read({})).delay,0);
  assert.equal(wb.tooltipRecipe(read({})).ink,"text-neutral-strong");
  assert.ok(wb.usages("text-neutral-normal",read({})).includes("Slider / Thumb"));
  assert.ok(wb.usages("text-neutral-strong",read({})).includes("Tooltip / Text"));
  for(const entry of [null,[],{delay:-1},{variant:"Light"},{text:null},{padding:17},{duration:7}])
    assert.deepEqual(read({tooltip:entry}),{input,slider});
  for(const entry of [null,[],{thumb:30},{track:0},{roles:{rail:"text-unknown"}},{roles:{bad:"text-neutral-normal"}}])
    assert.deepEqual(read({slider:entry}),{input,tooltip});
});

test("Tooltip text and slider parts check actual semantic pairs in both modes", () => {
  for(const variant of ["Inverted","Neutral"]){
    const changes={tooltip:{variant}};
    const pair=resolve(changes);
    const {ink,fill}=wb.tooltipRecipe(changes);
    for(const mode of wb.modes){
      const colors=pair[mode];
      assert.ok(wb.tooltipChecks(colors,changes)[0].score>=4.5);
      assert.equal(wb.tooltipChecks({...colors,["--"+ink]:colors["--"+fill]},changes)[0].score,1);
      assert.ok(wb.sliderChecks(colors,changes).every(c=>c.score>=3));
      const broken={...colors,"--border-neutral-normal":colors["--text-neutral-strong"]};
      assert.ok(wb.sliderChecks(broken,changes).every(c=>c.score<3));
    }
  }
});

test("Input saves geometry by size and drops invalid edits without losing other controls", () => {
  const md = {...wb.inputGeometry("md"), radius:4, icon:17, gap:8};
  const input = {size:"md", sizes:{md}, variant:"soft", duration:0, roles:{value:"text-neutral-strong"}};
  const other = {heights:{md:29}, select:{size:"sm"}};
  const read = patch => wb.readChanges(JSON.stringify({...other,input:{...input,...patch}}));
  assert.deepEqual(read({}), {...other,input});
  const r = wb.inputRecipe(read({}));
  assert.equal(r.height,29);
  assert.equal(r.radius,4);
  assert.equal(r.duration,0);
  assert.equal(wb.inputRecipe(read({}),"sm").radius,0);
  assert.ok(wb.usages("text-neutral-strong",read({})).includes("Input / Value"));
  for (const patch of [{activeShadow:{spread:-1}}, {activeShadow:{opacity:101}}, {activeShadow:{blur:25}},
    {variant:"ghost"},{size:"xl"},{duration:-1},{roles:{value:"border-unknown"}},
    {sizes:{md:{...md,radius:42}}},{sizes:{md:null}}])
    assert.deepEqual(read(patch),other);
  const large = read({sizes:{sm:{...md,icon:24}}});
  assert.ok(wb.controlSizeIssues(large).some(issue=>issue.includes("Input sm")));
});

test("Input checks value, placeholder, icons and focus across variants", () => {
  for (const variant of wb.inputVariants) {
    const changes = {input:{variant}};
    const pair = resolve(changes);
    for (const mode of wb.modes) {
      const colors = pair[mode];
      const checks = wb.inputChecks(colors,changes);
      assert.equal(checks.filter(c=>c.min===4.5).length,6);
      assert.ok(checks.every(c=>c.score>=c.min));
      const fill = variant==="soft" ? colors["--bg-neutral-normal"] : colors["--canvas"];
      const broken = wb.inputChecks({...colors,"--text-neutral-subtle":fill},changes);
      assert.ok(broken.some(c=>c.name==="Placeholder / rest" && c.score<c.min));
    }
  }
});

test("Line tabs retain applied presets and keep icon and underline spacing independent", () => {
  assert.equal(wb.lineTabDefaults.size,"md");
  assert.deepEqual(wb.tabSizes.map(size => {
    const r = wb.lineTabRecipe({}, size);
    return [r.height, r.padding, r.gap, r.text.size, r.text.weight, r.thickness, r.lineGap];
  }), [
    [24,6,12,"xs","medium",1,2],
    [28,8,12,"sm","medium",1,4],
  ]);
  const tabs = {layout:"Label"};
  const md = {padding:6, gap:10, text:wb.tabDefaults.text, icon:18, iconGap:3, lineGap:2};
  const saved = {layout:"Trailing", icons:{Composer:"Drafts", Tabs:null}, sizes:{md}};
  const read = patch => wb.readChanges(JSON.stringify({tabs,lineTabs:{...saved,...patch}}));
  assert.deepEqual(read({}), {tabs,lineTabs:saved});
  assert.equal(wb.lineTabRecipe(read({})).lineGap, 2);
  assert.equal(wb.lineTabRecipe(read({}),"sm").lineGap, 2);
  assert.deepEqual(wb.controlSizeIssues(read({})), []);
  const tooTall = read({sizes:{md:{...md,icon:24,lineGap:6}}});
  assert.ok(wb.controlSizeIssues(tooTall).some(issue=>issue.includes("Line tabs md")));
  for (const invalid of [{layout:"Above"}, {icons:{Other:"Drafts"}}, {icons:{Tabs:4}},
    ...[{icon:25},{iconGap:13},{lineGap:-1}].map(patch=>({sizes:{md:{...md,...patch}}}))])
    assert.deepEqual(read(invalid), {tabs});
});

test("Graphite line tabs use brand and preserve custom neutral shades", () => {
  const draft = studio.workbenchDirection;
  const { colors: palette, pair } = studio.resolveDirection(draft);
  const role = wb.lineTabRole("indicator", draft.changes);
  assert.equal(role, "border-brand-strong");
  const neutral = "border-neutral-strong";
  assert.equal(pair.light["--" + neutral], palette.ramps.grey["90"]);
  const indicators = wb.lineTabChecks(pair.light, draft.changes).filter(c => c.role === role);
  assert.equal(indicators.length, 2);
  assert.ok(indicators.every(c => c.min === 3));
  const fallback = wb.lineTabChecks(pair.light, {}).filter(c => c.role === neutral);
  assert.equal(fallback.length, 2);
  assert.ok(fallback.every(c => c.score >= c.min));

  const saved = structuredClone(draft);
  saved.colors.shades[neutral] = "40";
  const restored = studio.resolveDirection(saved);
  assert.equal(restored.pair.light["--" + neutral], palette.ramps.grey["40"]);
  assert.equal(restored.pair.dark["--" + neutral], pair.dark["--" + neutral]);
});

test("Line tab geometry and bindings persist independently of segmented tabs", () => {
  const tabs = {gap: 3};
  const lineTabs = {size:"md", thickness:1, duration:0, roles:{indicator:"text-neutral-strong"},
    sizes:{md:{gap:24,padding:0,text:wb.tabDefaults.text}}};
  const read = patch => wb.readChanges(JSON.stringify({tabs,lineTabs:{...lineTabs,...patch}}));
  assert.deepEqual(read({}), {tabs,lineTabs});
  assert.equal(wb.lineTabRecipe({}).duration, 250);
  assert.equal(wb.lineTabRecipe(read({})).duration, 0);
  assert.equal(wb.tabRecipe(read({})).duration, 250);
  assert.equal(wb.lineTabRecipe(read({})).height, 28);
  assert.equal(wb.lineTabRecipe(read({})).gap, 24);
  assert.equal(wb.tabRecipe(read({})).gap, 3);
  assert.equal(wb.lineTabRole("indicator",read({})), "text-neutral-strong");
  for (const patch of [{thickness:0},{roles:{indicator:"bg-unknown"}},{sizes:{md:null}},{duration:-1}])
    assert.deepEqual(read(patch), {tabs});
  const pair = resolve(read({}));
  for (const mode of wb.modes) {
    const checks = wb.lineTabChecks(pair[mode],read({}));
    assert.ok(checks.every(c=>c.score>=c.min));
    assert.equal(checks.filter(c=>c.role==="text-neutral-strong" && c.min===3).length,2);
    assert.ok(!checks.some(c => c.min === 3 && c.name.endsWith("/ hover")));
  }
});

test("Select checks trigger and menu labels against rest and overlay colors", () => {
  const pair = resolve({});
  for (const mode of wb.modes) {
    const colors = pair[mode];
    const checks = wb.selectChecks(colors, {});
    assert.equal(checks.filter(check => check.min === 4.5).length, 12);
    assert.ok(checks.every(c => c.score >= c.min));
    const broken = wb.selectChecks({...colors, "--text-neutral-strong":colors["--bg-neutral-strong"]},
      {select:{roles:{active:"text-neutral-strong"}}});
    assert.ok(broken.some(c => c.name === "Selected / rest" && c.score < c.min));
  }
});

test("Workbench tabs preserve valid design decisions and reject invalid edits in isolation", () => {
  const tabs = { inset: 4, duration: 0, text: wb.tabDefaults.text, roles: { selection: "bg-neutral-strong" } };
  const read = value => wb.readChanges(JSON.stringify({ tabs: value, curve: 20 }));
  assert.deepEqual(read(tabs), { tabs, curve: 20 });
  assert.ok(wb.usages("bg-neutral-strong", { tabs }).includes("Tabs / Selection"));
  for (const invalid of [{ padding: 60 }, { inset: -1 }, { duration: 15 }, { text: { size: "xxl" } },
    { roles: { track: "text-unknown" } }, { roles: { label: "grey-100" } }, { unknown: 1 }]) {
    assert.deepEqual(read(invalid), { curve: 20 });
  }
});

test("Workspace tab presets keep earlier medium settings, motion and icon choices", () => {
  const original = {padding: 11, duration: 90, roles:{selection:"bg-neutral-strong"}};
  const tabs = {...original, size:"lg", layout:"Trailing", icons:{Personal:"Notes", All:null},
    sizes: {sm:{padding:5},lg:{icon:21,iconGap:9}}};
  const read = value => wb.readChanges(JSON.stringify({tabs:value, curve:20}));
  assert.deepEqual(read(original).tabs, original);
  const migrated = read(tabs).tabs;
  assert.deepEqual(migrated, {...tabs, size:"md", sizes:{sm:{padding:5}}});
  assert.equal(wb.tabRecipe({tabs:migrated}).padding, 11);
  assert.equal(wb.tabRecipe({tabs:migrated},"sm").padding, 5);
  assert.equal(wb.tabRecipe({tabs:migrated}).duration, 90);
  for (const bad of [{size:"other"}, {layout:"Top"}, {icons:{Other:"Home"}},
    {sizes:{sm:{roles:{}}}}, {sizes:{lg:{icon:99}}}, {sizes:{md:{height:25}}}])
    assert.deepEqual(read(bad), {curve:20});
});

test("Large tabs migrate to medium without overwriting saved settings or leaking into exports", () => {
  const changes = {
    tabs: { size:"lg", radius:3, sizes:{lg:{radius:5}}, icons:{All:null} },
    lineTabs: { size:"lg", duration:70, roles:{indicator:"border-neutral-strong"},
      sizes:{md:{padding:7,gap:9,text:wb.tabDefaults.text}, lg:{padding:12,gap:18,text:wb.tabDefaults.text}} },
  };
  const rev = {schema:1, id:"tabs", created:"today", rationale:"", direction:{...direction, changes}};
  const [saved] = studio.revisions(JSON.stringify([rev]));
  const c = saved.direction.changes;
  assert.deepEqual(c, wb.readChanges(JSON.stringify(changes)));
  assert.deepEqual(c.tabs, {size:"md", radius:3, icons:{All:null}});
  assert.deepEqual(c.lineTabs, {...changes.lineTabs, size:"md", sizes:{md:changes.lineTabs.sizes.md}});
  assert.deepEqual(studio.sizeGroup(c, "lg", {radius:6}).tabs, c.tabs);
  assert.doesNotMatch(studio.cssExport(saved.direction), /--tab-lg-/);
  assert.doesNotMatch(JSON.stringify(copyPayload(saved.direction, "Tabs", false)), /"lg"/);
});

test("Workspace tabs offer two sizes and default to medium without icons", () => {
  assert.deepEqual(wb.tabSizes, ["sm","md"]);
  assert.deepEqual(studio.workbenchDirection.changes.tabs.icons, {All:null, Personal:null, Clueso:null});
  assert.deepEqual(wb.workspaceTabDefaults, {size:"md", layout:"Leading"});
  assert.deepEqual(wb.tabSizes.map(id => {
    const {height, inset, padding, gap, icon, iconGap, radius, text} = wb.tabRecipe({}, id);
    return [height, inset, padding, gap, icon, iconGap, radius, text.size, text.weight];
  }), [
    [20, 2, 7, 2, 14, 6, 0, "xs", "medium"],
    [22, 3, 8, 6, 15, 6, 0, "xs", "medium"],
  ]);
});

test("Rounded segmented tracks follow the inset while square tracks stay square", () => {
  const tracks = changes => wb.tabSizes.map(size => wb.tabRecipe(changes, size).trackRadius);
  assert.deepEqual(tracks({}), [0, 0]);
  const tabs = { radius: 4, sizes: { sm: { radius: 4 } } };
  assert.deepEqual(tracks({ tabs }), [6, 7]);
  const custom = { tabs: { radius: 4, inset: 0, sizes: {
    sm: { radius: 0, inset: 5 },
  } } };
  const saved = wb.readChanges(JSON.stringify(custom));
  assert.deepEqual(tracks(saved), [0, 4]);
  assert.deepEqual(saved, custom);
});

test("Retiring the selection role preserves saved sizes and strong bindings", () => {
  const retired = "bg-neutral-selected";
  const strong = "bg-neutral-strong";
  assert.ok(!wb.roleIds.includes(retired));
  assert.equal(wb.tabRole("selection", {}), strong);
  for (const legacy of [true, false]) {
    const saved = wb.readChanges(JSON.stringify({
      roles: {[retired]: ["tint-100","tint-900"], [strong]: ["grey-150","grey-850"]},
      tabs: {gap:3, roles:{selection:retired}}, sidebar:{selection:retired},
      composer:{selection:retired}, surfaces:{"--selected":retired}
    }), legacy);
    assert.deepEqual(saved.roles, {[strong]: ["grey-150","grey-850"]});
    assert.deepEqual(saved.tabs, {gap:3, roles:{selection:strong}});
    assert.equal(saved.sidebar.selection, strong);
    assert.equal(saved.composer.selection, strong);
    assert.equal(saved.surfaces["--selected"], strong);
    assert.deepEqual(wb.readChanges(JSON.stringify(saved)), saved);
  }
});

test("Strong neutral ink uses opposite endpoints and preserves contrast order", () => {
  const changes = {tabs:{roles:{active:"text-neutral-strong",label:"text-neutral-normal"}}};
  assert.deepEqual(wb.readChanges(JSON.stringify(changes)),changes);
  const pair = resolve(changes);
  for (const mode of wb.modes) {
    const colors = pair[mode];
    assert.equal(colors["--text-neutral-strong"],pair.palette[mode === "light" ? "grey-1000" : "grey-0"]);
    assert.equal(wb.tabChecks(colors,changes).find(c=>c.name==="Selected / rest").role,"text-neutral-strong");
  }
  assert.deepEqual(wb.failures(appearance.builtins[0],pair),[]);
  const broken = resolve({roles:{"text-neutral-strong":["grey-650","grey-350"]}});
  assert.ok(wb.failures(appearance.builtins[0],broken).some(s=>s.includes("Text contrast")));
});

test("Workbench tabs check selected and unselected layers and reject invisible selection", () => {
  const pair = resolve({});
  for (const mode of wb.modes) {
    const colors = pair[mode];
    const checks = wb.tabChecks(colors, {});
    assert.ok(!checks.some(c => c.name.startsWith("Selected") && c.name.endsWith("/ hover")));
    for (const [label, surface] of [["Selected", "--bg-neutral-strong"], ["Unselected", "--raised"]]) {
      for (const state of label === "Selected" ? ["pressed"] : ["hover", "pressed"]) {
        const base = label === "Selected" ? foundations.compositeColor(colors["--overlay-selected"], colors["--raised"]) : colors[surface];
        const bg = foundations.compositeColor(colors["--overlay-hover"], base);
        const check = checks.find(c => c.name === label + " / " + state);
        assert.equal(check.score, foundations.contrastRatio(colors["--text-neutral-normal"], bg));
      }
    }
  }
  const broken = resolve({ tabs: { roles: { selection: "bg-neutral-normal" } } });
  assert.ok(wb.failures(appearance.builtins[0], broken).some(issue => issue.includes("Tabs / Selection on track")));
});

test("legacy assignments keep their primitive bindings and survive a second save", () => {
  const old = { roles: { "bg-neutral-normal": ["grey-0", "grey-1000"], "bg-neutral-interactive": ["grey-40","grey-960"] },
    composer: { background: "bg-neutral-interactive", actionHover: "bg-brand-strong-hover" },
    surfaces: { "--hover":"bg-neutral-interactive-hover", "--canvas":"bg-neutral-normal" },
    typography: { sizes: { lg:16 } } };
  const migrated = wb.readChanges(JSON.stringify(old), true);
  assert.deepEqual(migrated.surfaces, { "--canvas": "bg-neutral" });
  assert.deepEqual(migrated.composer, { background:"bg-neutral-normal" });
  assert.equal(resolve(migrated).dark["--bg-neutral-normal"], resolve({}).palette["grey-960"]);
  assert.equal(wb.typography(migrated.typography).size("lg"), 16);
  assert.deepEqual(wb.readChanges(JSON.stringify(migrated)), migrated);
});

test("applied Workbench settings seed new libraries without duplicating saved Brown", () => {
  const library = appearance.themeLibrary(null,null,null);
  assert.equal(library.active, "graphite");
  const brown = library.themes.find(t => t.name === "Brown");
  assert.deepEqual(brown.value, { ...appearance.defaults, hue:81, tint:21, contrast:13 });
  brown.id = "existing";
  brown.value.tint = 30;
  assert.deepEqual(appearance.themeLibrary(JSON.stringify(library),null,null),library);
  assert.equal(wb.defaultCurve,25);
  assert.deepEqual(wb.steps.map(wb.typography().size), [10,12,14,16,20,24,32,40]);
  assert.deepEqual(wb.leading, { tight: 1.15, normal: 1.4, relaxed: 1.5 });
  assert.deepEqual(wb.weights, { regular:300, medium:400, strong:470 });
  assert.deepEqual(wb.sidebarText.rows, {size:"xs",weight:"regular",line:"tight"});
});

test("shared primitives propagate through role bindings and surface overrides", () => {
  const changes={raw:{"grey-75":"#eeeeff"},surfaces:{"--body":"text-neutral-subtle"},type:{nav:{size:16,weight:450,leading:1.4}}};
  const loaded=wb.readChanges(JSON.stringify(changes));
  const pair=resolve(loaded);
  assert.equal(pair.dark["--foreground"],"#eeeeff");
  assert.equal(pair.dark["--body"],pair.dark["--dim"]);
  assert.notEqual(pair.light["--foreground"],"#eeeeff");
  assert.match(wb.typeVariables(loaded)["--type-nav"],/450 16px/);
  assert.deepEqual(wb.readChanges('{"raw":{"grey-75":"invalid"}}'),{});
  assert.deepEqual(wb.readChanges('{"surfaces":{"--body":"bg-neutral-normal"}}'),{});
});

test("Workbench text sizes carry default leading with independent weight and line overrides", () => {
  const edits = {
    typography: { sizes: { md: 15.5 }, line: { md: "relaxed" }, weights: { medium: 460 }, leading: { relaxed: 1.6 } },
    sidebarText: { rows: { size: "md", weight: "medium", line: "auto" } },
  };
  const loaded = wb.readChanges(JSON.stringify(edits));
  assert.deepEqual(loaded, edits);
  const vars = wb.typeVariables(loaded);
  assert.equal(vars["--text-md"], "15.5px");
  assert.equal(vars["--text-md-leading"], "var(--leading-relaxed)");
  assert.equal(vars["--leading-relaxed"], "1.6");
  assert.equal(vars["--weight-medium"], "460");
  assert.equal(vars["--text-3xl"], "32px");
  assert.equal(vars["--text-4xl"], "40px");
  assert.equal(vars["--type-nav"], undefined);
  assert.equal(wb.textFont(loaded.sidebarText.rows), "var(--weight-medium) var(--text-md)/var(--text-md-leading) var(--face)");
  assert.match(wb.textFont({ ...loaded.sidebarText.rows, line: "tight" }), /var\(--leading-tight\)/);
});

test("Workbench defaults xs to 10px but allows smaller positive overrides", () => {
  assert.equal(wb.typeVariables({})["--text-xs"], "10px");
  for (const xs of [1, 9, 10.5, 11, 11.5]) {
    const edits = { typography: { sizes: { xs } } };
    assert.deepEqual(wb.readChanges(JSON.stringify(edits)), edits);
  }
  for (const sizes of [{ xs: 0 }, { sm: -1 }]) {
    assert.deepEqual(wb.readChanges(JSON.stringify({ typography: { sizes } })), {});
  }
});

test("Older sparse edits that collide with new defaults survive applied settings and Studio restore", () => {
  const changes = { family: "Aspekta", typography: { sizes: { xl: 25 }, leading: { normal: 1.52 } } };
  const loaded = wb.readChanges(JSON.stringify(changes));
  assert.equal(loaded.family, "Aspekta");
  assert.deepEqual(wb.steps.map(wb.typography(loaded.typography).size), [10,12,14,17,25,28,36,48]);
  assert.deepEqual(wb.typography(loaded.typography).leading, { tight: 1.15, normal: 1.52, relaxed: 1.55 });
  const v = { schema: 1, id: "saved", created: "2026-12-18", rationale: "", direction: { ...direction, changes } };
  assert.deepEqual(studio.revisions(JSON.stringify([v]))[0].direction.changes, loaded);
});

test("Workbench rejects unordered scales and unknown modifiers", () => {
  assert.deepEqual(wb.typeIssues(), []);
  for (const typography of [{ sizes: { md: 18 } }, { weights: { medium: 300 } }, { leading: { tight: 1.6 } }]) {
    assert.ok(wb.typeIssues(typography).length);
    assert.deepEqual(wb.readChanges(JSON.stringify({ typography })), {});
  }
  assert.deepEqual(wb.readChanges('{"typography":{"line":{"md":"missing"}}}'), {});
  assert.deepEqual(wb.readChanges('{"sidebarText":{"rows":{"size":"4xl","weight":"regular","line":"auto"}}}'), {});
});

test("Graphite uses the reviewed sidebar without changing unconfigured recipes", () => {
  const d = studio.workbenchDirection;
  const { sidebarLayout, sidebarOptions, sidebar, sidebarText } = d.changes;
  assert.deepEqual(sidebarLayout, {
    width: 216, height: 28, collection: 24, padding: 9, gap: 8, spacing: 4, radius: 0,
    searchGap: 16, leadingIcon: 14, buttonIcon: 14, toggleIcon: 14, avatarSize: 28, avatarRadius: 0,
  });
  assert.deepEqual(sidebarOptions, { search: "Input", dividers: [], expand: "open-panel" });
  assert.deepEqual(sidebar, {
    count: "text-neutral-subtle", shortcutBorder: "border-neutral-subtle", avatarFill: "bg-neutral-strong",
    avatarInk: "icon-neutral-subtle", selection: "overlay-selected",
  });
  assert.deepEqual(sidebarText.rows, { size: "xs", weight: "regular", line: "tight" });
  const [saved] = studio.revisions(JSON.stringify([{
    schema: 1, id: "graphite", created: "today", parent: null, rationale: "", direction: d,
  }]));
  assert.deepEqual(saved.direction.changes, d.changes);
  assert.match(studio.cssExport(saved.direction), /--sidebar-avatarSize: 28px;/);
  assert.equal(wb.sidebarVariables({})["--sidebar-width"], "224px");
  assert.equal(wb.sidebarVariables({})["--sidebar-avatarSize"], "24px");
});

test("Sidebar geometry, row type and bindings travel together without saving preview state", () => {
  const d = structuredClone(studio.workbenchDirection);
  const defaults = wb.sidebarVariables(d.changes);
  assert.equal(defaults["--sidebar-width"], "216px");
  assert.equal(defaults["--sidebar-height"], "28px");
  assert.equal(defaults["--sidebar-collection"], "24px");
  assert.equal(defaults["--sidebar-selection"], wb.selectionCss());
  d.changes.sidebarLayout = {
    width: 256, height: 40, collection: 28, padding: 8, gap: 0, spacing: 0, radius: 0,
    searchGap: 0, leadingIcon: 16, buttonIcon: 14, toggleIcon: 20, avatarSize: 28, avatarRadius: 4,
  };
  d.changes.sidebarOptions = {
    search: "Input", collapse: "chevron-left", expand: "chevron-right",
    dividers: ["home", "collection-2", "account"],
  };
  d.changes.sidebar = {
    selection: "bg-accent-normal", label: "text-neutral-normal", count: "text-neutral-strong",
    shortcutBorder: "border-neutral-normal", avatarFill: "bg-brand-normal", avatarInk: "text-brand-strong",
  };
  d.changes.sidebarText = { rows: { size: "sm", weight: "medium", line: "tight" } };
  const save = () => studio.revisions(JSON.stringify([{
    schema: 1, id: "sidebar", created: "today", parent: null, rationale: "Density", direction: d,
  }]))[0].direction;
  assert.deepEqual(save().changes, d.changes);
  const css = studio.cssExport(save());
  for (const [key, n] of Object.entries(d.changes.sidebarLayout))
    assert.ok(css.includes("--sidebar-" + key + ": " + n + "px;"));
  assert.ok(css.includes("--sidebar-selection: var(--bg-accent-normal);"));
  assert.ok(css.includes("--sidebar-label: var(--text-neutral-normal);"));
  assert.ok(css.includes("--sidebar-count: var(--text-neutral-strong);"));
  assert.ok(css.includes("--sidebar-avatarFill: var(--bg-brand-normal);"));
  assert.ok(css.includes("--sidebar-row-font: " + wb.textFont(d.changes.sidebarText.rows) + ";"));
  for (const layout of [null, [], { collapsed: true }, { width: 321 }, { padding: 3 },
    { height: 27 }, { spacing: 1.5 }, { gap: -1 }, { radius: "0" }, { searchGap: -1 },
    { leadingIcon: 25 }, { buttonIcon: 11 }, { avatarSize: 49 }, { avatarRadius: -1 }]) {
    d.changes.sidebarLayout = layout;
    assert.throws(save, /Incompatible/);
  }
  delete d.changes.sidebarLayout;
  for (const options of [{ search: "Edit" }, { expand: "" }, { dividers: ["home", "home"] },
    { dividers: ["collection-0"] }, { dividers: ["invalid"] }]) {
    d.changes.sidebarOptions = options;
    assert.throws(save, /Incompatible/);
  }
  assert.deepEqual(wb.sidebarVariables(studio.workbenchDirection.changes), defaults);
});

test("Every sidebar row height admits a matching avatar and preserves smaller saved tiles", () => {
  for (let height = 28; height <= 48; height++) {
    for (const avatarSize of [16, height]) {
      const changes = { sidebarLayout: { height, avatarSize } };
      const saved = wb.readChanges(JSON.stringify(changes));
      assert.deepEqual(saved, changes);
      const vars = wb.sidebarVariables(saved);
      assert.equal(vars["--sidebar-height"], height + "px");
      assert.equal(vars["--sidebar-avatarSize"], avatarSize + "px");
    }
  }
});

test("Sidebar separators are positional and an empty list removes the default", () => {
  assert.deepEqual(wb.sidebarDividers({}), ["collections"]);
  assert.deepEqual(wb.sidebarDividers({ sidebarOptions: { dividers: [] } }), []);
  const visible = slots => [0, 1, 2, 3].map(index => wb.collectionDivider(index, slots));
  assert.deepEqual(visible(["collection-2"]), [false, true, false, false]);
  assert.deepEqual(visible(["between"]), [false, true, true, true]);
  assert.deepEqual(visible(["collection-1", "between"]), [true, true, true, true]);
});

test("sidebar decisions reference roles directly and retain saved assignments", () => {
  const migrated = wb.readChanges(JSON.stringify({ surfaces: { "--rail": "bg-neutral-normal", "--body": "text-neutral-subtle" } }), true);
  assert.deepEqual(migrated.sidebar, { background: "bg-neutral" });
  assert.deepEqual(migrated.surfaces, { "--body": "text-neutral-subtle" });
  assert.ok(wb.usages("bg-neutral", migrated).includes("Sidebar / Background"));
  assert.ok(!wb.usages("bg-neutral-subtle", migrated).includes("Sidebar / Background"));
  assert.equal(resolve(migrated).dark["--rail"], undefined);
  assert.equal(resolve(migrated).dark["--canvas"], resolve({}).dark["--canvas"]);
  const shared = { ...migrated, roles: { "bg-neutral": ["grey-50", "grey-950"] } };
  const pair = resolve(shared);
  assert.equal(pair.dark["--canvas"], pair.palette["grey-950"]);
  assert.equal(pair.dark["--" + wb.assignment("background", shared)], pair.dark["--canvas"]);
  assert.deepEqual(wb.readChanges('{"sidebar":{"label":"bg-unknown"}}'), {});
});

test("Sidebar shortcut ink follows its role on both Search surfaces", () => {
  for (const search of ["Row", "Input"]) {
    const edits = { sidebar: { count: "text-neutral-strong" }, sidebarOptions: { search }, input: { variant: "outline" } };
    assert.equal(wb.sidebarVariables(edits)["--sidebar-search-fill"], "var(--bg-neutral)");
    const pair = resolve(edits);
    for (const mode of wb.modes) {
      const colors = { ...pair[mode], "--canvas": "#808080" };
      const checks = wb.sidebarChecks(colors, edits);
      const fill = colors[search === "Input" ? "--bg-neutral" : "--bg-neutral-subtle"];
      const hover = foundations.compositeColor(colors["--overlay-hover"], fill);
      const shortcut = checks.find(c => c.name === "Search shortcut · Hover");
      assert.equal(shortcut.role, "text-neutral-strong");
      assert.equal(shortcut.score, foundations.contrastRatio(colors["--text-neutral-strong"], hover));
      assert.equal(checks.some(c => c.name.includes("Selected · Hover")), false);
      assert.ok(checks.some(c => c.name === "Active label · Hover"));
    }
  }
});

test("sidebar contrast uses pressed overlays on both selected and ordinary rows", () => {
  const theme = appearance.builtins[0];
  const pair = resolve({});
  const colors = pair.dark;
  const checks = wb.sidebarChecks(colors, {});
  for (const selected of [false, true]) {
    const fill = selected ? foundations.compositeColor(colors["--overlay-selected"], colors["--bg-neutral-subtle"]) : colors["--bg-neutral-subtle"];
    const pressed = foundations.compositeColor(colors["--overlay-hover"], fill);
    assert.equal(checks.find(c => c.name === "Active label · " + (selected ? "Selected · " : "") + "Pressed").score,
      foundations.contrastRatio(colors["--text-neutral-normal"], pressed));
  }
  const invalid = resolve({ roles: { "overlay-hover": ["black-4", "white-9"] } });
  assert.ok(!wb.failures(theme, invalid).some(p => p.includes("Pressed opacity")));
  assert.deepEqual(wb.readChanges('{"roles":{"overlay-hover":["grey-0","grey-1000"]}}'), {});
  assert.deepEqual(wb.readChanges('{"raw":{"black-4":"#ffffff"}}'), {});
});

test("Graphite composer decisions use shared spacing, typography and corner exports", () => {
  const d = structuredClone(studio.workbenchDirection);
  assert.deepEqual(d.changes.composer, { background: "bg-neutral", border: "border-neutral-subtle" });
  assert.deepEqual(d.changes.composerText.input, { size: "sm", weight: "regular", line: "auto" });
  assert.equal(wb.composerRole("background", {}), "bg-neutral-normal");
  assert.equal(wb.composerText.input.size, "lg");
  assert.equal(wb.composerRole("controls", d.changes), "icon-neutral-normal");
  const blue = { button: { roles: { ghost: "text-accent-strong" } } };
  assert.equal(wb.composerRole("controls", blue), "icon-neutral-normal");
  assert.equal(wb.composerRole("controls", { ...blue, composer: { controls: "text-neutral-normal" } }), "text-neutral-normal");
  d.space.inset = 24;
  d.space.narrowInset = 12;
  d.corners.composer = 0;
  const [saved] = studio.revisions(JSON.stringify([{
    schema: 1, id: "composer", created: "today", parent: null, rationale: "", direction: d,
  }]));
  assert.deepEqual(saved.direction.changes, d.changes);
  const css = studio.cssExport(saved.direction);
  for (const rule of ["--space-inset: var(--space-6)", "--space-narrow-inset: var(--space-3)",
    "--radius-outer: 0px", "--composer-background: var(--bg-neutral)",
    "--composer-border: var(--border-neutral-subtle)", "--composer-input-font: " + wb.textFont(d.changes.composerText.input)]) {
    assert.equal(css.split(rule + ";").length, 3, rule);
  }
});

test("Composer waveform smooths live levels and cycles independently while processing", () => {
  const { columns, voiceLevel } = loadSource("../src/app/workbench/voice-signal.ts");
  assert.equal(columns, 24);
  const samples = Array(columns).fill(0);
  samples[10] = 1;
  assert.deepEqual([8, 9, 10, 11, 12].map(i => voiceLevel(samples, i)), [0, 0.2, 0.6, 0.2, 0]);
  for (let i = 0; i < columns; i++) {
    assert.equal(voiceLevel(Array(columns).fill(1), i), 1);
    for (let ms = 0; ms < 1200; ms += 40) {
      const level = voiceLevel([], i, ms);
      assert.ok(level >= 0.08 && level <= 0.73);
      assert.equal(level, voiceLevel(samples, i, ms + 1200));
    }
  }
  assert.ok(voiceLevel([], 12, 0) > voiceLevel([], 12, 600));
});

test("composer assignments round trip independently of sidebar and workspace roles", () => {
  const edits = {
    composer: { background: "bg-neutral-subtle", controls: "text-neutral-normal" },
    composerText: { input: { size: "md", weight: "medium", line: "relaxed" } },
  };
  const saved = wb.readChanges(JSON.stringify(edits));
  assert.deepEqual(saved, edits);
  assert.equal(wb.composerRole("background", saved), "bg-neutral-subtle");
  assert.ok(wb.usages("bg-neutral-subtle", saved).includes("Composer / Background"));
  assert.ok(!wb.usages("bg-neutral-normal", saved).includes("Composer / Background"));
  assert.equal(resolve(saved).dark["--raised"], resolve({}).dark["--raised"]);
  assert.equal(wb.assignment("label", saved), "text-neutral-normal");
  assert.deepEqual(wb.readChanges('{"composer":{"controls":"grey-50"}}'), {});
  assert.deepEqual(wb.readChanges('{"composerText":{"input":{"size":"md","weight":"unknown","line":"auto"}}}'), {});
});

test("composer checks selected tool overlays and blocks a disappearing border", () => {
  const colors = resolve({}).light;
  const bg = foundations.compositeColor(colors["--overlay-hover"], foundations.compositeColor(colors["--overlay-selected"], colors["--bg-neutral-normal"]));
  const selected = wb.composerChecks(colors, {}).find(c => c.name === "Active control · Selected · Pressed");
  assert.equal(selected.score, foundations.contrastRatio(colors["--icon-neutral-strong"], bg));
  const failed = resolve({ roles: { "border-neutral-normal": ["grey-50", "grey-750"] } });
  assert.ok(wb.failures(appearance.builtins[0], failed).some(s => s.includes("light · Composer / Border")));
});

test("the neutral curve preserves custom stops and other families", () => {
  const initial = resolve({});
  const edited = resolve(wb.readChanges('{"curve":15,"raw":{"grey-75":"#eeeeff"}}'));
  assert.notEqual(edited.palette["grey-350"], initial.palette["grey-350"]);
  assert.equal(edited.dark["--text-neutral-normal"], "#eeeeff");
  assert.equal(edited.palette["brand-400"], initial.palette["brand-400"]);
  assert.deepEqual(wb.readChanges('{"curve":100}'), {});
});

test("previous appearance and saved directions seed the theme library only once", () => {
  const value = { ...appearance.defaults, contrast: 71 };
  const old = JSON.stringify({ presets: [
    { name: "Old study", tokens: {} },
    { name: "Ink", rationale: "Deeper", tokens: { appearance: value } },
  ] });
  const library = appearance.themeLibrary(null, JSON.stringify(value), old);
  const selected = library.themes.find(t => t.id === library.active);
  assert.equal(selected.name, "Ink");
  assert.equal(selected.rationale, "Deeper");
  assert.equal(library.themes.length, appearance.builtins.length + 2);
  const saved = { ...library, active: "paper" };
  assert.deepEqual(appearance.themeLibrary(JSON.stringify(saved), null, old), saved);
  assert.equal(appearance.themeLibrary(null, JSON.stringify(value), null).active, "previous");
});

test("only the linked brand accent follows edits to the primary definition", () => {
  const action = (accent, brand) => appearance.appearanceVariables({ ...appearance.defaults, accent }, true, brand)["--primary"];
  assert.notEqual(action("brand", "#008080"), action("brand", "#ff0000"));
  assert.equal(action("#999999", "#008080"), action("#999999", "#ff0000"));
});

test("appearance bounds invalid preferences and preserves readable surfaces", () => {
  assert.deepEqual(appearance.normalize({ accent: "bad", hue: NaN }), appearance.defaults);
  for (const dark of [true, false]) {
    for (const accent of ["", "#ffffff", "#000000", "#ffff00", "#8070ee"]) {
      for (const contrast of [0, 50, 100]) {
        const v = appearance.appearanceVariables({ ...appearance.defaults, accent, tint: 100, intensity: 100, contrast }, dark);
        for (const [fg, bg] of [["--foreground", "--selected"], ["--dim", "--raised"], ["--secondary-ink", "--hover"], ["--primary-foreground", "--primary"]]) {
          const ratio = foundations.contrastRatio(v[fg], v[bg]);
          assert.ok(ratio >= 4.5, JSON.stringify({dark, accent, contrast, fg, bg, ratio}));
        }
      }
    }
  }
});
const { resolveInk, harmonise, optimiseFill } = loadSource("../src/lib/context-ink.ts", { "./color-foundations": foundations });

test("tinted ink and optimised fills preserve readable hierarchy across both modes", () => {
  const ends = ["#fff", "#18161e"];
  for (const page of ends) {
    for (const family of ["amber", "green", "red", "purple"]) {
      const fill = foundations.physicalRamps[family][page === "#fff" ? 600 : 400];
      assert.deepEqual(harmonise(fill, page, ends, 0), resolveInk(fill, page, ends, "Context"));
      assert.ok(harmonise(fill, page, ends, .8).subtle.contrast >= 4.5);
      for (const polarity of ["Auto", "Light", "Dark"]) {
        const next = optimiseFill(fill, ends, 8, polarity, .8);
        const ink = harmonise(next, page, ends, .8, 8);
        assert.ok(ink.strong.contrast >= 8, family + polarity);
        assert.ok(ink.normal.contrast >= 7);
        assert.ok(ink.subtle.contrast >= 4.5);
        assert.ok(ink.strong.contrast > ink.normal.contrast);
      }
    }
  }
});

test("context ink preserves useful contrast and flags fills with limited headroom", () => {
  const ends = ["#fff", "#18161e"];
  for (const page of ends) {
    const opposite = ends.find(value => value !== page);
    const fixed = resolveInk(opposite, page, ends, "Fixed");
    const alpha = resolveInk(opposite, page, ends, "Alpha");
    const adapted = resolveInk(opposite, page, ends, "Context");
    assert.equal(fixed.normal.value, resolveInk(page, page, ends, "Fixed").normal.value);
    assert.notEqual(alpha.normal.value, fixed.normal.value);
    assert.ok(adapted.strong.contrast > adapted.normal.contrast);
    assert.ok(adapted.normal.contrast > adapted.subtle.contrast);
    assert.ok(adapted.subtle.contrast >= 4.5);
    assert.ok(adapted.line.contrast < adapted.subtle.contrast);
    const constrained = resolveInk("#777", page, ends, "Context");
    assert.ok(constrained.strong.limited);
    assert.ok(constrained.normal.limited);
  }
});
const neutral = loadSource("../src/lib/interfere-neutrals.ts");
test("Periwinkle replaces retired defaults without changing authored ramp stops or button settings", () => {
  const { adoptPeriwinkle, initialStudy, buttonDefaults } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations, "../brand": brand });
  const old = { ...brand.starterPalettes.brand, 600: "#5a47d7", 700: "#434343" };
  const next = brand.adoptBrandRamp(old);
  assert.equal(next[600], brand.starterPalettes.brand[600]);
  assert.equal(next[700], "#434343");
  assert.equal(old[600], "#5a47d7");
  const draft = adoptPeriwinkle({ ...initialStudy, accent: "#6321f2", button: { start: "#7343fa", end: "#221133", angle: 90 } });
  assert.equal(draft.accent, brand.periwinkle);
  assert.deepEqual(draft.button, { end: "#221133", angle: 90 });
  for (const color of [buttonDefaults.start, buttonDefaults.end]) {
    assert.ok(foundations.contrastRatio("#fff", color) >= 4.5);
  }
});
test("Overused Grotesk preserves independent features and swaps competing digit sets", () => {
  const { alternates, defaultFeatures, toggleFeature, featureSettings } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations, "../brand": brand });
  assert.equal(Object.keys(alternates).length, 17);
  assert.deepEqual(defaultFeatures, ["ss02"]);
  assert.match(featureSettings(), /"ss02" 1/);
  assert.match(featureSettings(), /"ss11" 0/);
  assert.match(featureSettings(toggleFeature(defaultFeatures, "ss11")), /"ss11" 1/);
  assert.match(featureSettings([]), /"ss02" 0/);
  const active = ["ss01", "cv05", "cv02", "cv04"].reduce(toggleFeature, defaultFeatures);
  assert.deepEqual(active, ["ss02", "ss01", "cv05", "cv04"]);
  assert.deepEqual(toggleFeature(active, "ss02"), ["ss01", "cv05", "cv04"]);
});
test("neutral tint follows each accent in both modes and can be removed", () => {
  const { initialStudy, accents, studyFills } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations, "../brand": brand });
  const Color = require("colorjs.io").default;
  for (const dark of [true, false]) for (const accent of Object.values(accents)) {
    const hue = new Color(accent).to("oklch").coords[2];
    for (const key of ["normal","subtle"]) {
      const value = tint => new Color(studyFills(dark,{...initialStudy,accent,tint})[key]).to("oklch").coords;
      assert.ok(value(0)[1] < .001);
      assert.ok(value(80)[1] > .003);
      assert.ok(Math.abs(value(80)[2]-hue) < 12);
    }
  }
});
test("monochrome removes tint and editing one accent preserves its counterpart", () => {
  const { initialStudy, neutralAccent, studyFills } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations, "../brand": brand });
  const Color = require("colorjs.io").default;
  for (const dark of [true, false]) {
    const fills = studyFills(dark, { ...initialStudy, accent: neutralAccent, tint: 100 });
    for (const fill of Object.values(fills)) {
      assert.ok(new Color(fill).to("oklch").coords[1] < 0.001);
    }
  }
  const edited = { ...initialStudy, darkAccent: "oklch(75% 0.1 310)" };
  assert.deepEqual(studyFills(false, edited), studyFills(false, initialStudy));
  assert.notEqual(studyFills(true, edited).brand, studyFills(true, initialStudy).brand);
});
test("study matches divider ratios across controls and reports text polarity", () => {
  const { initialStudy, accents, studyFills, studyRoles, studyLc } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations, "../brand": brand });
  for (const dark of [false,true]) for (const separation of [1,12]) {
    const {normal,subtle} = studyFills(dark,{...initialStudy,separation,lightness:88,darkness:40});
    assert.equal(studyLc(studyRoles(normal,18).strong, normal)<0,dark);
    for (const fill of [normal,subtle,...Object.values(accents)]) {
      const ink=studyRoles(fill,18,1.5);
      assert.ok(Math.abs(foundations.contrastRatio(ink.line,fill)-1.5)<0.01);
    }
  }
});
test("study inks adapt to the fill and retain emphasis order", () => {
  const { initialStudy, studyFills, studyRoles } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations, "../brand": brand });
  for (const dark of [true, false]) for (const separation of [1, 12]) {
    const fills = studyFills(dark, { ...initialStudy, separation });
    for (const fill of [...Object.values(fills), "#5a47d7", "#add18a"]) {
      const ink = studyRoles(fill, 18);
      const ratio = color => foundations.contrastRatio(color, fill);
      assert.ok(ratio(ink.strong) >= 4.5);
      assert.ok(ratio(ink.strong) > ratio(ink.normal) && ratio(ink.normal) > ratio(ink.subtle));
      assert.ok(ratio(studyRoles(fill, 50).line) > ratio(ink.line));
    }
  }
});
const nomenclature = loadSource("../src/lib/color-nomenclature.ts");
const patterns = loadSource("../src/lib/background-patterns.ts");
const greyNaming = loadSource("../src/lib/grey-naming.ts");
const recipes = loadSource("../src/lib/component-recipes.ts");
const { adoptConcreteFoundations, adoptDesignDirection, createDesignSystem, adoptTypographyDefaults, adoptInterfereNeutrals, resolveColors, systemVariables, systemCss, tokenNameAvailable, assignSentiment, colorDefinition, recommendedColorPair, upgradeColorSystem, upgradeFoundations, applyTypeScale } = loadSource("../src/lib/design-system.ts", { "@/lib/brand": brand, "@/lib/color-foundations": foundations, "@/lib/interfere-neutrals": neutral, "@/lib/color-nomenclature": nomenclature, "@/lib/background-patterns": patterns, "@/lib/grey-naming": greyNaming, "@/lib/component-recipes": recipes });
const source = {
  palettes: brand.starterPalettes,
  colors: brand.semanticColors(brand.starterPalettes),
  typography: { sans: brand.baseFont, serif: brand.baseFont, baseSize: 16, bodyWeight: 300, headingWeight: 300, labelWeight: 400, lineHeight: 1.55, tracking: 0 },
  layout: { gutter: 48, pageWidth: 1160, sectionGap: 88, radius: 8, density: 1 },
};

test("typography adoption preserves saved directions and subsequent edits", () => {
  const saved = createDesignSystem({ ...source, typography: { ...source.typography, tracking: 0.03 } });
  saved.definitions.find((entry) => entry.id === "weight-text").name = "body-weight";
  const working = adoptTypographyDefaults(saved);
  assert.equal(saved.definitions.find((entry) => entry.id === "weight-text").value, 300);
  assert.equal(working.definitions.find((entry) => entry.id === "weight-text").value, 400);
  assert.equal(working.definitions.find((entry) => entry.id === "weight-title").value, 500);
  assert.equal(working.definitions.find((entry) => entry.id === "weight-label").value, 500);
  assert.equal(systemVariables(working, source.palettes, false)["--text-md-weight"], "var(--body-weight)");
  assert.equal(working.typography.find((entry) => entry.id === "title-md").letterSpacing, "tracking-default");
  assert.equal(working.definitions.find((entry) => entry.id === working.typography.find((entry) => entry.id === "text-md").letterSpacing).value, 0);
  working.definitions.find((entry) => entry.id === "weight-text").value = 500;
  const restored = adoptTypographyDefaults(JSON.parse(JSON.stringify(working)));
  assert.equal(restored.definitions.find((entry) => entry.id === "weight-text").value, 500);
  assert.equal(restored.definitions.length, working.definitions.length);
});

test("brand direction preserves colors and references through semantic renames", () => {
  const old = adoptInterfereNeutrals(createDesignSystem(source));
  const current = adoptDesignDirection(old);
  for (const dark of [false, true]) assert.deepEqual(resolveColors(current, source.palettes, dark), resolveColors(old, source.palettes, dark));
  const role = current.colors.find((entry) => entry.id === "secondary");
  assert.equal(role.name, "bg-neutral-interactive");
  assert.ok(role.aliases.includes("bg-control"));
  role.name = "bg-neutral-action";
  const vars = systemVariables(current, source.palettes, false);
  assert.equal(vars["--bg-control"], "var(--bg-neutral-action)");
  assert.equal(tokenNameAvailable(current, "primary", "bg-brand-strong", "bg-control"), false);
  for (const [key, value] of Object.entries(vars)) {
    const target = /^var\((--[^)]+)\)$/.exec(value)?.[1];
    if (target) { assert.notEqual(key, target); assert.ok(target in vars); }
  }
  for (const id of ["font-text", "font-title"]) {
    assert.match(current.definitions.find((entry) => entry.id === id).value, /Overused Grotesk/);
  }
  assert.equal(adoptDesignDirection(current), current);
});

test("pattern settings survive saves and export renamed semantic references", () => {
  const system = adoptDesignDirection(createDesignSystem(source));
  system.pattern = { ...patterns.defaultPattern, kind: "grid", spacing: 32 };
  system.colors.find((entry) => entry.id === "foreground").name = "text-ink";
  const restored = JSON.parse(JSON.stringify(system));
  const css = systemCss(restored, source.palettes);
  assert.match(css, /\.wb-pattern/);
  assert.match(css, /var\(--text-ink\) 30%/);
  assert.match(css, /background-size: 32px 32px/);
  for (const kind of ["dots", "lines", "grid", "diagonal"]) assert.ok(patterns.patternStyle({ ...restored.pattern, kind }, restored.colors).backgroundImage);
});

test("migration preserves custom light and dark values", () => {
  const system = createDesignSystem({ ...source, colors: { ...source.colors, primary: "#112233" }, darkColors: { primary: "#abcdef" } });
  assert.equal(resolveColors(system, source.palettes, false).primary, "#112233");
  assert.equal(resolveColors(system, source.palettes, true).primary, "#abcdef");
});
test("renaming definitions and semantics keeps consumer bindings", () => {
  const system = createDesignSystem(source);
  system.definitions.find((entry) => entry.id === "brand-600").name = "violet-core";
  system.colors.find((entry) => entry.id === "primary").name = "action-brand";
  const variables = systemVariables(system, source.palettes, false);
  assert.equal(variables["--action-brand"], "var(--violet-core)");
  assert.equal(variables["--primary"], "var(--action-brand)");
  assert.equal(variables["--bg-brand-strong"], "var(--action-brand)");
});
test("ramp edits propagate through references and inverse theme pairs swap", () => {
  const system = createDesignSystem(source);
  const palettes = { ...source.palettes, brand: { ...source.palettes.brand, 600: "#445566" } };
  colorDefinition(system, "purple", 600).value = "#445566";
  assert.equal(resolveColors(system, palettes, false).primary, "#445566");
  assert.equal(resolveColors(system, palettes, false).surfaceInverse, source.palettes.neutral[1000]);
  assert.ok(foundations.sameColor(resolveColors(system, palettes, true).surfaceInverse, "white"));
});
test("typography has only title and text roles with independent properties", () => {
  const system = createDesignSystem(source);
  assert.deepEqual([...new Set(system.typography.map((recipe) => recipe.role))], ["title", "text"]);
  assert.equal(system.typography.length, 12);
  const recipe = system.typography.find((entry) => entry.id === "title-xl");
  assert.equal(recipe.family, "font-title");
  assert.notEqual(recipe.size, recipe.lineHeight);
  assert.equal(systemVariables(system, source.palettes, false)["--title-xl-color"], "var(--text-neutral-strong)");
});
test("exports contain no self-references or missing variable targets", () => {
  const system = createDesignSystem(source);
  for (const dark of [false, true]) {
    const variables = systemVariables(system, source.palettes, dark);
    for (const [name, value] of Object.entries(variables)) {
      const reference = /^var\((--[^)]+)\)$/.exec(value)?.[1];
      if (reference) { assert.notEqual(name, reference); assert.ok(reference in variables, reference); }
    }
  }
  assert.match(systemCss(system, source.palettes), /\.dark/);
});
test("names reject collisions, invalid CSS names and compatibility aliases", () => {
  const system = createDesignSystem(source);
  for (const next of ["background", "font-sans", "title-md-size", "grey-50", "Bad Name", "color;}"]) assert.equal(tokenNameAvailable(system, "primary", "bg-brand-strong", next), false, next);
  assert.equal(tokenNameAvailable(system, "primary", "bg-brand-strong", "action-brand"), true);
});

test("all five physical ramps are complete, ordered and anchored", () => {
  const Color = require("colorjs.io").default;
  const system = createDesignSystem(source);
  for (const family of foundations.physicalFamilies) {
    const ramp = system.definitions.filter((entry) => entry.family === family);
    assert.equal(ramp.length, 13);
    let previous = 2;
    for (const entry of ramp) {
      const color = new Color(entry.value);
      assert.ok(color.inGamut("srgb", { epsilon: 0.0001 }), entry.name);
      const lightness = color.to("oklch").coords[0];
      assert.ok(lightness <= previous, entry.name);
      previous = lightness;
    }
  }
  assert.ok(foundations.sameColor(colorDefinition(system, "grey", 1000).value, "#18161e"));
  assert.ok(foundations.sameColor(colorDefinition(system, "purple", 500).value, brand.periwinkle));
});

test("sentiment reassignment keeps physical colors and unrelated bindings intact", () => {
  const system = createDesignSystem(source);
  const next = assignSentiment(system, "brand", "green");
  assert.equal(next.colors.find((role) => role.id === "primary").light, colorDefinition(next, "green", 600).id);
  assert.equal(next.colors.find((role) => role.id === "background").light, system.colors.find((role) => role.id === "background").light);
  assert.deepEqual(next.definitions, system.definitions);
});

test("explicit light and dark pairs maintain readable sentiment text", () => {
  const system = createDesignSystem(source);
  for (const purpose of foundations.sentiments) {
    const bg = system.colors.find((role) => role.name === `bg-${purpose}-weakest`);
    const text = system.colors.find((role) => role.name === `text-${purpose}-strong`);
    for (const mode of ["light", "dark"]) {
      const raw = (id) => system.definitions.find((entry) => entry.id === id).value;
      assert.ok(foundations.contrastRatio(raw(text[mode]), raw(bg[mode])) >= 4.5, `${purpose} ${mode}`);
    }
  }
  for (const family of foundations.physicalFamilies) {
    const next = assignSentiment(system, "brand", family);
    const role = next.colors.find((entry) => entry.id === "primaryForeground");
    const pair = recommendedColorPair(next, role);
    const fillPair = recommendedColorPair(next, next.colors.find((entry) => entry.id === "primary"));
    for (const mode of ["light", "dark"]) {
      const foreground = next.definitions.find((entry) => entry.id === pair[mode]).value;
      const fill = next.definitions.find((entry) => entry.id === fillPair[mode]).value;
      assert.ok(foundations.contrastRatio(foreground, fill) >= 4.5, `${family} ${mode}`);
    }
  }
});

test("version one migration preserves authored names and mode references", () => {
  const current = createDesignSystem(source);
  const old = { ...current, version: 1, sentiments: undefined, definitions: current.definitions.map((entry) => entry.family === "purple" ? { ...entry, family: undefined, name: entry.step === 600 ? "my-purple" : `brand-${entry.step}`, palette: { family: "brand", step: entry.step } } : entry) };
  const palettes = { ...source.palettes, brand: { ...source.palettes.brand, 600: "#6677cc" } };
  old.colors.find((entry) => entry.id === "primary").dark = "brand-600";
  const next = upgradeColorSystem(old, palettes);
  assert.equal(colorDefinition(next, "purple", 600).name, "my-purple");
  assert.equal(colorDefinition(next, "purple", 600).value, "#6677cc");
  assert.equal(next.colors.find((entry) => entry.id === "primary").dark, "brand-600");
  assert.deepEqual(next.typography, old.typography);
  assert.strictEqual(upgradeColorSystem(next, palettes), next);
});

test("foundation upgrade preserves custom recipes, names and values without rescaling", () => {
  const old = createDesignSystem(source);
  delete old.foundationVersion;
  delete old.typeScale;
  old.definitions.find((entry) => entry.id === "size-xl").value = 37;
  old.colors.find((entry) => entry.id === "card").name = "my-reading-plane";
  const next = upgradeFoundations(old);
  assert.equal(next.definitions.find((entry) => entry.id === "size-xl").value, 37);
  assert.equal(next.colors.find((entry) => entry.id === "card").name, "my-reading-plane");
  assert.deepEqual(next.typography, old.typography);
  assert.strictEqual(upgradeFoundations(next), next);
});

test("surface contracts and renamed consumer aliases remain connected", () => {
  const system = createDesignSystem(source);
  system.colors.find((entry) => entry.id === "card").name = "reading-plane";
  for (const dark of [false, true]) {
    const vars = systemVariables(system, source.palettes, dark);
    assert.equal(vars["--bg-surface"], "var(--reading-plane)");
    assert.equal(vars["--card"], "var(--reading-plane)");
    assert.equal(vars["--bg-neutral-surface"], "var(--reading-plane)");
    assert.ok(vars["--bg-control-hover"]);
    assert.ok(vars["--bg-sunken"]);
  }
  assert.equal(tokenNameAvailable(system, "primary", "bg-brand-strong", "bg-surface"), false);
  assert.equal(tokenNameAvailable(system, "card", "reading-plane", "bg-surface"), true);
  assert.equal(tokenNameAvailable(system, "card", "reading-plane", "card"), false);
});

test("type scale generates independent responsive tiers and survives JSON roundtrip", () => {
  const system = createDesignSystem(source);
  const scale = { desktop: { base: 18, ratio: 1.25 }, tablet: { base: 16, ratio: 1.2 }, mobile: { base: 15, ratio: 1.1 } };
  const next = applyTypeScale(system, scale);
  const size = next.definitions.find((entry) => entry.id === "size-xl");
  assert.equal(size.value, 28.13);
  assert.equal(size.responsive.mobile, 18.15);
  assert.equal(size.responsive.tablet, 23.04);
  assert.equal(system.definitions.find((entry) => entry.id === "size-md").value, 16);
  const restored = JSON.parse(JSON.stringify(next));
  assert.deepEqual(restored.typeScale, scale);
  assert.deepEqual(restored.definitions, next.definitions);
  assert.match(systemCss(restored, source.palettes), /@container wb-preview/);
});

test("responsive references and modifier aliases survive definition and recipe renames", () => {
  const system = createDesignSystem(source);
  system.definitions.find((entry) => entry.id === "size-xl").name = "display-size";
  system.definitions.find((entry) => entry.id === "type-weight-light").name = "weight-delicate";
  system.typography.find((entry) => entry.id === "title-xl").name = "editorial-title";
  const vars = systemVariables(system, source.palettes, false);
  assert.equal(vars["--editorial-title-size-mobile"], "var(--display-size-mobile)");
  assert.equal(vars["--title-xl-size-mobile"], "var(--editorial-title-size-mobile)");
  assert.equal(vars["--type-weight-light"], "var(--weight-delicate)");
  for (const [key, value] of Object.entries(vars)) {
    const target = /^var\((--[^)]+)\)$/.exec(value)?.[1];
    if (target) { assert.notEqual(key, target); assert.ok(target in vars, target); }
  }
});

test("invalid scale input cannot corrupt saved definitions", () => {
  const system = createDesignSystem(source);
  for (const base of [NaN, 0, 100, Infinity]) assert.strictEqual(applyTypeScale(system, { ...system.typeScale, mobile: { base, ratio: 1.2 } }), system);
  for (const ratio of [NaN, 0, 2, Infinity]) assert.strictEqual(applyTypeScale(system, { ...system.typeScale, mobile: { base: 16, ratio } }), system);
});

test("Interfere neutrals retain exact light, dark and alpha definitions", () => {
  const Color = require("colorjs.io").default;
  const system = adoptInterfereNeutrals(createDesignSystem(source));
  assert.equal(system.definitions.filter((entry) => entry.neutralScale).length, 48);
  const raw = (id) => system.definitions.find((entry) => entry.id === id).value;
  assert.deepEqual(new Color(raw("grey-light-1")).coords, [.988, .988, .988]);
  assert.deepEqual(new Color(raw("grey-dark-1")).coords, [.067, .067, .067]);
  assert.equal(new Color(raw("grey-light-a3")).alpha, .063);
  assert.equal(new Color(raw("grey-dark-a3")).alpha, .071);
  assert.equal(raw("neutral-page-dark"), "oklch(15% 0 0)");
  const colors = resolveColors(system, source.palettes, true);
  assert.equal(colors.background, raw("neutral-page-dark"));
  assert.equal(colors.secondary, raw("grey-dark-a3"));
  assert.equal(colors["bg-shell"], "#000");
});

test("appearance adoption is additive and leaves saved source directions untouched", () => {
  const original = createDesignSystem(source);
  original.colors.find((entry) => entry.id === "card").name = "reading-plane";
  const snapshot = JSON.stringify(original);
  const next = adoptInterfereNeutrals(original);
  assert.equal(JSON.stringify(original), snapshot);
  assert.equal(next.colors.find((entry) => entry.id === "card").name, "reading-plane");
  assert.deepEqual(next.typography, original.typography);
  for (const definition of original.definitions) assert.deepEqual(next.definitions.find((entry) => entry.id === definition.id), definition);
  assert.strictEqual(adoptInterfereNeutrals(next), next);
});

test("solid actions keep white labels and readable fixed fills in every brand family", () => {
  const system = adoptInterfereNeutrals(createDesignSystem(source));
  for (const purpose of ["brand", "negative"]) for (const family of foundations.physicalFamilies) {
    const next = assignSentiment(system, purpose, family);
    const stem = purpose === "brand" ? "primary" : "destructive";
    const light = resolveColors(next, source.palettes, false);
    const dark = resolveColors(next, source.palettes, true);
    assert.ok(foundations.sameColor(light[`${stem}Foreground`], "white"));
    assert.equal(light[`${stem}Foreground`], dark[`${stem}Foreground`]);
    for (const state of ["", "Hover", "Pressed"]) {
      assert.equal(light[stem + state], dark[stem + state]);
      assert.ok(foundations.contrastRatio(light[`${stem}Foreground`], light[stem + state]) >= 4.5, `${purpose} ${family} ${state}`);
    }
  }
});

test("static bindings and new aliases export without cycles after renaming", () => {
  const system = adoptInterfereNeutrals(createDesignSystem(source));
  const role = system.colors.find((entry) => entry.id === "primary");
  role.dark = "red-600";
  const light = resolveColors(system, source.palettes, false);
  assert.equal(resolveColors(system, source.palettes, true).primary, light.primary);
  system.definitions.find((entry) => entry.id === "white-static").name = "fixed-paper";
  system.colors.find((entry) => entry.id === "primaryHover").name = "hover-brand";
  for (const dark of [false, true]) {
    const vars = systemVariables(system, source.palettes, dark);
    assert.equal(vars["--text-on-brand"], "var(--fixed-paper)");
    assert.equal(vars["--primary-hover"], "var(--hover-brand)");
    for (const [key, value] of Object.entries(vars)) {
      const target = /^var\((--[^)]+)\)$/.exec(value)?.[1];
      if (target) { assert.notEqual(key, target); assert.ok(target in vars, target); }
    }
  }
});

test("concrete foundations preserve raw colors and use mode-independent grey names", () => {
  const original = adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source)));
  const next = adoptConcreteFoundations(original);
  for (const definition of original.definitions.filter((entry) => entry.kind === "color")) {
    assert.equal(next.definitions.find((entry) => entry.id === definition.id).value, definition.value);
  }
  for (const definition of next.definitions.filter(greyNaming.isActiveGrey)) assert.match(definition.name, /^grey-\d+$/);
  assert.equal(new Set(next.definitions.map((entry) => entry.name)).size, next.definitions.length);
  next.definitions.find((entry) => entry.id === "font-title").value = "My custom font";
  assert.equal(adoptConcreteFoundations(next).definitions.find((entry) => entry.id === "font-title").value, "My custom font");
});

test("solid surfaces follow the physical grey ramp and adaptive ink stays readable", () => {
  const system = adoptConcreteFoundations(adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source))));
  assert.deepEqual(system.definitions.filter(greyNaming.isActiveGrey).map(d => d.name), brand.colorSteps.map(step => "grey-" + step));
  for (const dark of [false, true]) {
    const colors = resolveColors(system, source.palettes, dark);
    for (const key of ["background", "card", "popover", "bg-shell"]) {
      for (const ink of ["foreground", "mutedForeground"]) {
        assert.ok(foundations.contrastRatio(colors[ink], colors[key]) >= 4.5, key + ink);
      }
    }
    assert.equal(colors.background, brand.starterPalettes.neutral[dark ? 1000 : 0]);
    assert.equal(systemVariables(system, source.palettes, dark)["--tabs-pressed"], "var(--bg-neutral-interactive-pressed)");
  }
  const stop = colorDefinition(system, "grey", 1000);
  stop.name = "ink-panel";
  stop.value = "#222131";
  assert.equal(resolveColors(system, source.palettes, true).card, stop.value);
  assert.match(systemCss(system, source.palettes), /--bg-neutral-normal:\s*var\(--ink-panel\)/);
  assert.match(systemCss(system, source.palettes), /--bg-surface:\s*var\(--bg-neutral-normal\)/);
});

test("a saved Lab direction shares three neutral fills across component consumers", () => {
  const saved = adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source)));
  saved.colorNamesVersion = 2;
  saved.colors.find(role => role.id === "surfaceInverse").name = "bg-inverse";
  saved.pattern = { ...patterns.defaultPattern, background: "popover" };
  const system = adoptConcreteFoundations(saved);
  const names = system.colors.map(role => role.name);
  for (const level of ["subtle", "normal", "strong"]) assert.ok(names.includes("bg-neutral-" + level));
  assert.ok(!names.some(name => /surface|overlay|group|tint|inverse/.test(name)));
  assert.equal(system.pattern.background, "background");
  for (const dark of [true, false]) {
    const colors = resolveColors(system, source.palettes, dark);
    assert.equal(colors.card, colors.background);
    assert.equal(colors.popover, colors.background);
    assert.equal(colors["bg-shell"], colors.muted);
    assert.ok(foundations.contrastRatio(colors.textInverse, colors.surfaceInverse) > 4.5);
  }
});

test("v3 drafts with retired neutral labels consolidate without losing a custom binding", () => {
  const saved = adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source)));
  saved.colorNamesVersion = 3;
  saved.greyNamingVersion = 2;
  for (const role of saved.colors) Object.assign(role, neutral.neutralBindings[role.id]);
  saved.colors.find(role => role.id === "popover").dark = "neutral-700";
  const next = adoptConcreteFoundations(saved);
  const restored = adoptConcreteFoundations(JSON.parse(JSON.stringify(next)));
  assert.equal(saved.colors.find(role => role.id === "popover").name, "bg-overlay");
  assert.ok(restored.colors.every(role => !/^(bg-surface|bg-neutral-group|bg-overlay|text-on-surface|text-on-overlay)/.test(role.name)));
  assert.equal(restored.colors.find(role => role.id === "popover").dark, "neutral-700");
  for (const dark of [false, true]) {
    const colors = resolveColors(restored, source.palettes, dark);
    assert.equal(colors["bg-shell"], colors.muted);
    assert.equal(colors["bg-sunken"], colors.muted);
    assert.equal(colors.card, colors.background);
  }
});

test("saved color names migrate once, retaining custom names, bindings and CSS references", () => {
  const saved = adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source)));
  for (const role of saved.colors) role.name = nomenclature.previousColorNames[role.id] ?? role.name;
  saved.colors.find(role => role.id === "card").name = "reading-panel";
  saved.colors.find(role => role.id === "popover").dark = "neutral-700";
  const next = adoptConcreteFoundations(saved);
  const menu = next.colors.find(role => role.id === "popover");
  assert.equal(menu.name, "custom-menu");
  assert.equal(menu.dark, "neutral-700");
  assert.equal(next.colors.find(role => role.id === "card").name, "reading-panel");
  assert.ok(next.colors.every(role => !Object.values(nomenclature.previousColorNames).includes(role.name)));
  assert.match(systemCss(next, source.palettes), /--custom-menu: var\(--grey-700\)/);
  menu.name = "menu-paper";
  assert.equal(systemVariables(next, source.palettes, true)["--bg-raised"], "var(--menu-paper)");
  assert.equal(adoptConcreteFoundations(next).colors.find(role => role.id === "popover").name, "menu-paper");
});

test("neutral migration respects custom sources and independent mode overrides", () => {
  const saved = adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source)));
  saved.greyNamingVersion = 1;
  colorDefinition(saved, "grey", 1000).name = "legacy-grey-1000";
  saved.definitions.find(d => d.id === "black-static").name = "grey-1000";
  saved.definitions.find(d => d.id === "neutral-page-dark").value = "#211133";
  saved.colors.find(c => c.id === "card").light = "brand-100";
  const next = adoptConcreteFoundations(saved);
  assert.equal(colorDefinition(next, "grey", 1000).name, "grey-1000");
  assert.equal(resolveColors(next, source.palettes, true).background, "#211133");
  assert.equal(next.colors.find(c => c.id === "card").light, "brand-100");
  assert.equal(next.colors.find(c => c.id === "card").dark, "neutral-950");
  assert.deepEqual(adoptConcreteFoundations(JSON.parse(JSON.stringify(next))), JSON.parse(JSON.stringify(next)));
});

test("saved Lab directions migrate selection and export the matching label", () => {
  const system = adoptConcreteFoundations(adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source))));
  const id = "bg-neutral-selected";
  system.colors.push({id, name:id, purpose:"neutral", light:"neutral-0", dark:"neutral-800"});
  system.tabsRecipe.selected = id;
  system.tabsRecipe.selectedLabel = "foreground";
  const restored = adoptConcreteFoundations(system);
  assert.ok(!restored.colors.some(role => role.id === id));
  for (const dark of [false, true]) {
    const vars = systemVariables(restored, source.palettes, dark);
    assert.equal(vars["--tabs-selected"], "var(--bg-neutral-strong)");
    assert.equal(vars["--tabs-selected-label"], "var(--text-on-neutral-strong)");
  }
});

test("tab recipes follow semantic renames and persist through JSON", () => {
  const system = adoptConcreteFoundations(adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source))));
  system.colors.find((entry) => entry.id === "surfaceInverse").name = "bg-choice";
  const restored = JSON.parse(JSON.stringify(system));
  for (const dark of [false, true]) {
    const vars = systemVariables(restored, source.palettes, dark);
    assert.equal(vars["--tabs-selected"], "var(--bg-choice)");
    assert.equal(vars["--tabs-idle"], "transparent");
    assert.ok(vars["--bg-choice"]);
  }
  restored.tabsRecipe.selected = "primary";
  assert.equal(systemVariables(restored, source.palettes, false)["--tabs-selected"], "var(--bg-brand-strong)");
});

test("alpha contrast is measured after compositing and edits preserve opacity", () => {
  const Color = require("colorjs.io").default;
  const ratio = foundations.contrastRatio("rgb(0 0 0 / .5)", "white");
  assert.ok(ratio > 3.9 && ratio < 4.1);
  const control = foundations.compositeColor("color(display-p3 1 1 1 / .071)", "color(display-p3 .067 .067 .067)");
  assert.ok(Math.abs(new Color(control).coords[0] - .133243) < .0001);
  assert.equal(new Color(foundations.colorValueWithAlpha(.5, .1, 260, .071)).alpha, .071);
});

test("Graphite exports resolve their variable references in each mode after saving", () => {
  const original = studio.workbenchDirection;
  const [saved] = studio.revisions(JSON.stringify([{
    schema: 1, id: "graphite", parent: null, created: "today", rationale: "", direction: original,
  }]));
  assert.equal(studio.cssExport(saved.direction), studio.cssExport(original));
  const { pair } = studio.resolveDirection(saved.direction);
  for (const mode of ["light", "dark"]) {
    const vars = studio.variables(saved.direction, pair, mode);
    for (const [name, value] of Object.entries(vars)) {
      for (const [, ref] of value.matchAll(/var\((--[\w-]+)\)/g))
        assert.ok(Object.hasOwn(vars, ref), `${mode} ${name} needs ${ref}`);
    }
  }
});

test("control fit checks use the exact line height exported for automatic labels", () => {
  const base = studio.workbenchDirection;
  const md = wb.buttonDefaults.md;
  const auto = { ...md, text: { ...md.text, line: "auto" } };
  const draft = { ...base, styles: { sm: { leading: 2 } },
    changes: { ...base.changes, typography: { sizes: { sm: 14, md: 16, lg: 18 } }, button: { sizes: { md: auto } } } };
  const result = studio.resolveDirection(draft);
  const vars = studio.variables(draft, result.pair, "light");
  assert.equal(vars["--text-sm-leading"], "2");
  assert.ok(result.blocked);
  assert.ok(result.issues.some(issue => issue.startsWith("Button md")));
  const fixed = md;
  const changes = { button: { sizes: { md: fixed } } };
  assert.ok(!wb.controlSizeIssues(changes, draft.styles).some(issue => issue.startsWith("Button md")));
});

test("independent medium edits survive every linked corner size and storage", () => {
  const base = studio.workbenchDirection;
  const select = { ...wb.buttonDefaults.md, triggerGap: 8, gap: 4, padding: 16 };
  const changes = { ...base.changes, select: { sizes: { md: select } } };
  for (let radius = 0; radius <= 20; radius++) {
    const grouped = studio.sizeGroup(changes, "md", { radius });
    const stored = wb.readChanges(JSON.stringify(grouped));
    assert.deepEqual(stored.select.sizes.md, { ...select, radius });
    for (const recipe of [wb.tabRecipe, wb.selectRecipe, wb.inputRecipe]) {
      assert.equal(recipe(stored, "md").radius, radius);
      for (const size of ["sm", "lg"])
        assert.deepEqual(recipe(stored, size), recipe(changes, size));
    }
    assert.equal(stored.button.sizes.md.radius, radius);
  }
});

test("Workbench shortcut text defaults to text-neutral-subtle and an explicit role wins with or without fill", () => {
  const { kbd } = studio.workbenchDirection.changes;
  assert.deepEqual(kbd, { fill: "bg-neutral-subtle", borderColor: "border-neutral-subtle", textColor: "text-neutral-subtle" });
  for (const surface of [kbd, {}]) {
    const edits = { kbd: { ...surface, textColor: "text-brand-normal" } };
    const pair = resolve(edits);
    for (const mode of wb.modes) {
      const colors = pair[mode];
      assert.equal(wb.noticeVariables(edits, colors)["--kbd-text-color"], "var(--text-brand-normal)");
      assert.equal(wb.sidebarChecks(colors, edits).find(c => c.name === "Search shortcut · Rest").role, "text-brand-normal");
    }
  }
});

test("Filled shortcut ink and sidebar checks follow the higher contrast text role", () => {
  for (const fill of wb.kbdColors.fill) {
    const edits = { kbd: { fill } };
    const pair = resolve(edits);
    for (const mode of wb.modes) {
      const colors = pair[mode];
      const expected = Math.max(...["--text-neutral-normal", "--text-inverted-strong"].map(key =>
        foundations.contrastRatio(colors[key], colors["--" + fill])));
      const check = wb.sidebarChecks(colors, edits).find(c => c.name === "Search shortcut · Rest");
      assert.equal(check.score, expected);
      assert.equal(wb.noticeVariables(edits, colors)["--kbd-text-color"], "var(--" + check.role + ")");
    }
  }
});

test("KBD colours accept every semantic role and reset to contextual defaults", () => {
  const defaults = wb.noticeVariables({}, resolve({}).light);
  assert.equal(defaults["--kbd-radius"], "0px");
  assert.equal(defaults["--kbd-fill"], "transparent");
  assert.equal(defaults["--kbd-border-color"], "initial");
  for (const [field, roles] of Object.entries(wb.kbdColors)) {
    for (const role of roles) {
      const changes = { kbd: { [field]: role } };
      const pair = resolve(changes);
      for (const mode of wb.modes) assert.ok(pair[mode]["--" + role], role);
      assert.deepEqual(wb.readChanges(JSON.stringify(changes)), changes);
    }
    for (const invalid of [null, "unknown", "#abcdef", "grey-10", "Auto", "Transparent"]) {
      assert.deepEqual(wb.readChanges(JSON.stringify({ kbd: { [field]: invalid } })), {});
    }
  }
});

test("Typography and KBD keep cross-family token names through revisions, ramp changes and exports", () => {
  const draft = structuredClone(studio.workbenchDirection);
  draft.styles = { md: { color: "icon-positive-normal" }, lg: { color: "overlay-disabled" } };
  draft.changes.kbd = { fill: "text-accent-normal", borderColor: "icon-positive-normal", textColor: "border-neutral-normal" };
  const revision = { schema: 1, id: "picker", created: "", rationale: "", direction: draft };
  const saved = studio.revisions(JSON.stringify([revision]))[0].direction;
  assert.deepEqual(saved.styles, draft.styles);
  assert.deepEqual(saved.changes.kbd, draft.changes.kbd);
  const before = studio.resolveDirection(saved).pair.light;
  saved.colors.ramps.positive = "red";
  const { pair } = studio.resolveDirection(saved);
  assert.notEqual(pair.light["--icon-positive-normal"], before["--icon-positive-normal"]);
  for (const mode of wb.modes) {
    const vars = studio.variables(saved, pair, mode);
    assert.ok(vars["--overlay-disabled"]);
    assert.equal(vars["--text-md-color"], vars["--kbd-border-color"]);
    assert.equal(vars["--text-md-color"], "var(--icon-positive-normal)");
    assert.equal(vars["--kbd-fill"], "var(--text-accent-normal)");
    assert.equal(vars["--kbd-text-color"], "var(--border-neutral-normal)");
  }
  assert.match(studio.cssExport(saved), /--text-lg-color: var\(--overlay-disabled\)/);
  assert.deepEqual(copyPayload(saved, "KBD", true).changes.kbd, draft.changes.kbd);
  assert.deepEqual(copyPayload(saved, "Typography", true).changes.styles, draft.styles);
});

test("Color Picker saves only recipe edits and exports the same settings for both modes", () => {
  const base = studio.workbenchDirection;
  const scope = "Color Picker";
  assert.deepEqual(copyPayload(base, scope, false).decisions, { colorPicker: wb.colorPickerDefaults });
  const colorPicker = { height: 36, width: 360, ink: "icon-positive-normal", shadow: 20,
    text: { ...wb.colorPickerDefaults.text, weight: "medium" } };
  const draft = { ...base, changes: { ...base.changes, colorPicker, kbd: { height: 18 } } };
  const version = { schema: 1, id: "picker", created: "", rationale: "", direction: draft };
  const saved = studio.revisions(JSON.stringify([version]))[0].direction;
  assert.deepEqual(saved.changes.colorPicker, colorPicker);
  assert.deepEqual(copyPayload(saved, scope, true).changes, { colorPicker: { ...colorPicker, text: { weight: "medium" } } });
  const { pair } = studio.resolveDirection(saved);
  for (const mode of wb.modes) {
    const vars = studio.variables(saved, pair, mode);
    assert.equal(vars["--picker-ink"], "var(--icon-positive-normal)");
    assert.equal(vars["--picker-height"], "36px");
    assert.equal(vars["--picker-shadow"], "20%");
    assert.equal(vars["--picker-font"], wb.textFont(colorPicker.text));
    assert.ok(pair[mode]["--icon-positive-normal"]);
  }
  assert.ok(wb.usages("icon-positive-normal", saved.changes).includes("Color Picker / ink"));
  assert.match(studio.cssExport(saved), /--picker-width: 360px/);
  const read = colorPicker => wb.readChanges(JSON.stringify({ colorPicker, kbd: { height: 18 } }));
  for (const [key, [min, max, step]] of Object.entries(wb.colorPickerRanges)) {
    for (let value = min; value <= max; value += step)
      assert.equal(read({ [key]: value }).colorPicker[key], value);
    for (const value of [min - 1, max + 1, null]) assert.equal(read({ [key]: value }).colorPicker, undefined);
  }
  for (const invalid of [{ ink: "missing" }, { query: "red" }, { text: {} }, { pinned: true }])
    assert.deepEqual(read(invalid), { kbd: { height: 18 } });
});

test("Toast and KBD edits survive versions, export in both modes and validate independently", () => {
  const changes = {
    toast: { radius: 0, error: 4500, icon: 22, shadow: 0 },
    kbd: { fill: "bg-neutral", borderColor: "border-neutral-normal", textColor: "text-neutral-strong", border: 0, height: 24, text: { size: "sm", weight: "medium", line: "auto" } },
  };
  const draft = { ...direction, changes };
  const version = { schema: 1, id: "study", created: "", rationale: "", direction: draft };
  assert.deepEqual(studio.revisions(JSON.stringify([version]))[0].direction.changes, changes);
  const css = studio.cssExport(draft);
  for (const line of ["--toast-radius: 0px;", "--toast-error: 4500ms;", "--toast-shadow: 0%;",
    "--kbd-text-color: var(--text-neutral-strong);", "--kbd-fill: var(--bg-neutral);", "--kbd-border-color: var(--border-neutral-normal);",
    "--kbd-height: 24px;", "--kbd-border: 0px;", "--kbd-text: var(--weight-medium)"]) {
    assert.equal(css.split(line).length, 3, line);
  }
  for (const [name, ranges] of [["toast", wb.toastRanges], ["kbd", wb.kbdRanges]]) {
    const other = name === "kbd" ? "toast" : "kbd";
    for (const [field, [min, max, step]] of Object.entries(ranges)) {
      for (let value = min - 1; value <= max + 1; value++) {
        const edits = { [field]: value };
        const read = wb.readChanges(JSON.stringify({ ...changes, [name]: edits }));
        assert.deepEqual(read[other], changes[other]);
        assert.deepEqual(read[name], value >= min && value <= max && (value - min) % step === 0 ? edits : undefined);
      }
    }
    for (const invalid of [null, [], { text: {} }, { unknown: 1 }]) {
      assert.deepEqual(wb.readChanges(JSON.stringify({ [name]: invalid })), {});
    }
  }
});

test("Studio navigation lists each editor once and round-trips every destination", () => {
  const nav = loadSource("../src/app/workbench/system-navigation.ts", { "@/lib/workbench-foundations": wb });
  assert.deepEqual(nav.searchPages("  FORM   input "), ["Input"]);
  assert.deepEqual(nav.searchPages("swatch"), ["Color Picker"]);
  assert.deepEqual(nav.searchPages("feedback"), ["Toast"]);
  assert.deepEqual(nav.searchPages("keyBOARD"), ["KBD"]);
  assert.deepEqual(nav.searchPages("unmatched"), []);
  const components = Object.values(nav.componentGroups).flat();
  assert.deepEqual(components.toSorted(), wb.componentTabs.toSorted());
  const names = [...nav.foundations, ...components];
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual(nav.searchPages(""), names);
  for (const name of names) {
    assert.deepEqual(nav.searchPages(name), [name]);
    const params = new URLSearchParams("section=components&component=tabs&tabStyle=line&other=keep");
    nav.setDestination(params, name);
    assert.equal(nav.destination(params), name);
    assert.equal(params.get("other"), "keep");
    assert.equal(params.has("tabStyle"), name === "Tabs");
    assert.equal(params.has("component"), components.includes(name) && name !== "Button");
  }
  for (const section of ["semantics", "themes"])
    assert.equal(nav.destination(new URLSearchParams({ section })), "Colors");
  assert.equal(nav.destination(new URLSearchParams("section=components&component=unknown")), "Button");
  assert.equal(nav.destination(new URLSearchParams("section=unknown")), "Typography");
});

const { copyPayload } = loadSource("../src/lib/studio-decisions.ts", {
  "./design-studio": studio, "./workbench-foundations": wb,
});

test("Copy decisions isolates each component and leaves unchanged settings out", () => {
  const base = studio.workbenchDirection;
  const scopes = [...wb.componentTabs, "Typography", "Colors", "Space", "Corners", "Global", "All"];
  const restored = JSON.parse(JSON.stringify(base));
  for (const scope of scopes) assert.equal(copyPayload(restored, scope, true), undefined, scope);
  const draft = {
    ...base, name: "Private label", space: { ...base.space, gap: 12 },
    changes: { ...base.changes,
      toast: { radius: 8, text: { ...wb.toastDefaults.text, weight: "regular" } },
      kbd: { ...base.changes.kbd, padding: 0 }, menu: { ...base.changes.menu, icons: false },
      lineTabs: { ...base.changes.lineTabs, icons: { Toast: null } },
    },
  };
  const toast = { radius: 8, text: { weight: "regular" } };
  const expected = {
    Toast: { toast }, KBD: { kbd: { padding: 0 } }, Menu: { menu: { icons: false } },
    Tabs: { lineTabs: { icons: { Toast: null } } }, Space: { space: { gap: 12 } },
  };
  for (const scope of scopes.slice(0, -2)) {
    assert.deepEqual(copyPayload(draft, scope, true)?.changes, expected[scope], scope);
  }
  assert.deepEqual(copyPayload(draft, "Global", true).changes, expected.Space);
  assert.deepEqual(copyPayload(draft, "All", true).changes, {
    ...expected.Space, changes: { ...expected.Toast, ...expected.KBD, ...expected.Menu, ...expected.Tabs },
  });
  assert.deepEqual(copyPayload(base, "Toast", false).decisions, { toast: wb.toastDefaults });
  assert.equal(copyPayload({ ...base, changes: { ...base.changes, toast: { radius: 0 } } }, "Toast", true), undefined);
});

test("Copy decisions handles shared controls, multiple sidebar recipes and deleted overrides", () => {
  const base = studio.workbenchDirection;
  const changes = { ...base.changes,
    heights: { md: 30 },
    button: { sizes: { ...base.changes.button.sizes, sm: { ...wb.buttonDefaults.sm, padding: 12 } } },
    sidebarOptions: { ...base.changes.sidebarOptions, dividers: ["home", "stream"] },
    sidebarLayout: { ...base.changes.sidebarLayout, width: 240 },
  };
  const draft = { ...base, changes, corners: { ...base.corners, composer: 4 },
    space: { ...base.space, inset: 16, gutter: 48 } };
  assert.deepEqual(copyPayload(draft, "Button", true).changes,
    { button: { sizes: { sm: { padding: 12 } } }, heights: { md: 30 } });
  assert.deepEqual(copyPayload(draft, "Composer", true).changes,
    { space: { inset: 16 }, corners: { composer: 4 } });
  assert.deepEqual(copyPayload(draft, "Sidebar", true).changes,
    { sidebarOptions: { dividers: ["home", "stream"] }, sidebarLayout: { width: 240 } });
  assert.deepEqual(copyPayload(draft, "Global", true).changes,
    { heights: { md: 30 }, corners: { composer: 4 }, space: { inset: 16, gutter: 48 } });
  assert.deepEqual(copyPayload({ ...base, changes: studio.sizeGroup(base.changes, "md", { radius: 5 }) },
    "Corners", true).changes, { mediumControlRadius: 5 });
  assert.deepEqual(copyPayload({ ...base, corners: { ...base.corners, composer: undefined } },
    "Composer", true).changes, { corners: { composer: { removed: true } } });
});

test("Search, Tooltip and Menu share the Kbd primitive", () => {
  for (const [file, value] of [["sidebar", "searchShortcut"], ["controls", "shortcut"], ["menu", "shortcut"]]) {
    const source = readFileSync(new URL(`../src/app/workbench/${file}.tsx`, import.meta.url), "utf8");
    const tree = ts.createSourceFile(file + ".tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const hints = [];
    function visit(node) {
      if (ts.isJsxElement(node) && node.openingElement.tagName.getText() === "Kbd")
        hints.push(...node.children.filter(ts.isJsxExpression).map(child => child.expression?.getText()));
      ts.forEachChild(node, visit);
    }
    visit(tree);
    assert.ok(hints.includes(value), file);
  }
});

test("Accordion and section navigation save, export and copy only their own settings", () => {
  const base = studio.workbenchDirection;
  const accordion = {
    section: { horizontal: 10, vertical: 0, text: { size: "md", weight: "strong", line: "tight" } },
    category: { left: 3, text: { size: "sm", weight: "regular", line: "auto" } },
  };
  const sectionNavigation = { width: 260, inset: 0 };
  const navigationItem = { vertical: 3, guide: false };
  const resizeHandle = { target: 20, step: 2, appearance: "Line", hover: "border-neutral-strong" };
  const draft = { ...base, changes: { ...base.changes, accordion, sectionNavigation, navigationItem, resizeHandle } };
  const version = { schema: 1, id: "navigation", created: "", rationale: "", direction: draft };
  assert.deepEqual(studio.revisions(JSON.stringify([version]))[0].direction.changes, draft.changes);
  const css = studio.cssExport(draft);
  for (const line of ["--accordion-section-horizontal: 10px;", "--accordion-category-left: 3px;", "--accordion-category-right: 0px;",
    "--accordion-section-vertical: 0px;", "--resize-appearance: Line;", "--resize-hover: var(--border-neutral-strong);", "--section-nav-width: 260px;", "--section-nav-inset: 0px;"])
    assert.equal(css.split(line).length, 3, line);
  assert.deepEqual(copyPayload(draft, "Accordion", true).changes, {
    accordion: { section: accordion.section, category: { left: 3, text: { weight: "regular" } } },
  });
  assert.deepEqual(copyPayload(draft, "Navigation item", true).changes, { navigationItem });
  assert.deepEqual(copyPayload(draft, "Resize handle", true).changes, { resizeHandle });
  assert.deepEqual(copyPayload(draft, "Section navigation", true).changes, { sectionNavigation });
  assert.equal(copyPayload(draft, "Sidebar", true), undefined);
  assert.equal(copyPayload(draft, "Accordion", false).decisions.accordion.category.vertical, 4);
});

test("Select copies only the edited field when the editor fills in its inherited trigger gap", () => {
  const base = studio.workbenchDirection;
  const md = base.changes.select.sizes.md;
  const size = { ...md, triggerGap: md.gap, padding: 18 };
  const draft = { ...base, changes: { ...base.changes, select: { sizes: { md: size } } } };
  assert.deepEqual(copyPayload(draft, "Select", true).changes, { select: { sizes: { md: { padding: 18 } } } });
  size.triggerGap = 0;
  assert.deepEqual(copyPayload(draft, "Select", true).changes,
    { select: { sizes: { md: { padding: 18, triggerGap: 0 } } } });
});

test("Navigation validates both levels independently of the workspace recipe", () => {
  const read = changes => wb.readChanges(JSON.stringify(changes));
  const other = { sidebarLayout: { width: 240 } };
  for (const [ranges, wrap] of [
    [wb.itemRanges, patch => ({ navigationItem: patch })],
    [wb.resizeRanges, patch => ({ resizeHandle: patch })],
    [wb.scrollRanges, patch => ({ scrollArea: patch })],
    [wb.sectionRanges, patch => ({ sectionNavigation: patch })],
    ...["section", "category"].map(level => [wb.accordionRanges[level], patch => ({ accordion: { [level]: patch } })]),
  ]) {
    for (const [key, [min, max, step]] of Object.entries(ranges)) {
      for (let n = min; n <= max; n += step) {
        const changes = wrap({ [key]: n });
        assert.deepEqual(read(changes), changes);
      }
      for (const n of [min - 1, max + 1, null, "12", 1.5])
        assert.deepEqual(read({ ...other, ...wrap({ [key]: n }) }), other);
    }
    for (const patch of [null, [], { text: {} }, { unknown: 1 }])
      assert.deepEqual(read({ ...other, ...wrap(patch) }), other);
  }
  assert.deepEqual(read({ accordion: { third: {} } }), {});
  assert.deepEqual(read({ sectionNavigation: { guide: "false" } }), {});
  const defaults = wb.navigationRecipes({});
  assert.deepEqual(wb.compactSteps, ["xs", "sm", "md", "lg"]);
  for (const step of wb.compactSteps) assert.ok(Object.hasOwn(wb.scale, step));
  assert.equal(defaults.scrollArea.topFade, 32);
  assert.equal(defaults.scrollArea.bottomFade, 32);
  assert.equal(defaults.accordion.section.text.weight, "medium");
  assert.equal(defaults.navigationItem.text.weight, "regular");
  assert.equal(defaults.accordion.section.text.size, "sm");
  assert.equal(defaults.accordion.category.text.size, "sm");
  assert.equal(defaults.accordion.category.text.weight, "medium");
  assert.equal(defaults.navigationItem.text.size, "sm");
  assert.equal(defaults.sectionNavigation.width, 300);
  assert.equal(defaults.resizeHandle.thickness, 1);
  for (const appearance of wb.resizeStyles) {
    const patch = { resizeHandle: { appearance } };
    assert.deepEqual(read(patch), patch);
  }
  for (const key of ["rest", "hover", "dragging"]) {
    for (const role of wb.resizeColors) {
      const patch = { resizeHandle: { [key]: role } };
      assert.deepEqual(read(patch), patch);
    }
    assert.deepEqual(read({ resizeHandle: { [key]: "#eee" } }), {});
  }
  assert.deepEqual(read({ resizeHandle: { appearance: "unknown" } }), {});
  assert.equal(defaults.accordion.section.vertical, 4);
  assert.equal(defaults.accordion.category.indent, 24);
  assert.equal(defaults.accordion.category.left, 0);
  assert.equal(defaults.resizeHandle.appearance, "Gradient");
  assert.equal(defaults.resizeHandle.rest, "border-neutral-subtle");
  assert.equal(defaults.resizeHandle.hover, "border-accent-normal");
  assert.equal(defaults.resizeHandle.dragging, "border-accent-strong");
  assert.deepEqual(read({ resizeHandle: defaults.resizeHandle }), { resizeHandle: defaults.resizeHandle });
  assert.equal(defaults.accordion.category.guide, true);
});

test("Old Accordion midpoints and compact scales survive Studio restore", () => {
  for (const sm of [11.5, 12, 13]) {
    const changes = { typography: { sizes: { sm } }, accordion: {
      section: { text: { size: "xs-sm", weight: "medium", line: "auto" } },
      category: { text: { size: "xs-sm", weight: "regular", line: "tight" }, indent: 9, horizontal: 6 },
    } };
    const saved = { schema: 1, id: "old", created: "", rationale: "", direction: { ...direction, changes } };
    const restored = studio.revisions(JSON.stringify([saved]))[0].direction;
    assert.deepEqual(restored.changes, wb.readChanges(JSON.stringify(changes)));
    assert.equal(wb.typography(restored.changes.typography).size("xs"), 10);
    assert.equal(restored.changes.accordion.category.indent, 9);
    assert.equal(restored.changes.accordion.category.left, 6);
    assert.equal(restored.changes.accordion.category.right, 6);
    assert.ok(!("horizontal" in restored.changes.accordion.category));
    for (const level of ["section", "category"]) assert.equal(restored.changes.accordion[level].text.size, "xs");
    assert.doesNotMatch(studio.cssExport(restored), /xs-sm/);
  }
});

test("Saved section rows migrate without overwriting independent navigation settings", () => {
  const changes = {
    sectionNavigation: { width: 255, indent: 4, horizontal: 0, vertical: 2, guide: false },
    navigationItem: { indent: 7 },
  };
  const expected = {
    sectionNavigation: { width: 255 }, navigationItem: { indent: 7, horizontal: 0, vertical: 2 },
    accordion: { category: { guide: false } },
  };
  const saved = { schema: 1, id: "rows", created: "", rationale: "", direction: { ...direction, changes } };
  const versions = studio.revisions(JSON.stringify([saved]));
  assert.deepEqual(versions[0].direction.changes, expected);
  assert.deepEqual(studio.revisions(JSON.stringify(versions)), versions);
  assert.deepEqual(wb.readChanges(JSON.stringify(changes)), expected);
});

test("Accordion choices survive exports and unknown settings cannot enter the recipe", () => {
  for (const level of wb.accordionLevels) {
    const wrap = patch => ({ accordion: { [level]: patch } });
    const patch = { glyph: "plus", placement: "Start", duration: 340, blur: 5,
      easing: "Linear", expanded: false, exclusive: true };
    const draft = { ...studio.workbenchDirection, changes: wrap(patch) };
    assert.deepEqual(wb.readChanges(JSON.stringify(draft.changes)), draft.changes);
    assert.deepEqual(copyPayload(draft, "Accordion", true).changes, draft.changes);
    const vars = wb.navigationVariables(draft.changes);
    assert.equal(vars["--accordion-" + level + "-duration"], "340ms");
    assert.equal(vars["--accordion-" + level + "-blur"], "5px");
    assert.equal(vars["--accordion-" + level + "-easing"], "linear");
    for (const bad of [{ glyph: "unknown-drawing" }, { placement: "Top" }, { expanded: 1 },
      { exclusive: "true" }, { easing: "unknown" }])
      assert.deepEqual(wb.readChanges(JSON.stringify(wrap(bad))), {});
  }
});

test("Compact type defaults preserve prior scale overrides that would collide", () => {
  for (const sizes of [{ xs: 13 }, { sm: 15 }, { md: 17 }]) {
    const prior = wb.readChanges(JSON.stringify({ typography: { sizes } }));
    assert.deepEqual(prior.typography.sizes, { xs: 12, sm: 14, md: 16, lg: 18, ...sizes });
  }
});

test("Scroll area and active input borders round-trip independently in both themes", () => {
  const base = studio.workbenchDirection;
  const scrollArea = { thickness: 6, inset: 0, opacity: 50, color: "icon-accent-normal",
    hover: "border-accent-strong", topFade: 0, bottomFade: 36, fadeStrength: 75 };
  assert.equal(wb.inputRecipe(base.changes).activeShadow.opacity, 20);
  assert.equal(wb.inputRole("active", base.changes), "border-brand-strong");
  assert.equal(wb.inputRole("icon", base.changes), "icon-neutral-subtle");
  const input = { roles: { active: "border-accent-normal" }, activeShadow: { spread: 4, blur: 6, opacity: 30 } };
  const draft = { ...base, changes: { ...base.changes, scrollArea, input: { ...base.changes.input, ...input, roles: { ...base.changes.input.roles, ...input.roles } } } };
  const saved = { schema: 1, id: "scroll", created: "", rationale: "", direction: draft };
  assert.deepEqual(studio.revisions(JSON.stringify([saved]))[0].direction.changes, draft.changes);
  assert.deepEqual(copyPayload(draft, "Scroll area", true).changes, { scrollArea });
  assert.deepEqual(copyPayload(draft, "Input", true).changes, { input });
  const css = studio.cssExport(draft);
  for (const line of ["--scroll-thickness: 6px;", "--scroll-inset: 0px;", "--scroll-top: 0px;",
    "--scroll-bottom: 36px;", "--scroll-fade: 75%;", "--scroll-opacity: 50%;",
    "--scroll-color: var(--icon-accent-normal);", "--input-active: var(--border-accent-normal);",
    "--input-active-shadow: 0 0 6px 4px color-mix(in srgb, var(--input-active) 30%, transparent);"])
    assert.equal(css.split(line).length, 3, line);
  for (const key of ["color", "hover"]) {
    assert.deepEqual(wb.readChanges(JSON.stringify({ scrollArea: { [key]: "#fff" } })), {});
    for (const role of wb.scrollColors) {
      const patch = { scrollArea: { [key]: role } };
      assert.deepEqual(wb.readChanges(JSON.stringify(patch)), patch);
    }
  }
});

test("Toast defaults match the approved baseline and every Studio option round-trips", () => {
  const base = studio.workbenchDirection;
  const values = { padding: 12, paddingWithIcon: 8, vertical: 4, end: 4, gap: 8, radius: 0, icon: 15, shadow: 8, duration: 180,
    errorIcon: "flag", errorIconColor: "icon-negative-subtle", errorBackground: "bg-neutral", errorBorder: "border-neutral-subtle",
    errorText: "text-neutral-normal", successIconColor: "icon-positive-subtle", successBackground: "bg-neutral",
    successBorder: "border-neutral-subtle", blur: 12, distance: 12, behavior: "Compact" };
  const { pair } = studio.resolveDirection(base);
  const vars = wb.noticeVariables({}, pair.light);
  assert.match(vars["--toast-text"], /var\(--weight-medium\)/);
  for (const [key, value] of Object.entries(values)) assert.equal(wb.toastDefaults[key], value);
  assert.equal(wb.toastDefaults.text.size, "xs");
  assert.equal(vars["--toast-padding"], "12px");
  assert.equal(vars["--toast-padding-with-icon"], "8px");
  const spacing = { toast: { padding: 6, paddingWithIcon: 14 } };
  assert.deepEqual(wb.readChanges(JSON.stringify(spacing)), spacing);
  assert.deepEqual(copyPayload({ ...base, changes: { ...base.changes, ...spacing } }, "Toast", true).changes, spacing);
  assert.equal(vars["--toast-progress-color"], "var(--bg-neutral-subtle)");
  assert.equal(vars["--toast-progress"], "100%");
  assert.deepEqual(wb.readChanges(JSON.stringify({ toast: { closePosition: "Top right", errorProgress: "Match icon",
    successProgress: "#123456", neutralProgress: "text-neutral-subtle", detailGap: 4 } })), { toast: { detailGap: 4 } });
  assert.equal(vars["--toast-detail-gap"], "2px");
  assert.equal(wb.noticeVariables({}, pair.dark)["--toast-error-text"], "var(--text-neutral-normal)");
  assert.equal(vars["--toast-error-text"], "var(--text-neutral-normal)");
  assert.ok(studio.variables(base, studio.resolveDirection(base).pair, "dark")["--icon-negative-subtle"]);
  for (const [field, choices] of Object.entries({ ...wb.toastChoices, ...wb.toastColors })) {
    for (const value of [...choices, ...(field in wb.toastColors ? ["#ba2f31"] : [])]) {
      const changes = { toast: { [field]: value } };
      assert.deepEqual(wb.readChanges(JSON.stringify(changes)), changes);
      const payload = copyPayload({ ...base, changes: { ...base.changes, ...changes } }, "Toast", true);
      assert.deepEqual(payload?.changes, wb.toastDefaults[field] === value ? undefined : changes);
    }
    for (const value of ["#bad", "var(--bad)", "unknown", null, 12]) {
      assert.deepEqual(wb.readChanges(JSON.stringify({ toast: { [field]: value } })), {});
    }
  }
  const toast = { errorBorder: "#112233", successIconColor: "icon-positive-normal", shadowY: -5, limit: 4, depthScale: 6, progress: 11 };
  const css = studio.cssExport({ ...base, changes: { ...base.changes, toast } });
  for (const declaration of ["--toast-error-border: #112233;", "--toast-success-icon-color: var(--icon-positive-normal);",
    "--toast-shadow-y: -5px;", "--toast-limit: 4;", "--toast-depth-scale: 6%;", "--toast-progress: 11%;", "--toast-progress-color: var(--bg-neutral-subtle);"]) assert.equal(css.split(declaration).length, 3);
});

test("Shared and Graphite component defaults bind every part to its own colour family", () => {
  for (const c of [{}, studio.workbenchDirection.changes]) {
    const check = (part, token, expected) => {
      assert.equal(token.split("-")[0], expected, part + " uses " + token);
    };
    for (const [parts, role, groups] of [
      [wb.buttonParts, p => wb.buttonRole(p, c.button), {bg:"fill", border:"border", text:"soft outline ghost"}],
      [wb.tabParts, wb.tabRole, {bg:"track selection", text:"label active"}],
      [wb.lineTabParts, wb.lineTabRole, {border:"indicator", text:"label active"}],
      [wb.selectParts, wb.selectRole, {bg:"fill menu selection", border:"border", text:"label item active"}],
      [wb.menuParts, wb.menuRole, {bg:"fill", border:"border divider", text:"item", icon:"icon"}],
      [wb.inputParts, wb.inputRole, {bg:"fill", border:"border active", text:"value placeholder", icon:"icon"}],
      [wb.sliderParts, wb.sliderRole, {bg:"fill handle", border:"rail"}],
      [wb.sidebar, wb.assignment, {bg:"background avatarFill", border:"divider shortcutBorder",
        text:"title label count active", icon:"avatarInk", ring:"focus", overlay:"hover"}],
      [wb.composer, wb.composerRole, {bg:"background action", border:"border", text:"input placeholder",
        icon:"controls active icon", ring:"focus", overlay:"hover"}],
    ]) {
      if (parts === wb.sidebar || parts === wb.composer) {
        const selection = role("selection", c);
        assert.ok(selection === "overlay-selected" || selection.startsWith("bg-"));
        groups[selection.split("-")[0]] += " selection";
      }
      assert.deepEqual(Object.values(groups).join(" ").split(" ").sort(), Object.keys(parts).sort());
      for (const [family, names] of Object.entries(groups))
        for (const part of names.split(" ")) check(part, role(part, c), family);
    }
    for (const key of Object.keys(wb.toastColors)) {
      const family = key === "shadowColor" ? "static" : key.endsWith("Text") ? "text" :
        key.endsWith("IconColor") ? "icon" : key.endsWith("Border") ? "border" : "bg";
      check(key, c.toast?.[key] ?? wb.toastDefaults[key], family);
    }
    for (const key of ["rest", "hover", "dragging"]) check(key, wb.resizeDefaults[key], "border");
    for (const key of ["color", "hover"]) check(key, wb.scrollDefaults[key], "icon");
    for (const [key, family] of Object.entries({fill:"bg", ink:"text", heading:"text", border:"border", highlight:"overlay"}))
      check(key, wb.colorPickerDefaults[key], family);
    const tooltip = wb.tooltipRecipe(c);
    check("Tooltip", tooltip.ink, "text");
    check("Tooltip", tooltip.fill, "bg");
    if (c.kbd) {
      check("Kbd", c.kbd.textColor, "text");
      check("Kbd", c.kbd.borderColor, "border");
      check("Kbd", c.kbd.fill, "bg");
    }
  }
});

test("Text remapping cannot recolour icons, focus rings or active lines", () => {
  const d = structuredClone(studio.workbenchDirection);
  const before = studio.resolveDirection(d).pair;
  for (const sentiment of colors.sentiments)
    for (const emphasis of colors.emphases)
      d.colors.shades[`text-${sentiment}-${emphasis}`] = "10";
  const after = studio.resolveDirection(d).pair;
  assert.notEqual(before.light["--text-neutral-normal"], after.light["--text-neutral-normal"]);
  for (const mode of wb.modes) {
    for (const [name, value] of Object.entries(before[mode]))
      if (/^--(icon-|border-|bg-|ring)/.test(name)) assert.equal(after[mode][name], value, name);
  }
  d.colors.shades["icon-neutral-normal"] = "60";
  const changed = studio.resolveDirection(d).pair;
  assert.notEqual(changed.light["--icon-neutral-normal"], before.light["--icon-neutral-normal"]);
  assert.equal(changed.dark["--icon-neutral-normal"], before.dark["--icon-neutral-normal"]);
  assert.ok(studio.cssExport(d).includes("--icon-neutral-normal: " + changed.light["--icon-neutral-normal"] + ";"));
});

test("Direct Workbench colour references resolve in Graphite, including avatar alerts", () => {
  const root = new URL("../src/app/workbench/", import.meta.url);
  const { light } = studio.resolveDirection(studio.workbenchDirection).pair;
  const references = /var\((--(?:bg|border|text|icon|overlay|ring|static)-[a-z0-9-]+)[,)]/g;
  for (const file of readdirSync(root).filter(name => /\.(css|tsx)$/.test(name))) {
    const source = readFileSync(new URL(file, root), "utf8");
    for (const [, key] of source.matchAll(references)) {
      if (key === "--icon-gap" || /^--text-(?:xs|sm|md|lg|[2-4]?xl)(?:-|$)/.test(key)) continue;
      assert.ok(light[key], file + " references missing " + key);
    }
  }
});

const { productTheme } = loadSource("../src/lib/product-theme.ts", { "./design-studio": studio });

test("Both products inherit reviewed foundations and keep independent colour schemes", () => {
  const draft = structuredClone(studio.workbenchDirection);
  const original = productTheme("site").style;
  draft.changes.typography = { sizes: { lg: 17 } };
  draft.changes.family = "System";
  draft.space.gap = 0;
  draft.space.inset = 6;
  draft.corners.surface = 0;
  draft.colors.bases.grey.l = 0.55;
  const workbench = productTheme("workbench", draft).style;
  const site = productTheme("site", draft).style;
  assert.equal(workbench.colorScheme, "light");
  assert.equal(site.colorScheme, "dark");
  assert.notEqual(workbench["--canvas"], site["--canvas"]);
  assert.notEqual(site["--foreground"], original["--foreground"]);
  assert.equal(site["--foreground"], workbench["--grey-40"]);
  for (const style of [site, workbench]) {
    assert.equal(style["--text-lg"], "17px");
    assert.equal(style["--face"], wb.families.System);
    assert.equal(style["--space-gap"], "var(--space-0)");
    assert.equal(style["--space-0"], "0px");
    assert.equal(style["--space-2"], "8px");
    assert.equal(style["--space-inset"], "6px");
    assert.equal(style["--corner-surface"], "0px");
    assert.ok(style["--ring-focus"]);
  }
  assert.equal(site["--motion-feedback"], workbench["--motion-feedback"]);
  assert.deepEqual(productTheme("site").style, original);
  assert.equal(site["--sidebar-width"], undefined);
});

test("The public page and workspace consume the shared product theme", () => {
  const read = path => readFileSync(new URL("../src/app/" + path, import.meta.url), "utf8");
  assert.match(read("page.tsx"), /style=\{productTheme\("site"\).style\}/);
  assert.match(read("workbench/appearance.ts"), /productTheme\("workbench", direction\)/);
  const css = read("page.module.css");
  assert.doesNotMatch(css, /#[\da-f]{3,8}\b|font(?:-size)?:[^;{}]*\dpx/i);
  const style = productTheme("site").style;
  for (const [, name] of css.matchAll(/var\((--[\w-]+)\)/g)) assert.ok(style[name], name);
  const workspace = read("workbench/workspace.module.css");
  for (const selector of ["reader", "reader article"]) {
    const block = workspace.split("." + selector + " {")[1].split("}")[0];
    assert.match(block, /border-radius: 0;/);
  }
  for (const selector of ["bubble", "popup"]) {
    const block = workspace.split("." + selector + " {")[1].split("}")[0];
    assert.match(block, /border-radius: var\(--corner-surface\)/);
  }
});

test("Select defaults and Studio preserve the smaller icon sizes", () => {
  for (const [size, icon] of Object.entries({ sm: 10, md: 12, lg: 14 })) {
    assert.equal(wb.selectRecipe(studio.workbenchDirection.changes, size).icon, icon);
    const sizes = { [size]: { ...wb.selectDefaults[size], icon: 10 } };
    assert.equal(wb.readChanges(JSON.stringify({ select: { sizes } })).select.sizes[size].icon, 10);
  }
});

test("Every Studio component has guidance, a real alternative and current variant names", () => {
  const guides = require("../packages/design/usage.json");
  assert.deepEqual(Object.keys(guides).sort(), [...wb.componentTabs].sort());
  for (const [name, entry] of Object.entries(guides)) {
    assert.ok(["Draft", "Documented"].includes(entry.status));
    assert.ok(Object.hasOwn(guides, entry.instead) && name !== entry.instead);
    for (const value of [entry.use, entry.when, entry.example, ...Object.values(entry.variants ?? {})])
      assert.ok(value.trim(), name);
  }
  for (const [name, options] of Object.entries({
    Button: wb.buttonVariants, Select: wb.selectVariants, Input: wb.inputVariants,
    Toast: ["Success", "Neutral", "Error"], Tabs: ["Segmented", "Line"], Tooltip: ["Neutral", "Inverted"],
  })) assert.deepEqual(Object.keys(guides[name].variants).sort(), [...options].sort());
});

test("Standalone keyboard dimensions follow the Studio recipe, including zero", () => {
  const css = readFileSync(new URL("../packages/design/kbd.css", import.meta.url), "utf8");
  for (const key of Object.keys(wb.kbdRanges)) {
    const value = wb.kbdDefaults[key];
    assert.ok(css.includes(`var(--kbd-${key}, ${value ? value + "px" : "0"})`), key);
  }
});
