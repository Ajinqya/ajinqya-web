import { baseFont, colorSteps, semanticColors, starterPalettes, typographyDefaults, type BrandPalettes, type ColorStep } from "@/lib/brand";
import { physicalFamilies, physicalRamps, sentiments, defaultSentiments, sameColor, contrastRatio, type PhysicalFamily, type Sentiment } from "@/lib/color-foundations";
import { neutralBindings, interfereNeutralBindings, interfereNeutralDefinitions, staticColorDefinitions, type NeutralScale } from "@/lib/interfere-neutrals";
import { neutralConsumers, previousColorNames, semanticColorNames } from "@/lib/color-nomenclature";
import { patternCss, type BackgroundPattern } from "@/lib/background-patterns";
import { nameGreyDefinitions } from "@/lib/grey-naming";
import { defaultTabsRecipe, type TabsRecipe } from "@/lib/component-recipes";

export type DefinitionKind = "color" | "family" | "size" | "weight" | "lineHeight" | "letterSpacing" | "spacing" | "radius" | "layout";
export type Definition = { id: string; name: string; aliases?: string[]; kind: DefinitionKind; value: string | number; neutralScale?: NeutralScale; responsive?: { mobile: number; tablet: number }; family?: PhysicalFamily; step?: ColorStep; palette?: { family: keyof BrandPalettes; step: ColorStep } };
export type ColorRole = { id: string; name: string; aliases?: string[]; light: string; dark: string; mode?: "static" | "adaptive"; consumer?: string; purpose?: Sentiment };
export type TypeRecipe = { id: string; name: string; role: "title" | "text"; size: string; family: string; weight: string; lineHeight: string; letterSpacing: string; color: string };
export type SpaceRole = { id: string; name: string; definition: string; consumer?: string };
export type TypeScale = { desktop: { base: number; ratio: number }; tablet: { base: number; ratio: number }; mobile: { base: number; ratio: number } };
export type DesignSystem = { study?: import("./tokens/study").Study; version: 1 | 2; foundationVersion?: 1; appearanceVersion?: 1; typographyVersion?: 1; directionVersion?: 1; fontRevision?: 2; colorNamesVersion?: 2 | 3 | 4; greyNamingVersion?: 1 | 2; tabsRecipe?: TabsRecipe; pattern?: BackgroundPattern; typeScale?: TypeScale; sentiments?: Record<Sentiment, PhysicalFamily>; definitions: Definition[]; colors: ColorRole[]; typography: TypeRecipe[]; spacing: SpaceRole[] };
export type LegacySource = { palettes: BrandPalettes; colors: Record<string, string>; darkColors?: Partial<Record<string, string>>; typography: { sans: string; serif: string; baseSize: number; bodyWeight: number; headingWeight: number; labelWeight: number; lineHeight: number; tracking: number }; layout: { gutter: number; pageWidth: number; sectionGap: number; radius: number; density: number } };

export const typeSizes = ["xs", "sm", "md", "lg", "xl", "2xl"] as const;
export type TypeSize = typeof typeSizes[number];
export const cssName = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
export const validTokenName = (name: string) => /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name);

export function tokenNameAvailable(system: DesignSystem, id: string, previous: string, next: string) {
  if (!validTokenName(next)) return false;
  if (next === previous) return true;
  if ([...system.colors, ...system.definitions].some((role) => role.id !== id && role.aliases?.includes(next))) return false;
  const tokens = [...system.definitions, ...system.colors, ...system.spacing, ...system.typography];
  const generated = system.typography.flatMap((recipe) => [recipe.id, recipe.name].flatMap((name) => ["family", "size", "size-mobile", "size-tablet", "weight", "line-height", "letter-spacing", "color"].map((property) => `${name}-${property}`))).concat(system.definitions.flatMap((entry) => [`${entry.name}-mobile`, `${entry.name}-tablet`]), ["type-weight-light", "type-weight-regular", "type-weight-semibold", "type-weight-bold", "type-leading-tight", "type-leading-normal", "type-leading-relaxed"]);
  const reserved = system.colors.flatMap((role) => [role.id, ...(role.consumer ? [cssName(role.consumer)] : []), ...(colorNames[role.id] ? [colorNames[role.id]] : [])]).concat(system.spacing.flatMap((role) => role.consumer ? [role.consumer] : []), generated, ["bg-page", "bg-surface", "bg-raised", "bg-control", "font-sans", "font-serif", "font-weight-body", "font-weight-heading", "font-weight-label", "text-primary", "text-secondary", "text-accent", "text-on-action"]);
  const owner = system.colors.find((role) => role.id === id);
  const ownedAliases = [colorNames[id], canonicalColorNames[id], ...(owner && !owner.consumer ? [owner.id] : []), ...(system.definitions.some((entry) => entry.id === id) ? [id] : [])];
  return !tokens.some((token) => token.id !== id && token.name === next) && (!reserved.includes(next) || ownedAliases.includes(next));
}

const colorNames: Record<string, string> = {
  background: "bg-neutral-page", foreground: "text-neutral-strong", surfaceInverse: "bg-neutral-strong", textInverse: "text-neutral-inverse",
  card: "bg-neutral-surface", cardForeground: "text-neutral-surface", popover: "bg-neutral-popover", popoverForeground: "text-neutral-popover",
  primary: "bg-brand-strong", primaryForeground: "text-on-brand", secondary: "bg-neutral-soft", secondaryForeground: "text-on-neutral",
  muted: "bg-neutral-muted", mutedForeground: "text-neutral-subtle", accent: "bg-brand-accent", accentForeground: "text-on-accent",
  border: "border-neutral-default", input: "border-neutral-input", ring: "focus-brand", rule: "border-neutral-weak",
  destructive: "bg-negative-strong", destructiveForeground: "text-on-negative",
};
const canonicalColorNames: Record<string, string> = { background: "bg-page", card: "bg-surface", popover: "bg-raised", secondary: "bg-control" };

// References use stable IDs, so editing a public token name never rewires the graph.
export function createDesignSystem(source: LegacySource): DesignSystem {
  const definitions: Definition[] = Object.entries(source.palettes).flatMap(([family, ramp]) => colorSteps.map((step) => ({
    id: `${family}-${step}`, name: `${family}-${step}`, kind: "color" as const, value: ramp[step], palette: { family: family as keyof BrandPalettes, step },
  })));
  const reference = (value: string, id: string) => {
    const match = definitions.find((entry) => entry.kind === "color" && entry.value === value);
    if (match) return match.id;
    definitions.push({ id, name: id, kind: "color", value });
    return id;
  };
  const light = { ...semanticColors(source.palettes), ...source.colors };
  const dark = { ...semanticColors(source.palettes, true), ...source.darkColors };
  const colors = Object.keys(light).map((key) => ({ id: key, name: colorNames[key] ?? cssName(key), consumer: key,
    light: reference(light[key as keyof typeof light], `custom-${cssName(key)}-light`),
    dark: reference(dark[key as keyof typeof dark]!, `custom-${cssName(key)}-dark`),
  }));
  const add = (id: string, kind: DefinitionKind, value: string | number) => definitions.push({ id, name: id, kind, value });
  add("font-title", "family", source.typography.serif || baseFont);
  add("font-text", "family", source.typography.sans);
  add("weight-title", "weight", source.typography.headingWeight);
  add("weight-text", "weight", source.typography.bodyWeight);
  add("weight-label", "weight", source.typography.labelWeight);
  add("line-title", "lineHeight", 1.2);
  add("line-text", "lineHeight", source.typography.lineHeight);
  add("tracking-default", "letterSpacing", source.typography.tracking);
  const typography: TypeRecipe[] = [];
  typeSizes.forEach((size, index) => {
    add(`size-${size}`, "size", Number((source.typography.baseSize * 1.25 ** (index - 2)).toFixed(2)));
    for (const role of ["title", "text"] as const) typography.push({ id: `${role}-${size}`, name: `${role}-${size}`, role,
      family: `font-${role}`, size: `size-${size}`, weight: `weight-${role}`, lineHeight: `line-${role}`, letterSpacing: "tracking-default", color: "foreground" });
  });
  const spacing: SpaceRole[] = [];
  ([4, 8, 12, 16, 24, 32, 48, 64] as const).forEach((value, index) => {
    const label = ["2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl"][index];
    add(`space-${value}`, "spacing", value * source.layout.density);
    spacing.push({ id: `spacing-${label}`, name: `spacing-${label}`, definition: `space-${value}`, consumer: index === 0 ? "space-unit" : undefined });
  });
  for (const [id, value, consumer] of [["page-gutter", source.layout.gutter, "layout-gutter"], ["content-max", source.layout.pageWidth, "layout-max-width"], ["section-gap", source.layout.sectionGap, "section-gap"]] as const) {
    add(`layout-${id}`, "layout", value);
    spacing.push({ id: `layout-${id}`, name: `layout-${id}`, definition: `layout-${id}`, consumer });
  }
  add("radius-default", "radius", source.layout.radius);
  spacing.push({ id: "radius-default", name: "radius-default", definition: "radius-default", consumer: "radius" });
  return applyTypeScale(upgradeFoundations(upgradeColorSystem({ version: 1, definitions, colors, typography, spacing }, source.palettes, true)));
}

// Apply the new direction once, allowing subsequent editor changes to persist.
export function adoptDesignDirection(previous: DesignSystem): DesignSystem {
  if (previous.directionVersion === 1) return previous;
  return { ...previous, directionVersion: 1,
    definitions: previous.definitions.map((entry) => entry.id === "font-title" || entry.id === "font-text" ? { ...entry, value: baseFont } : entry),
    colors: previous.colors.map((role) => {
      const name = semanticColorNames[role.id] ?? role.name;
      if (name === role.name || [...previous.colors, ...previous.definitions, ...previous.spacing, ...previous.typography].some((entry) => entry.id !== role.id && entry.name === name)) return role;
      return { ...role, name, aliases: [...new Set([...(role.aliases ?? []), role.name])] };
    }),
  };
}

export function adoptConcreteFoundations(previous: DesignSystem): DesignSystem {
  const values: Record<string, string | number> = { "font-title": baseFont, "font-text": baseFont, "weight-title": 500, "weight-label": 500, "weight-text": 400 };
  const definitions = previous.fontRevision === 2 ? previous.definitions : previous.definitions.map((entry) => values[entry.id] === undefined ? entry : { ...entry, value: values[entry.id] });
  const colors = previous.colors.map((original) => {
    const role = { ...original };
    if (previous.colorNamesVersion === 4 || role.name !== previousColorNames[role.id]) return role;
    const name = semanticColorNames[role.id];
    if (!tokenNameAvailable(previous, role.id, role.name, name)) return role;
    return { ...role, name, aliases: [...new Set([...(role.aliases ?? []), role.name])] };
  });
  if (!colors.some((role) => role.id === "bg-neutral-selected")) {
    colors.push({ id: "bg-neutral-selected", name: "bg-neutral-selected", purpose: "neutral", ...interfereNeutralBindings["bg-neutral-selected"] });
  }
  const defaults = [...interfereNeutralDefinitions, ...staticColorDefinitions];
  const migrate = (role: ColorRole) => {
    const original = interfereNeutralBindings[role.id];
    if (!original || role.mode === "static" || previous.sentiments?.neutral !== "grey") return role;
    // Migrate each mode independently. Keep remaps and edits to the old source.
    const next = { ...role };
    for (const mode of ["light", "dark"] as const) {
      const id = original[mode];
      if (role[mode] === id && definitions.find((item) => item.id === id)?.value === defaults.find((item) => item.id === id)?.value) {
        next[mode] = neutralBindings[role.id][mode];
      }
    }
    return next;
  };
  const next: DesignSystem = { ...previous, fontRevision: 2, colorNamesVersion: 4, greyNamingVersion: 2,
    definitions: previous.greyNamingVersion === 2 ? definitions : nameGreyDefinitions(definitions),
    colors: colors.map((role) => {
      const updateEmphasis = (previous.colorNamesVersion ?? 0) < 3 && ["muted", "surfaceInverse", "textInverse"].includes(role.id);
      return previous.greyNamingVersion !== 2 || updateEmphasis ? migrate(role) : role;
    }),
    tabsRecipe: { ...defaultTabsRecipe, ...previous.tabsRecipe },
  };
  if (previous.colorNamesVersion === 4) return next;

  // Fold only shipped bindings. Keep separately authored choices editable.
  const customNames: Record<string, string> = {
    "bg-shell": "custom-navigation", "bg-sunken": "custom-note", "bg-neutral-weakest": "custom-message",
    card: "custom-content", popover: "custom-menu", cardForeground: "custom-content-ink", popoverForeground: "custom-menu-ink",
  };
  const merged = new Map<string, string>();
  next.colors = next.colors.filter((role) => {
    const target = neutralConsumers[role.id];
    const pair = neutralBindings[role.id];
    if (!target || ![semanticColorNames[role.id], previousColorNames[role.id], canonicalColorNames[role.id], colorNames[role.id], role.id].includes(role.name)) return true;
    if (role.mode === "static" || role.light !== pair.light || role.dark !== pair.dark) {
      // A saved override isn't a new built-in emphasis. Preserve it as a custom choice.
      const stem = customNames[role.id];
      let name = stem;
      for (let i = 2; !tokenNameAvailable(next, role.id, role.name, name); i++) name = `${stem}-${i}`;
      role.aliases = [...new Set([...(role.aliases ?? []), role.name])];
      role.name = name;
      return true;
    }
    merged.set(role.id, target);
    return false;
  });
  const remap = (id: string) => merged.get(id) ?? id;
  next.typography = next.typography.map((recipe) => ({ ...recipe, color: remap(recipe.color) }));
  if (next.pattern) next.pattern = { ...next.pattern, background: remap(next.pattern.background), ink: remap(next.pattern.ink) };
  for (const key of Object.keys(next.tabsRecipe!) as (keyof TabsRecipe)[]) {
    next.tabsRecipe![key] = remap(next.tabsRecipe![key]);
  }
  return next;
}

export function adoptTypographyDefaults(previous: DesignSystem): DesignSystem {
  if (previous.typographyVersion === 1) return previous;
  const weights: Record<string, number> = { "weight-title": typographyDefaults.headingWeight, "weight-text": typographyDefaults.bodyWeight, "weight-label": typographyDefaults.labelWeight };
  const definitions = previous.definitions.map((entry) => weights[entry.id] === undefined ? { ...entry } : { ...entry, value: weights[entry.id] });
  let trackingId = "tracking-body";
  while ([...definitions, ...previous.colors, ...previous.typography, ...previous.spacing].some((entry) => entry.id === trackingId || entry.name === trackingId)) trackingId += "-default";
  definitions.push({ id: trackingId, name: trackingId, kind: "letterSpacing", value: 0 });
  return { ...previous, typographyVersion: 1, definitions, typography: previous.typography.map((recipe) => ({ ...recipe, weight: `weight-${recipe.role}`, ...(recipe.role === "text" ? { letterSpacing: trackingId } : {}) })) };
}

export function adoptInterfereNeutrals(previous: DesignSystem): DesignSystem {
  if (previous.appearanceVersion === 1) return previous;
  const system: DesignSystem = { ...previous, appearanceVersion: 1, sentiments: { ...defaultSentiments, ...previous.sentiments, neutral: "grey" }, definitions: [...previous.definitions], colors: previous.colors.map((role) => ({ ...role })) };
  for (const definition of [...interfereNeutralDefinitions, ...staticColorDefinitions]) {
    if (!system.definitions.some((entry) => entry.id === definition.id)) system.definitions.push({ ...definition });
  }
  for (const [id, name, purpose] of [["primaryHover", "bg-brand-solid-hover", "brand"], ["primaryPressed", "bg-brand-solid-pressed", "brand"], ["destructiveHover", "bg-negative-solid-hover", "negative"], ["destructivePressed", "bg-negative-solid-pressed", "negative"]] as const) {
    if (!system.colors.some((role) => role.id === id)) system.colors.push({ id, name, purpose, consumer: id, mode: "static", light: "", dark: "" });
  }
  system.colors = system.colors.map((role) => {
    if (interfereNeutralBindings[role.id]) return { ...role, ...interfereNeutralBindings[role.id] };
    if (["primary", "primaryForeground", "primaryHover", "primaryPressed", "destructive", "destructiveForeground", "destructiveHover", "destructivePressed"].includes(role.id)) {
      const fixed = { ...role, mode: "static" as const };
      return { ...fixed, ...recommendedColorPair(system, fixed) };
    }
    return role;
  });
  return system;
}

export const surfaceContracts = [
  { id: "muted", title: "Subtle", usage: "Lower emphasis for navigation, groups and tab tracks.", example: "Navigation" },
  { id: "background", title: "Normal", usage: "Standard emphasis for pages, cards and menus.", example: "Reading area" },
  { id: "surfaceInverse", title: "Strong", usage: "Higher emphasis for contrasting regions. Pair with the matching text.", example: "Callout" },
  { id: "secondary", title: "Rest", usage: "Interactive neutral fills: buttons, select triggers and segmented controls. Not a content container.", example: "Neutral action" },
  { id: "bg-control-hover", title: "Hover", usage: "Pointer over an unselected control.", example: "Tab under pointer" },
  { id: "bg-control-pressed", title: "Pressed", usage: "Temporary feedback while holding a control down.", example: "Held button" },
  { id: "bg-neutral-selected", title: "Selected", usage: "Persistent choice after release. Pair with a border or checkmark.", example: "Current tab" },
  { id: "ring", title: "Focus", usage: "Keyboard outline, independent of selection.", example: "Focused tab" },
] as const;

export function upgradeFoundations(previous: DesignSystem): DesignSystem {
  if (previous.foundationVersion === 1) return previous;
  const system: DesignSystem = { ...previous, foundationVersion: 1, definitions: [...previous.definitions], colors: previous.colors.map((role) => ({ ...role, name: role.name === colorNames[role.id] ? canonicalColorNames[role.id] ?? role.name : role.name })) };
  for (const [id, light, dark] of [["bg-shell", 100, 950], ["bg-sunken", 100, 1000], ["bg-control-hover", 200, 800], ["bg-control-pressed", 300, 700]] as const) {
    if (!system.colors.some((role) => role.id === id || role.name === id)) system.colors.push({ id, name: id, purpose: "neutral", light: colorDefinition(system, "grey", light).id, dark: colorDefinition(system, "grey", dark).id });
  }
  for (const [id, kind, value] of [["type-weight-light", "weight", 300], ["type-weight-regular", "weight", 400], ["type-weight-semibold", "weight", 600], ["type-weight-bold", "weight", 700], ["type-leading-tight", "lineHeight", 1.2], ["type-leading-normal", "lineHeight", 1.5], ["type-leading-relaxed", "lineHeight", 1.65]] as const) {
    if (!system.definitions.some((entry) => entry.id === id || entry.name === id)) system.definitions.push({ id, name: id, kind, value });
  }
  const base = Number(system.definitions.find((entry) => entry.id === "size-md")?.value ?? 16);
  const ratio = Number(system.definitions.find((entry) => entry.id === "size-lg")?.value ?? base * 1.25) / base;
  system.typeScale ??= { desktop: { base, ratio }, tablet: { base, ratio: 1.22 }, mobile: { base, ratio: 1.18 } };
  return system;
}

export function applyTypeScale(system: DesignSystem, scale = system.typeScale): DesignSystem {
  if (!scale) return system;
  for (const tier of Object.values(scale)) {
    if (!Number.isFinite(tier.base) || tier.base < 10 || tier.base > 32 || !Number.isFinite(tier.ratio) || tier.ratio < 1.05 || tier.ratio > 1.6) return system;
  }
  const value = (tier: keyof TypeScale, exponent: number) => Number((scale[tier].base * scale[tier].ratio ** exponent).toFixed(2));
  return { ...system, typeScale: scale, definitions: system.definitions.map((entry) => {
    const index = typeSizes.findIndex((size) => entry.id === `size-${size}`);
    return index < 0 ? entry : { ...entry, value: value("desktop", index - 2), responsive: { mobile: value("mobile", index - 2), tablet: value("tablet", index - 2) } };
  }) };
}

export function colorPurpose(role: ColorRole): Sentiment {
  if (role.purpose) return role.purpose;
  if (role.id.startsWith("destructive")) return "negative";
  if (["primary", "primaryForeground", "accent", "accentForeground", "ring"].includes(role.id)) return "brand";
  return sentiments.find((purpose) => role.name.includes(`-${purpose}-`)) ?? "neutral";
}

export function availableColors(system: DesignSystem) {
  const bound = new Set(system.colors.flatMap(({ light, dark }) => [light, dark]));
  return system.definitions.filter((entry) => {
    if (entry.kind !== "color") return false;
    const retired = entry.neutralScale && !entry.neutralScale.alpha ||
      ["neutral-shell-light", "neutral-page-dark", "neutral-raised-dark"].includes(entry.id);
    return !retired || bound.has(entry.id) || entry.name !== entry.id ||
      entry.value !== (entry.neutralScale ? interfereNeutralDefinitions : staticColorDefinitions).find((item) => item.id === entry.id)?.value;
  });
}

export function colorDefinition(system: DesignSystem, family: PhysicalFamily, step: ColorStep) {
  return system.definitions.find((definition) => definition.family === family && definition.step === step)!;
}

export function recommendedColorPair(system: DesignSystem, role: ColorRole) {
  const purpose = colorPurpose(role);
  const family = system.sentiments?.[purpose] ?? defaultSentiments[purpose];
  const physical = (step: ColorStep) => colorDefinition(system, family, step).id;
  const grey = (step: ColorStep) => colorDefinition(system, system.sentiments?.neutral ?? "grey", step).id;
  if (purpose === "neutral" && family === "grey" && system.appearanceVersion === 1 && interfereNeutralBindings[role.id]) return (system.greyNamingVersion === 2 ? neutralBindings : interfereNeutralBindings)[role.id];
  if (["primaryForeground", "destructiveForeground"].includes(role.id) && role.mode === "static") return { light: "white-static", dark: "white-static" };
  const actionStep = (dark: boolean): ColorStep => {
    const candidates: ColorStep[] = dark ? [400, 300, 200, 100, 50, 0] : [600, 700, 800, 900, 950, 1000];
    const white = String(system.definitions.find((entry) => entry.id === "white-static")?.value ?? colorDefinition(system, "grey", 0).value);
    const black = String(colorDefinition(system, "grey", 1000).value);
    return candidates.find((step) => {
      const fill = String(colorDefinition(system, family, step).value);
      return role.mode === "static" ? contrastRatio(white, fill) >= 4.5 : Math.max(contrastRatio(white, fill), contrastRatio(black, fill)) >= 4.5;
    }) ?? candidates[0];
  };
  if (["primary", "primaryHover", "primaryPressed", "destructive", "destructiveHover", "destructivePressed"].includes(role.id) && role.mode === "static") {
    const offset = role.id.endsWith("Pressed") ? 2 : role.id.endsWith("Hover") ? 1 : 0;
    const index = Math.min(colorSteps.length - 1, colorSteps.indexOf(actionStep(false)) + offset);
    return { light: physical(colorSteps[index]), dark: physical(colorSteps[index]) };
  }
  const legacy: Record<string, [ColorStep, ColorStep]> = {
    background: [0, 1000], foreground: [1000, 0], surfaceInverse: [1000, 0], textInverse: [0, 1000],
    card: [50, 950], cardForeground: [1000, 0], popover: [50, 950], popoverForeground: [1000, 0],
    secondary: [100, 900], secondaryForeground: [1000, 0], muted: [100, 900], mutedForeground: [600, 300],
    border: [200, 700], input: [200, 700], rule: [200, 700],
    "bg-shell": [100, 950], "bg-sunken": [100, 1000], "bg-control-hover": [200, 800], "bg-control-pressed": [300, 700],
  };
  if (legacy[role.id]) return { light: grey(legacy[role.id][0]), dark: grey(legacy[role.id][1]) };
  if (role.id.endsWith("Foreground") || role.id.startsWith("text-on-")) {
    const onFill = (step: ColorStep) => {
      const fill = String(colorDefinition(system, family, step).value);
      const white = colorDefinition(system, "grey", 0);
      const black = colorDefinition(system, "grey", 1000);
      return contrastRatio(String(white.value), fill) > contrastRatio(String(black.value), fill) ? white.id : black.id;
    };
    return { light: onFill(actionStep(false)), dark: onFill(actionStep(true)) };
  }
  if (role.id.includes("weakest")) return { light: physical(50), dark: physical(950) };
  if (role.id.startsWith("border-")) return { light: physical(200), dark: physical(700) };
  if (role.id.startsWith("text-") || role.id.startsWith("icon-")) return { light: physical(700), dark: physical(200) };
  return { light: physical(actionStep(false)), dark: physical(actionStep(true)) };
}

export function upgradeColorSystem(previous: DesignSystem, palettes: BrandPalettes, fresh = false): DesignSystem {
  if (previous.version === 2) return previous;
  const definitions = previous.definitions.map((definition): Definition => {
    if (!definition.palette) return { ...definition };
    const { palette, ...rest } = definition;
    const family = palette.family === "neutral" ? "grey" : "purple";
    const raw = palettes[palette.family][palette.step];
    return { ...rest, family, step: palette.step,
      name: definition.name === `${palette.family}-${palette.step}` ? `${family}-${palette.step}` : definition.name,
      value: sameColor(raw, starterPalettes[palette.family][palette.step]) ? physicalRamps[family][palette.step] : raw };
  });
  for (const family of physicalFamilies) for (const step of colorSteps) {
    if (!definitions.some((definition) => definition.family === family && definition.step === step)) definitions.push({ id: `${family}-${step}`, name: `${family}-${step}`, kind: "color", family, step, value: physicalRamps[family][step] });
  }
  const system: DesignSystem = { ...previous, version: 2, sentiments: { ...defaultSentiments }, definitions, colors: previous.colors.map((role) => ({ ...role, name: role.id === "destructive" && role.name === "bg-danger" ? "bg-negative-strong" : role.id === "destructiveForeground" && role.name === "text-on-danger" ? "text-on-negative" : role.name, purpose: colorPurpose(role) })) };
  for (const purpose of sentiments) for (const prefix of ["bg", "text", "border", "icon"] as const) {
    const name = `${prefix}-${purpose}-${prefix === "border" ? "weak" : prefix === "bg" ? "weakest" : "strong"}`;
    if (!system.colors.some((role) => role.name === name)) {
      const role: ColorRole = { id: name, name, purpose, light: "", dark: "" };
      Object.assign(role, recommendedColorPair(system, role));
      system.colors.push(role);
    }
  }
  if (fresh) system.colors = system.colors.map((role) => {
    // Preserve independently authored legacy overrides, including custom action colors.
    const expectedLight = semanticColors(palettes)[role.id as keyof ReturnType<typeof semanticColors>];
    const expectedDark = semanticColors(palettes, true)[role.id as keyof ReturnType<typeof semanticColors>];
    const oldLight = previous.definitions.find((definition) => definition.id === role.light);
    const oldDark = previous.definitions.find((definition) => definition.id === role.dark);
    const pair = recommendedColorPair(system, role);
    return { ...role,
      light: expectedLight && oldLight && !sameColor(definitionValue(oldLight, palettes), expectedLight) ? role.light : pair.light,
      dark: expectedDark && oldDark && !sameColor(definitionValue(oldDark, palettes), expectedDark) ? role.dark : pair.dark };
  });
  return system;
}

export function assignSentiment(system: DesignSystem, purpose: Sentiment, family: PhysicalFamily): DesignSystem {
  const previousFamily = system.sentiments?.[purpose] ?? defaultSentiments[purpose];
  const remap = (id: string) => {
    const definition = system.definitions.find((entry) => entry.id === id);
    return definition?.family === previousFamily && definition.step !== undefined ? colorDefinition(system, family, definition.step).id : id;
  };
  const next = { ...system, sentiments: { ...defaultSentiments, ...system.sentiments, [purpose]: family } };
  return { ...next, colors: system.colors.map((role) => {
    if (colorPurpose(role) !== purpose) return role;
    const previousPair = recommendedColorPair(system, role);
    const nextPair = recommendedColorPair(next, role);
    return { ...role,
      light: role.light === previousPair.light ? nextPair.light : remap(role.light),
      dark: role.dark === previousPair.dark ? nextPair.dark : remap(role.dark) };
  }) };
}

export function definitionValue(definition: Definition, palettes: BrandPalettes) {
  return definition.palette ? palettes[definition.palette.family][definition.palette.step] : definition.value;
}

export function colorSource(system: DesignSystem, id: string) {
  return system.colors.find((role) => role.id === id) ??
    system.colors.find((role) => role.id === neutralConsumers[id]);
}

export function resolveColors(system: DesignSystem, palettes: BrandPalettes, dark: boolean): Record<string, string> {
  const result = Object.fromEntries(system.colors.map((role) => {
    const definition = system.definitions.find((entry) => entry.id === (dark && role.mode !== "static" ? role.dark : role.light));
    return [role.consumer ?? role.id, String(definition ? definitionValue(definition, palettes) : "transparent")];
  }));
  for (const [id, target] of Object.entries(neutralConsumers)) result[id] ??= result[target];
  return result;
}

export function systemVariables(system: DesignSystem, palettes: BrandPalettes, dark: boolean) {
  const vars: Record<string, string> = {};
  const find = (id: string) => system.definitions.find((entry) => entry.id === id)!;
  const ref = (id: string) => `var(--${find(id).name})`;
  for (const definition of system.definitions) {
    const value = definitionValue(definition, palettes);
    const unit = ["size", "spacing", "radius", "layout"].includes(definition.kind) ? "px" : definition.kind === "letterSpacing" ? "em" : "";
    vars[`--${definition.name}`] = `${value}${unit}`;
    for (const alias of definition.aliases ?? []) if (alias !== definition.name && !system.definitions.some((entry) => entry.name === alias)) vars[`--${alias}`] = `var(--${definition.name})`;
    if (definition.kind === "size") for (const tier of ["mobile", "tablet"] as const) vars[`--${definition.name}-${tier}`] = `${definition.responsive?.[tier] ?? value}px`;
  }
  for (const role of system.colors) {
    vars[`--${role.name}`] = ref(dark && role.mode !== "static" ? role.dark : role.light);
    for (const alias of role.aliases ?? []) if (alias !== role.name) vars[`--${alias}`] = `var(--${role.name})`;
    if (role.consumer) vars[`--${cssName(role.consumer)}`] = `var(--${role.name})`;
    else if (role.name !== role.id) vars[`--${role.id}`] = `var(--${role.name})`;
    const originalName = colorNames[role.id];
    if (originalName && originalName !== role.name) vars[`--${originalName}`] = `var(--${role.name})`;
    if (canonicalColorNames[role.id] && canonicalColorNames[role.id] !== role.name) vars[`--${canonicalColorNames[role.id]}`] = `var(--${role.name})`;
  }
  for (const id of Object.keys(neutralConsumers)) {
    const source = colorSource(system, id);
    if (!source || source.id === id) continue;
    for (const name of [cssName(id), canonicalColorNames[id], colorNames[id]]) {
      if (name && name !== source.name) vars[`--${name}`] = `var(--${source.name})`;
    }
  }
  for (const role of system.spacing) {
    const definition = find(role.definition);
    // A semantic and definition can share a name, but must not create a self-reference.
    if (role.name !== definition.name) vars[`--${role.name}`] = ref(role.definition);
    if (role.consumer) vars[`--${role.consumer}`] = `var(--${role.name})`;
  }
  for (const recipe of system.typography) {
    for (const property of ["family", "size", "weight", "lineHeight", "letterSpacing"] as const) {
      const suffix = cssName(property);
      vars[`--${recipe.name}-${suffix}`] = ref(recipe[property]);
      if (recipe.name !== recipe.id) vars[`--${recipe.id}-${suffix}`] = `var(--${recipe.name}-${suffix})`;
    }
    vars[`--${recipe.name}-color`] = `var(--${system.colors.find((role) => role.id === recipe.color)!.name})`;
    if (recipe.name !== recipe.id) vars[`--${recipe.id}-color`] = `var(--${recipe.name}-color)`;
    for (const tier of ["mobile", "tablet"] as const) {
      vars[`--${recipe.name}-size-${tier}`] = `var(--${find(recipe.size).name}-${tier})`;
      if (recipe.name !== recipe.id) vars[`--${recipe.id}-size-${tier}`] = `var(--${recipe.name}-size-${tier})`;
    }
  }
  for (const id of ["type-weight-light", "type-weight-regular", "type-weight-semibold", "type-weight-bold", "type-leading-tight", "type-leading-normal", "type-leading-relaxed"]) {
    const definition = system.definitions.find((entry) => entry.id === id);
    if (definition && definition.name !== id) vars[`--${id}`] = ref(id);
  }
  vars["--font-sans"] = "var(--text-md-family)";
  vars["--font-serif"] = "var(--title-md-family)";
  vars["--font-weight-body"] = "var(--text-md-weight)";
  vars["--font-weight-heading"] = "var(--title-xl-weight)";
  vars["--font-weight-label"] = ref("weight-label");
  for (const [part, id] of Object.entries(system.tabsRecipe ?? defaultTabsRecipe)) {
    const role = system.colors.find((entry) => entry.id === id);
    if (role) vars[`--tabs-${cssName(part)}`] = `var(--${role.name})`;
    else if (id === "transparent") vars[`--tabs-${cssName(part)}`] = "transparent";
  }
  return vars;
}

export function systemCss(system: DesignSystem, palettes: BrandPalettes) {
  const block = (dark: boolean) => Object.entries(systemVariables(system, palettes, dark)).map(([name, value]) => `  ${name}: ${value};`).join("\n");
  return `:root {\n${block(false)}\n}\n.dark {\n${block(true)}\n}\n${responsiveTypeCss}${system.pattern ? `\n${patternCss(system.pattern, system.colors)}` : ""}`;
}

export const responsiveTypeCss = `.wb-text { --wb-current-type-size: var(--wb-type-desktop); }
@media (min-width: 640px) and (max-width: 1023px) { .wb-text { --wb-current-type-size: var(--wb-type-tablet); } }
@media (max-width: 639px) { .wb-text { --wb-current-type-size: var(--wb-type-mobile); } }
.lab-preview-frame { container: wb-preview / inline-size; }
@container wb-preview (min-width: 0px) { .wb-text { --wb-current-type-size: var(--wb-type-mobile); } }
@container wb-preview (min-width: 640px) { .wb-text { --wb-current-type-size: var(--wb-type-tablet); } }
@container wb-preview (min-width: 1024px) { .wb-text { --wb-current-type-size: var(--wb-type-desktop); } }`;

export const starterSystem = adoptConcreteFoundations(adoptDesignDirection(adoptTypographyDefaults(adoptInterfereNeutrals(createDesignSystem({
  palettes: starterPalettes, colors: semanticColors(starterPalettes),
  typography: { sans: baseFont, serif: baseFont, baseSize: 16, ...typographyDefaults, lineHeight: 1.55, tracking: 0 },
  layout: { gutter: 32, pageWidth: 1160, sectionGap: 88, radius: 8, density: 1 },
})))));
