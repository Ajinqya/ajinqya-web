import Color from "colorjs.io";
import { defaultColors, interactionValues, oklch, resolveColors, staticColors, upgradeColors, validColors, type Colors } from "./studio-colors";
import { defaults, normalize, type Appearance } from "./appearance";
import {
  type Changes, type ControlSize, type Mode, type Step,
  accordionEasings, motionDurations, webMotion, buttonDefaults, selectDefaults, colorPickerVariables, composerInputFont, composerRole, controlHeight, controlSizes, controlSizeIssues,
  failures, inputRole, inputShadow, inputGeometry, preserveOverrides, readChanges, resolveFoundation, navigationVariables, noticeVariables, sidebarVariables, scale, steps,
  canonicalRole, upgradeColorNames, upgradeTabSizes, tabSizes,
  typeIssues, typeVariables, typography, families, primitives, textRoles, tabRecipe, tabRole, selectionCss, type Role,
} from "./workbench-foundations";

export type Style = {
  family?: keyof typeof families;
  weight?: number;
  leading?: number;
  tracking?: number;
  words?: number;
  casing?: "none" | "uppercase" | "lowercase" | "capitalize";
  align?: "start" | "center" | "end" | "justify";
  color?: Role;
  wrap?: "wrap" | "pretty" | "balance";
  numbers?: "normal" | "tabular-nums" | "proportional-nums";
  optical?: "auto" | "none";
  kerning?: "auto" | "normal" | "none";
  ligatures?: "normal" | "none";
  slant?: "normal" | "italic";
  decoration?: "none" | "underline" | "line-through";
};

export type Ramp = "grey" | "brand";
export type Wall = {
  count: number; interval: number; interpolation: "Linear" | "Smooth";
  light: number; dark: number; seed: number; chroma: number; hue: number;
  shadeHue: number; tintStrength: number;
};
// Distances in px. Only the outer relationships adapt to available width.
export const spaceDefaults = {
  caption: 4, heading: 12, gap: 8, tools: 24,
  inset: 8, stack: 48, gutter: 40,
  narrowInset: 8, narrowStack: 24, narrowGutter: 16,
};
export type Space = typeof spaceDefaults;
type LegacySpace = {
  unit: number; phone: number; inset: number; gap: number; stack: number; gutter: number; radius: number;
};

// [minimum, maximum, step]. Gaps can close, but a box needs room for its contents.
export const spaceLimits = {
  caption: [0, 12, 2], heading: [0, 24, 2], gap: [0, 16, 2], tools: [0, 24, 4],
  inset: [4, 32, 4], stack: [0, 64, 4], gutter: [0, 96, 4],
  narrowInset: [4, 20, 4], narrowStack: [0, 48, 4], narrowGutter: [0, 32, 4],
} satisfies Record<keyof Space, [number, number, number]>;

export type Corners = {
  frame: number;
  frameInset: number;
  panel?: number;
  panelInset: number;
  surface?: number;
  border: number;
  composer?: number;
};
export const cornerDefaults: Corners = { frame: 24, frameInset: 8, panelInset: 8, border: 1 };

export function cornerValues(c: Corners = cornerDefaults) {
  const panel = c.panel ?? innerRadius(c.frame, c.frameInset + c.border);
  return { ...c, panel, surface: c.surface ?? innerRadius(panel, c.panelInset + c.border) };
}

export type Direction = {
  name: string;
  value: Appearance;
  brands: string[];
  changes: Changes;
  scale?: { base: number; ratio: number; fixed: Step[] };
  styles?: Partial<Record<Step, Style>>;
  space?: Space | LegacySpace;
  corners?: Corners;
  colors?: Colors;
  // Earlier versions can still render their original walls and aliases.
  walls?: Partial<Record<Ramp, Wall>>;
  names?: Record<string, string>;
  positions?: Record<string, number>;
  localFace?: string;
  // Heading scale at 360px, as a percentage of its size at 960px.
  narrow: number;
};

export type Revision = {
  schema: 1;
  id: string;
  parent: string | null;
  created: string;
  rationale: string;
  direction: Direction;
};

export const storageKey = "workbench:studio:v1";

// One source for the workspace, authentication and new studies. Browser
// revisions are opt-in drafts, never an implicit product theme.
const brand = oklch(defaultColors.bases[defaultColors.ramps.brand]);
export const workbenchDirection: Direction = {
  name: "Graphite light", value: { ...defaults, mode: "light" },
  changes: {
    ...sizeGroup({ input: { roles: { active: "border-brand-strong", icon: "icon-neutral-subtle" } } }, "md", { radius: 1 }),
    tabs: { size: "md", icons: { All: null, Personal: null, Clueso: null },
      radius: 0, sizes: { sm: { radius: 0 } }, roles: { selection: "bg-neutral", track: "bg-neutral-normal" } },
    lineTabs: { size: "md", roles: { indicator: "border-brand-strong" } },
    kbd: { fill: "bg-neutral-subtle", borderColor: "border-neutral-subtle", textColor: "text-neutral-subtle" },
    tooltip: { variant: "Inverted", radius: 0, delay: 150, duration: motionDurations.fade },
    slider: {
      track: 2, thumb: 12, growth: 0,
      roles: { rail: "border-neutral-subtle", fill: "bg-brand-strong", handle: "bg-brand-strong" },
    },
    menu: {
      surface: { inset: 3, radius: 0 },
      roles: { fill: "bg-neutral", icon: "icon-neutral-normal" },
    },
    sidebarLayout: {
      width: 216, height: 28, collection: 24, padding: 9, gap: 8, spacing: 4, radius: 0,
      searchGap: 16, leadingIcon: 14, buttonIcon: 14, toggleIcon: 14, avatarSize: 28, avatarRadius: 0,
    },
    sidebarOptions: { search: "Input", dividers: [], expand: "open-panel" },
    sidebar: {
      count: "text-neutral-subtle", shortcutBorder: "border-neutral-subtle", avatarFill: "bg-neutral-strong",
      avatarInk: "icon-neutral-subtle", selection: "overlay-selected",
    },
    sidebarText: { rows: { size: "xs", weight: "regular", line: "tight" } },
    composerText: { input: { size: "sm", weight: "regular", line: "auto" } },
    composer: { background: "bg-neutral", border: "border-neutral-subtle" },
  },
  narrow: 100, brands: [brand, brand], colors: defaultColors,
  space: spaceDefaults, corners: { ...cornerDefaults, border: 0, composer: 0 },
};

export function resolveDirection(d: Direction) {
  const theme = { id: "studio", name: d.name, value: d.value };
  const colors = d.colors && resolveColors(d.colors);
  const layers = colors && interactionValues(colors.interactions);
  const pair = resolveFoundation(theme, d.brands, d.changes, wallValues(d), colors && {
    ...colors.tokens, "bg-neutral": colors.values["--bg-neutral"], "ring-focus": colors.values["--ring-focus"],
  }, colors && { ...colors.values, ...layers });
  if (colors) {
    Object.assign(pair.light, colors.values, layers);
    Object.assign(pair.dark, interactionValues(colors.interactions, true));
    for (const style of Object.values(d.styles ?? {})) {
      if (!style?.color) continue;
      const key = `--${style.color}` as const;
      pair.dark[key] ??= pair.light[key];
    }
  }
  const structural = [
    ...typeIssues(d.changes.typography),
    ...controlSizeIssues(d.changes, d.styles),
  ];
  const issues = [...structural, ...failures(theme, pair)];
  // Colour findings are advisory. Preserve the stricter legacy revision checks.
  const blocked = (colors ? structural : issues).length > 0;
  return { pair, issues, colors, blocked };
}

export function sizeGroup(c: Changes, id: ControlSize, edit: {
  padding?: number; gap?: number; radius?: number;
}): Changes {
  const button = { ...(c.button?.sizes?.[id] ?? buttonDefaults[id]), ...edit };
  const input = { ...(c.input?.sizes?.[id] ?? inputGeometry(id)), ...edit };
  const select = { ...(c.select?.sizes?.[id] ?? selectDefaults[id]), ...edit };
  const tab = {
    ...(edit.radius !== undefined && { radius: edit.radius }),
    ...(edit.padding !== undefined && { padding: edit.padding }),
    ...(edit.gap !== undefined && { iconGap: edit.gap }),
  };
  const tabs = id === "lg" ? c.tabs : id === "md" ? { ...c.tabs, ...tab } : {
    ...c.tabs, sizes: { ...c.tabs?.sizes, [id]: { ...c.tabs?.sizes?.[id], ...tab } },
  };
  return {
    ...c, ...(tabs && { tabs }),
    button: { ...c.button, sizes: { ...c.button?.sizes, [id]: button } },
    input: { ...c.input, sizes: { ...c.input?.sizes, [id]: input } },
    select: { ...c.select, sizes: { ...c.select?.sizes, [id]: select } },
  };
}

export function generatedScale(base: number, ratio: number) {
  // Keep compact control labels independent of the display ratio.
  const sizes: Partial<Record<Step, number>> = { xs: scale.xs[0], sm: Math.max(scale.xs[0] + 1, base - 2), md: base, lg: base + 1 };
  for (const [i, step] of steps.slice(4).entries())
    sizes[step] = Math.round((base + 1) * ratio ** (i + 1));
  return sizes;
}

export function variables(d: Direction, pair: ReturnType<typeof resolveFoundation>, mode: Mode, unit = "vw") {
  const c = d.changes;
  const vars: Record<string, string> = {
    ...pair[mode], ...typeVariables(c),
    ...webMotion,
    "--motion-feedback": motionDurations.feedback + "ms ease-out",
    "--motion-fade": motionDurations.fade + "ms ease-out",
    "--motion-layout": motionDurations.layout + "ms " + accordionEasings.Sidebar,
  };
  for (const [name, value] of Object.entries(staticColors)) vars["--" + name] = value;
  if (d.localFace && validFace(d.localFace)) vars["--face"] = '"' + d.localFace + '", ' + vars["--face"];
  Object.assign(vars, colorPickerVariables(c.colorPicker), spaceVariables(d.space, unit), sidebarVariables(c), navigationVariables(c), noticeVariables(c, pair[mode]));
  if (!d.corners) vars["--corner-surface"] = cornerValues().surface + "px";
  if (d.corners) {
    const c = cornerValues(d.corners);
    for (const key of ["frame", "panel", "surface", "border"] as const)
      vars["--corner-" + key] = c[key] + "px";
    vars["--corner-frame-inset"] = c.frameInset + "px";
    vars["--corner-panel-inset"] = c.panelInset + "px";
    if (c.composer !== undefined) vars["--radius-outer"] = c.composer + "px";
  }
  vars["--tab-selection"] = selectionCss(c.tabs?.roles?.selection);
  vars["--composer-background"] = "var(--" + composerRole("background", c) + ")";
  vars["--composer-border"] = "var(--" + composerRole("border", c) + ")";
  vars["--input-active-shadow"] = inputShadow(c);
  vars["--input-icon"] = "var(--" + inputRole("icon", c) + ")";
  vars["--input-active"] = "var(--" + inputRole("active", c) + ")";
  vars["--composer-input-font"] = composerInputFont(c);
  vars["--tab-track"] = "var(--" + tabRole("track", c) + ")";
  for (const id of primitives) {
    vars["--primitive-" + id] = pair.palette[id];
    if (d.names?.[id]) vars["--alias-" + d.names[id]] = "var(--primitive-" + id + ")";
  }
  for (const step of steps) {
    const s = d.styles?.[step];
    if (!s) continue;
    const prefix = "--text-" + step + "-";
    if (s.leading !== undefined) vars[prefix + "leading"] = String(s.leading);
    if (s.family || s.weight || s.slant)
      vars["--font-" + step] = [s.slant ?? "normal", s.weight ?? "var(--weight-regular)",
        "var(--text-" + step + ")/var(" + prefix + "leading)", s.family ? families[s.family] : "var(--face)"].join(" ");
    for (const [key, value] of Object.entries(s)) {
      if (value === undefined || ["family", "weight", "leading", "slant"].includes(key)) continue;
      vars[prefix + key] = key === "color" ? "var(--" + value + ")" :
        key === "tracking" || key === "words" ? value + "em" : String(value);
    }
  }
  const type = typography(c.typography);
  let min = type.size("lg");
  for (const step of steps.slice(4)) {
    const max = type.size(step);
    min = Math.min(max, Math.max(min + 1, Math.round(max * d.narrow / 100)));
    if (min < max) {
      const slope = (max - min) / 6;
      vars["--text-" + step] = "clamp(" + min + "px, " + +(min - slope * 3.6).toFixed(3) +
        "px + " + +slope.toFixed(4) + unit + ", " + max + "px)";
    }
  }
  for (const id of tabSizes) {
    const tab = tabRecipe(c, id);
    vars["--tab-" + id + "-radius"] = tab.radius + "px";
    vars["--tab-" + id + "-track-radius"] = tab.trackRadius + "px";
  }
  for (const id of controlSizes) {
    vars["--control-height-" + id] = controlHeight(c, id) + "px";
    vars["--input-" + id + "-radius"] = (c.input?.sizes?.[id] ?? inputGeometry(id)).radius + "px";
    vars["--select-" + id + "-radius"] = (c.select?.sizes?.[id] ?? selectDefaults[id]).radius + "px";
    const geometry = c.button?.sizes?.[id] ?? buttonDefaults[id];
    for (const key of ["padding", "radius", "gap", "icon"] as const)
      vars["--button-" + id + "-" + key] = geometry[key] + "px";
  }
  return vars;
}

export function cssExport(d: Direction) {
  const { pair } = resolveDirection(d);
  return (["light", "dark"] as const).map(mode => {
    const lines = Object.entries(variables(d, pair, mode)).map(([key, value]) => "  " + key + ": " + value + ";");
    return (mode === "light" ? ":root, " : "") + '[data-theme="' + mode + '"] {\n' + lines.join("\n") + "\n}";
  }).join("\n\n") + "\n";
}

export function hex(value: string) {
  const rgb = new Color(value).toGamut({ space: "srgb", method: "oklch.c" }).to("srgb");
  return rgb.toString({ format: "hex", collapse: false });
}

export function scaleSettings(d: Direction) {
  const sizes = d.changes.typography?.sizes;
  return d.scale ?? {
    base: 15,
    ratio: 1.25,
    fixed: steps.filter(id => id !== "xl" || sizes?.xl !== undefined),
  };
}

export function rescale(d: Direction, settings: NonNullable<Direction["scale"]>): Direction {
  const sizes = generatedScale(settings.base, settings.ratio);
  const type = typography(d.changes.typography);
  for (const id of settings.fixed) sizes[id] = type.size(id);
  return { ...d, scale: settings, changes: { ...d.changes, typography: { ...d.changes.typography, sizes } } };
}

export function startWall(d: Direction, ramp: Ramp): Wall {
  const a = d.value;
  const neutral = ramp === "grey";
  const brand = new Color(a.accent.startsWith("#") ? a.accent : d.brands[0]).to("oklch");
  return {
    count: 11, interval: 1, interpolation: "Linear", light: neutral ? 0.995 : 0.98,
    dark: neutral ? 0.14 : 0.16, seed: neutral ? 0.56 : 0.6,
    chroma: neutral ? +(a.tint * 0.00055).toFixed(3) : 0.16,
    hue: neutral ? a.hue : Math.round(brand.h || 0), shadeHue: 0, tintStrength: 100,
  };
}

// Sample an editable curve, then interpolate in OKLCH at stable definition IDs.
// Neither a different stop count nor a display alias can orphan a binding.
export function samples(w: Wall) {
  return Array.from({ length: w.count }, (_, i) => {
    const t = (i / (w.count - 1)) ** w.interval;
    const distance = Math.abs(2 * t - 1);
    const f = w.interpolation === "Smooth" ? distance ** 2 * (3 - 2 * distance) : distance;
    const l = w.seed + ((t < 0.5 ? w.light : w.dark) - w.seed) * f;
    const c = w.chroma * (1 - f * f) * (t < 0.5 ? 1 + (w.tintStrength / 100 - 1) * distance : 1);
    const h = w.hue + w.shadeHue * Math.max(0, 2 * t - 1);
    return { t, l, c, h };
  });
}

export function paint({ l, c, h }: { l: number; c: number; h: number }) {
  return hex("oklch(" + l + " " + c + " " + h + ")");
}

function wallValues(d: Direction) {
  const values: Record<string, string> = {};
  for (const ramp of ["grey", "brand"] as const) {
    const w = d.walls?.[ramp];
    if (!w) continue;
    const stops = samples(w);
    for (const id of primitives.filter(id => id.startsWith(ramp + "-"))) {
      const t = (d.positions?.[id] ?? Number(id.split("-")[1])) / 1000;
      const index = Math.max(1, stops.findIndex(s => s.t >= t));
      const a = stops[index - 1], b = stops[index];
      const f = (t - a.t) / (b.t - a.t);
      values[id] = paint({ l: a.l + f * (b.l - a.l), c: a.c + f * (b.c - a.c), h: a.h + f * (b.h - a.h) });
    }
  }
  if (d.walls?.brand || d.changes.raw?.["brand-600"] || d.changes.raw?.["brand-400"]) {
    for (const [fill, ink] of [["brand-600", "contrast-0"], ["brand-400", "contrast-1000"]]) {
      const color = d.changes.raw?.[fill] ?? values[fill];
      if (color) values[ink] = new Color(color).luminance > 0.179 ? "#000000" : "#ffffff";
    }
  }
  return values;
}

export const innerRadius = (outer: number, inset: number) => Math.max(0, outer - inset);

function spaceVariables(space: Direction["space"], unit: string) {
  const vars: Record<string, string> = {};
  // A primitive remains available when the last role using it changes.
  const grid = space && "unit" in space ? space.unit : 4;
  vars["--space-half"] = grid / 2 + "px";
  for (let i = 0; i <= 12; i++) vars["--space-" + i] = i * grid + "px";
  if (!space) return vars;
  if (!("unit" in space)) {
    for (const [key, value] of Object.entries(space)) {
      const name = key.replace(/[A-Z]/g, letter => "-" + letter.toLowerCase());
      const step = "--space-" + (value === 2 ? "half" : value / 4);
      if (value % 4 === 0 || value === 2) {
        vars[step] = value + "px";
        vars["--space-" + name] = "var(" + step + ")";
      } else {
        vars["--space-" + name] = value + "px";
      }
    }
    return vars;
  }
  // Preserve the original interpolation and corner rules in older saved studies.
  for (const name of ["inset", "stack", "gutter", "gap"] as const) {
    const max = space[name] * space.unit;
    const min = name === "gap" ? max : Math.round(max * space.phone / 100);
    const slope = (max - min) / 6;
    vars["--space-" + name] = min === max ? "var(--space-" + space[name] + ")" :
      "clamp(" + min + "px, " + +(min - slope * 3.6).toFixed(3) + "px + " + +slope.toFixed(4) + unit + ", var(--space-" + space[name] + "))";
  }
  vars["--radius-outer"] = space.radius + "px";
  vars["--radius-inner"] = "max(0px, var(--radius-outer) - var(--space-inset) - 1px)";
  return vars;
}

export function validFace(name: string) {
  return typeof name === "string" && /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,79}$/u.test(name);
}

export function validAlias(names: Direction["names"], id: string, name: string) {
  return primitives.includes(id) && /^[a-z][a-z0-9-]{0,39}$/.test(name) &&
    !primitives.includes(name) && !Object.entries(names ?? {}).some(([key, n]) => key !== id && n === name);
}

const range = (n: unknown, min: number, max: number) => typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;

export const options = {
  casing: ["none", "uppercase", "lowercase", "capitalize"],
  align: ["start", "center", "end", "justify"],
  color: textRoles,
  wrap: ["wrap", "pretty", "balance"],
  numbers: ["normal", "tabular-nums", "proportional-nums"],
  optical: ["auto", "none"], kerning: ["auto", "normal", "none"],
  ligatures: ["normal", "none"], slant: ["normal", "italic"],
  decoration: ["none", "underline", "line-through"],
} as const;

function validOptions(d: Direction) {
  if (d.colors !== undefined && !validColors(d.colors)) return false;
  if (d.localFace !== undefined && !validFace(d.localFace)) return false;
  for (const [id, position] of Object.entries(d.positions ?? {}))
    if (!primitives.includes(id) || !/^(brand|grey)-/.test(id) || !range(position,0,1000)) return false;
  const a = d.scale;
  if (a && (!range(a.base,14,17) || !range(a.ratio,1.12,1.27) ||
    !Array.isArray(a.fixed) || !a.fixed.every(id => steps.includes(id)))) return false;
  for (const [id, name] of Object.entries(d.names ?? {}))
    if (!validAlias(d.names, id, name)) return false;
  for (const [id, s] of Object.entries(d.styles ?? {})) {
    if (!steps.includes(id as Step)) return false;
    for (const [key, value] of Object.entries(s)) {
      if (key === "family" ? !Object.hasOwn(families, value) :
        key === "weight" ? !range(value,300,900) :
        key === "leading" ? !range(value,1,2) :
        key === "tracking" || key === "words" ? !range(value,-0.1,1) :
        typeof value !== "string" || !Object.hasOwn(options,key) || !(options[key as keyof typeof options] as readonly string[]).includes(value))
        return false;
    }
  }
  if (d.corners !== undefined) {
    const c = d.corners;
    if (!c || typeof c !== "object" || Array.isArray(c) ||
      !range(c.frame, 0, 48) || !range(c.border, 0, 3) ||
      !range(c.frameInset, 4, 24) || !range(c.panelInset, 4, 24) ||
      !Object.entries(c).every(([key, n]) => Number.isInteger(n) &&
        (Object.hasOwn(cornerDefaults, key) ||
          (["panel", "surface", "composer"].includes(key) && range(n, 0, 48))))) return false;
  }
  const s = d.space;
  if (s !== undefined) {
    if (!s || typeof s !== "object" || Array.isArray(s)) return false;
    if ("unit" in s) {
      if (!range(s.unit,2,8) || !range(s.phone,50,100) || !range(s.radius,0,48) ||
        ![s.gap,s.stack,s.gutter,s.inset].every(n => Number.isInteger(n) && range(n,0,12))) return false;
    } else {
      const keys = Object.keys(spaceLimits) as (keyof Space)[];
      if (Object.keys(s).length !== keys.length || !keys.every(key => {
        // Allow earlier zero-inset studies to load exactly as saved.
        const [, max, step] = spaceLimits[key];
        return range(s[key], 0, max) && s[key] % step === 0;
      })) return false;
    }
  }
  for (const [key, w] of Object.entries(d.walls ?? {}))
    if (!["grey","brand"].includes(key) || !Number.isInteger(w.count) || !range(w.count,3,25) ||
        !range(w.interval,0.5,2) || !range(w.light,0.8,1) || !range(w.dark,0,0.3) ||
        !range(w.seed,0.31,0.79) || !range(w.chroma,0,0.4) || !range(w.hue,0,360) ||
        !range(w.shadeHue,-90,90) || !range(w.tintStrength,0,150) ||
        !["Linear","Smooth"].includes(w.interpolation)) return false;
  return true;
}

export function revisions(raw: string | null): Revision[] {
  if (!raw) return [];
  const list: Revision[] = JSON.parse(raw);
  if (!Array.isArray(list)) throw Error("Invalid version list");
  // Never interpret an unknown binding or a stale recipe as a factory reset.
  for (const v of list) {
    const d = v.direction;
    if (d.colors) upgradeColors(d.colors);
    upgradeColorNames(d.changes);
    upgradeTabSizes(d.changes);
    for (const style of Object.values(d.styles ?? {})) if (style?.color) style.color = canonicalRole(style.color);
    preserveOverrides(d.changes);
    if (v.schema !== 1 || typeof v.id !== "string" || typeof v.created !== "string" ||
        typeof v.rationale !== "string" || typeof d.name !== "string" ||
        !validOptions(d) || !Number.isFinite(d.narrow) || d.narrow < 60 || d.narrow > 100 ||
        !Array.isArray(d.brands) || d.brands.length !== 2 ||
        !d.brands.every(value => typeof value === "string" && Color.try(value)) ||
        JSON.stringify(readChanges(JSON.stringify(d.changes))) !== JSON.stringify(d.changes))
      throw Error("Incompatible version");
    d.value = normalize(d.value);
  }
  return list;
}
