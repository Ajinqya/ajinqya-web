import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
// Use the existing TypeScript compiler without adding a separate test runtime.
function loadSource(path, imports = {}) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  const exports = {};
  new Function("require", "exports", compiled)((name) => imports[name] ?? require(name), exports);
  return exports;
}
const brand = loadSource("../src/lib/brand.ts");
const foundations = loadSource("../src/lib/color-foundations.ts", { "@/lib/brand": brand });
const neutral = loadSource("../src/lib/interfere-neutrals.ts");
test("neutral tint follows each accent in both modes and can be removed", () => {
  const { initialStudy, accents, studyFills } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations });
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
test("study matches divider ratios across controls and reports text polarity", () => {
  const { initialStudy, accents, studyFills, studyRoles, studyLc } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations });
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
  const { initialStudy, studyFills, studyRoles } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations });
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
  assert.match(current.definitions.find((entry) => entry.id === "font-text").value, /font-aileron/);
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
  assert.ok(foundations.sameColor(colorDefinition(system, "purple", 600).value, "#5a47d7"));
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

test("tab recipes follow semantic renames and persist through JSON", () => {
  const system = adoptConcreteFoundations(adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source))));
  system.colors.find((entry) => entry.id === "bg-neutral-selected").name = "bg-choice";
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
