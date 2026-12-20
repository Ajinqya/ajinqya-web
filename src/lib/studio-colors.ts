import Color from "colorjs.io";

export const hues = ["grey", "green", "blue", "yellow", "red", "purple"] as const;
export const sentiments = ["neutral", "brand", "accent", "positive", "negative", "inverted"] as const;
export const applications = ["bg", "text", "border", "icon"] as const;
export const emphases = ["subtle", "normal", "strong"] as const;
export const tones = ["10","20","30","40","50","60","70","80","90","100"] as const;
export type Hue = string;
export type Sentiment = typeof sentiments[number];
export type Application = typeof applications[number];
export type Emphasis = typeof emphases[number];
type Tone = typeof tones[number];
type Token = `${Application}-${Sentiment}-${Emphasis}`;
export type SemanticColor = Token | keyof typeof staticColors;

export function semanticColors(app: Application): Token[] {
  return sentiments.flatMap(s => emphases.map(e => tokenName(app, s, e)));
}
export const inkRoles = ["text", "icon", "border"] as const;
export type InkRole = typeof inkRoles[number];
type InvertedInk = `${InkRole}-inverted-${Emphasis}`;
type Inverted = { alpha: Record<InvertedInk, number> };
const invertedSteps = { subtle: "80", normal: "90", strong: "100" } as const;
export const defaultInverted: Inverted = {
  alpha: {
    "text-inverted-subtle": 50, "text-inverted-normal": 81, "text-inverted-strong": 96,
    "icon-inverted-subtle": 50, "icon-inverted-normal": 81, "icon-inverted-strong": 96,
    "border-inverted-subtle": 15, "border-inverted-normal": 25, "border-inverted-strong": 40,
  },
};

export function invertedInk(role: InkRole, emphasis: Emphasis) {
  return `${role}-inverted-${emphasis}` as const;
}

const whiteInk = (percent: number) => `rgb(255 255 255 / ${percent}%)`;
export type Base = { l: number; c: number; h: number };
export const defaultCurves = { tints: 1, shades: 1 };
type Curves = typeof defaultCurves;
type Curve = keyof Curves;
export const curveRange = { min: 0.01, max: 3, step: 0.01 };
export const defaultInteractions = { hover: 4, selected: 6, disabled: 50 };
export type Interactions = typeof defaultInteractions;
export type Colors = {
  numbering: "tens";
  bases: Record<Hue, Base>;
  greyTint?: "brand";
  interactions?: Interactions;
  curves?: Curves;
  overrides?: Partial<Record<Hue, Partial<Curves>>>;
  ramps: Record<Sentiment, Hue>;
  shades: Partial<Record<Token, Tone>>;
  inverted?: Inverted;
};

// Copy the two reviewed step sets into a new study. Each binding can then
// change independently without coupling a sentiment to Positive or to green.
function initialShades(): Colors["shades"] {
  const neutral = {
    bg: { subtle: "10", normal: "20", strong: "30" },
    text: { subtle: "60", normal: "80", strong: "100" },
    border: { subtle: "20", normal: "30", strong: "90" },
    icon: { subtle: "70", normal: "80", strong: "90" },
  } as const;
  const positive = {
    bg: { subtle: "10", normal: "20", strong: "60" },
    text: { subtle: "60", normal: "70", strong: "90" },
    border: { subtle: "30", normal: "40", strong: "50" },
    icon: { subtle: "60", normal: "70", strong: "90" },
  } as const;
  const shades: Colors["shades"] = {};
  for (const sentiment of sentiments) {
    if (sentiment === "inverted") {
      for (const level of emphases) shades[tokenName("bg", sentiment, level)] = invertedSteps[level];
      continue;
    }
    const steps = sentiment === "neutral" ? neutral : positive;
    for (const app of applications) for (const level of emphases)
      shades[tokenName(app, sentiment, level)] = steps[app][level];
  }
  return shades;
}

export const defaultColors: Colors = {
  numbering: "tens",
  curves: defaultCurves,
  interactions: defaultInteractions,
  bases: {
    grey: { l: 0.6, c: 0, h: 360 },
    green: { l: 0.62, c: 0.15, h: 151 },
    blue: { l: 0.59, c: 0.19, h: 257 },
    yellow: { l: 0.79, c: 0.16, h: 88 },
    red: { l: 0.61, c: 0.21, h: 27 },
    purple: { l: 0.55, c: 0.18, h: 287 },
  },
  ramps: { neutral: "grey", positive: "green", negative: "red", accent: "blue", inverted: "grey", brand: "purple" },
  shades: initialShades(),
};

export const white = "#ffffff";
export const staticColors = { "static-white": white, "static-black": "#000000" };

export function baseFor(colors: Colors, hue: Hue): Base {
  const base = colors.bases[hue];
  return hue === "grey" && colors.greyTint === "brand"
    ? { ...base, h: colors.bases[colors.ramps.brand].h }
    : base;
}

export function interactionValues(settings: Interactions, dark = false) {
  const ink = (percent: number, white: boolean) => white ? whiteInk(percent) : `rgb(0 0 0 / ${percent}%)`;
  return {
    "--overlay-hover": ink(settings.hover, dark),
    "--overlay-selected": ink(settings.selected, dark),
    "--overlay-disabled": ink(settings.disabled, !dark),
  };
}

// Only upgrade the decoded version. Never modify the stored snapshot.
export function upgradeColors(colors: Colors) {
  if (colors.numbering === undefined) {
    for (const [token, old] of Object.entries(colors.shades)) {
      if (typeof old !== "string" || !/^(?:[1-9]|10)$/.test(old)) throw Error("Unknown colour step");
      colors.shades[token as Token] = tones[Number(old) - 1];
    }
    colors.numbering = "tens";
  }
  if (!Object.hasOwn(colors.ramps, "warning") || Object.hasOwn(colors.ramps, "inverted")) return;
  Reflect.deleteProperty(colors.ramps, "warning");
  colors.ramps.inverted = colors.ramps.neutral;
  for (const key of Object.keys(colors.shades))
    if (/^(bg|text|icon|border)-warning-(subtle|normal|strong)$/.test(key)) Reflect.deleteProperty(colors.shades, key);
  const old = colors.inverted as (Inverted & { backgrounds?: { neutral: Tone }; overrides?: Record<string, number> }) | undefined;
  for (const level of emphases)
    colors.shades[tokenName("bg", "inverted", level)] = level === "strong" && old?.backgrounds
      ? old.backgrounds.neutral : invertedSteps[level];
  if (old) {
    const alpha = { ...old.alpha };
    for (const role of inkRoles) for (const level of emphases) {
      const value = old.overrides?.[`${role}-neutral-inverted-${level}`];
      if (value !== undefined) alpha[invertedInk(role, level)] = value;
    }
    colors.inverted = { alpha };
  }
  const states = colors.interactions;
  if (states && "disabledInk" in states && typeof states.disabledInk === "number")
    colors.interactions = { hover: states.hover, selected: states.selected, disabled: 100 - states.disabledInk };
}

export function parseBase(input: string): Base | null {
  try {
    const color = new Color(input.trim()).to("oklch");
    const [l, c, h] = color.coords;
    if (color.alpha !== 1 || l === null || c === null || (c > 0 && h === null) ||
        !(l >= 0 && l <= 1.000001 && c >= 0 && c <= 0.4)) return null;
    return { l: +l.toFixed(5), c: +c.toFixed(5), h: +(((h || 0) % 360 + 360) % 360).toFixed(2) };
  } catch {
    return null;
  }
}

export function addHue(colors: Colors, base: Base) {
  // Give the ramp a stable ID even when the user edits its colour later.
  const names = ["pink", "red", "orange", "yellow", "lime", "green",
    "teal", "cyan", "blue", "blue", "purple", "pink"];
  const stem = base.c < 0.005 ? "grey" : names[Math.round(base.h / 30) % 12];
  let id = stem;
  for (let n = 2; Object.hasOwn(colors.bases, id); n++) id = stem + "-" + n;
  return { id, colors: { ...colors, bases: { ...colors.bases, [id]: base } } };
}

export function removeHue(colors: Colors, id: Hue, replacement?: Hue): Colors {
  const bases = { ...colors.bases };
  delete bases[id];
  const ramps = { ...colors.ramps };
  for (const s of sentiments) {
    if (ramps[s] !== id) continue;
    if (!replacement || !Object.hasOwn(bases, replacement)) throw Error("Choose a replacement ramp");
    ramps[s] = replacement;
  }
  const next = { ...colors, bases, ramps };
  if (id === "grey") delete next.greyTint;
  if (colors.overrides?.[id]) {
    next.overrides = { ...colors.overrides };
    delete next.overrides[id];
    if (!Object.keys(next.overrides).length) delete next.overrides;
  }
  return next;
}

// Match the solid stroke on white, then let the actual surface show through.
export function alphaBorder(solid: string) {
  const rgb = new Color(solid).to("srgb").coords.map(v => v ?? 0);
  const min = Math.min(...rgb);
  const alpha = 1 - min;
  if (alpha >= 1) return solid;
  if (alpha <= 0) return "transparent";
  return "rgb(" + rgb.map(v => Math.round(255 * (v - min) / alpha)).join(" ") + " / " + alpha + ")";
}

// Earlier versions stored only exceptions. Keep their unedited steps intact.
const legacySteps: Record<Application, Record<Emphasis, Tone>> = {
  bg: { subtle: "10", normal: "20", strong: "30" },
  text: { subtle: "80", normal: "90", strong: "100" },
  border: { subtle: "40", normal: "50", strong: "70" },
  icon: { subtle: "70", normal: "80", strong: "90" },
};

export function tokenName(app: Application, sentiment: Sentiment, emphasis: Emphasis): Token {
  return `${app}-${sentiment}-${emphasis}`;
}

export function toneFor(colors: Colors, app: Application, sentiment: Sentiment, emphasis: Emphasis): Tone {
  const assigned = colors.shades[tokenName(app, sentiment, emphasis)];
  if (assigned) return assigned;
  if (sentiment === "inverted") return invertedSteps[emphasis];
  return app === "bg" && sentiment !== "neutral" && emphasis === "strong" ? "70" : legacySteps[app][emphasis];
}

export function oklch({ l, c, h }: Base) {
  return "oklch(" + l + " " + c + " " + h + ")";
}

export function curvesFor(colors: Colors, hue: Hue): Curves {
  return { ...(colors.curves ?? defaultCurves), ...colors.overrides?.[hue] };
}

// Absence means inheritance. An explicit value equal to the global one
// is still an override if the global curve changes later.
export function overrideCurve(colors: Colors, hue: Hue, key: Curve, value?: number): Colors {
  const overrides = { ...colors.overrides };
  const local = { ...overrides[hue] };
  if (value === undefined) delete local[key];
  else local[key] = value;
  if (Object.keys(local).length) overrides[hue] = local;
  else delete overrides[hue];
  const next: Colors = { ...colors, overrides };
  if (!Object.keys(overrides).length) delete next.overrides;
  return next;
}

// Five tints, the base at 60, then four shades. Preserve hue and
// bring chroma into sRGB at each lightness, particularly for yellow.
export function generateRamp(base: Base, curves = defaultCurves) {
  const result = {} as Record<Tone, string>;
  const tint = [0.05, 0.11, 0.2, 0.38, 0.64];
  const shade = [0.76, 0.54, 0.39, 0.23];
  for (const [i, tone] of tones.entries()) {
    // At exponent 1 the original profile is unchanged. Both curves meet at 60.
    const amount = i < 5 ? tint[i] ** curves.tints : i === 5 ? 1 : shade[i - 6] ** curves.shades;
    const l = i < 5 ? 1 - (1 - base.l) * amount : base.l * amount;
    const c = base.c * (i < 5 ? amount : Math.sqrt(amount));
    result[tone] = new Color("oklch", [l, c, base.h])
      .toGamut({ space: "srgb", method: "oklch.c" }).to("srgb")
      .toString({ format: "hex", collapse: false });
  }
  return result;
}

export function resolveColors(colors: Colors) {
  const ramps = {} as Record<Hue, ReturnType<typeof generateRamp>>;
  const tokens = {} as Record<Token, string>;
  const shades: Colors["shades"] = {};
  const css: Record<string, string> = {};
  const values: Record<string, string> = {};
  const inverted = colors.inverted ?? defaultInverted;
  const interactions = colors.interactions ?? defaultInteractions;
  css["--grey-0"] = values["--grey-0"] = white;
  css["--bg-neutral"] = "var(--grey-0)";
  values["--bg-neutral"] = white;
  for (const hue of Object.keys(colors.bases)) {
    const ramp = ramps[hue] = generateRamp(baseFor(colors, hue), curvesFor(colors, hue));
    for (const n of tones) css["--" + hue + "-" + n] = values["--" + hue + "-" + n] = ramp[n];
  }
  for (const sentiment of sentiments) {
    const hue = colors.ramps[sentiment];
    for (const app of applications) for (const emphasis of emphases) {
      const name = tokenName(app, sentiment, emphasis);
      if (sentiment === "inverted" && app !== "bg") {
        const value = whiteInk(inverted.alpha[invertedInk(app, emphasis)]);
        css["--" + name] = values["--" + name] = tokens[name] = value;
        continue;
      }
      const n = toneFor(colors, app, sentiment, emphasis);
      shades[name] = n;
      css["--" + name] = "var(--" + hue + "-" + n + ")";
      values["--" + name] = tokens[name] = ramps[hue][n];
    }
  }
  css["--ring-focus"] = "var(--" + colors.ramps.accent + "-60)";
  values["--ring-focus"] = ramps[colors.ramps.accent]["60"];
  return { ramps, tokens, shades, inverted, interactions, values, css };
}

export function colorCss(colors: ReturnType<typeof resolveColors>) {
  const fixed = Object.entries(staticColors).map(([key, value]) => "  --" + key + ": " + value + ";");
  const lines = Object.entries({ ...colors.css, ...interactionValues(colors.interactions) })
    .map(([key, value]) => "  " + key + ": " + value + ";");
  return ":root {\n" + fixed.join("\n") + '\n}\n[data-theme="light"] {\n' + lines.join("\n") + "\n}\n";
}

const names = new Set<string>(sentiments.flatMap(s => applications.flatMap(a =>
  s === "inverted" && a !== "bg" ? [] : emphases.map(e => tokenName(a,s,e)))));

function validInverted(data: Inverted) {
  return !!data && Object.keys(data).length === 1 && !!data.alpha &&
    Object.keys(data.alpha).length === Object.keys(defaultInverted.alpha).length &&
    Object.entries(data.alpha).every(([id, value]) => Object.hasOwn(defaultInverted.alpha, id) &&
      Number.isInteger(value) && value >= 0 && value <= 100);
}

export function validColors(colors: Colors) {
  const range = (v: number, min: number, max: number) => Number.isFinite(v) && v >= min && v <= max;
  const validCurve = (curve: Partial<Curves>) =>
    !!curve && typeof curve === "object" && !Array.isArray(curve) &&
    Object.entries(curve).every(([key, value]) =>
      Object.hasOwn(defaultCurves, key) && range(value, curveRange.min, curveRange.max));
  return !!colors && colors.numbering === "tens" && !!colors.bases && !!colors.ramps && !!colors.shades &&
    (colors.greyTint === undefined || (colors.greyTint === "brand" && Object.hasOwn(colors.bases, "grey"))) &&
    (colors.interactions === undefined || (!!colors.interactions &&
      Object.keys(colors.interactions).length === Object.keys(defaultInteractions).length &&
      Object.entries(colors.interactions).every(([key, value]) =>
        Object.hasOwn(defaultInteractions, key) && Number.isInteger(value) && range(value, 0, 100)))) &&
    (colors.inverted === undefined || validInverted(colors.inverted)) &&
    typeof colors.bases === "object" && !Array.isArray(colors.bases) &&
    (colors.curves === undefined || (validCurve(colors.curves) && Object.keys(colors.curves).length === 2)) &&
    (colors.overrides === undefined || (!!colors.overrides && typeof colors.overrides === "object" &&
      !Array.isArray(colors.overrides) && Object.entries(colors.overrides).every(([id, curve]) =>
        Object.hasOwn(colors.bases, id) && !!curve && validCurve(curve)))) &&
    !Array.isArray(colors.shades) && typeof colors.shades === "object" &&
    Object.keys(colors.ramps).length === sentiments.length &&
    Object.keys(colors.bases).every(hue => {
      const b = colors.bases[hue];
      return /^[a-z][a-z0-9-]{0,31}$/.test(hue) && !Object.hasOwn(Object.prototype, hue) &&
        !!b && range(b.l, 0, 1) && range(b.c, 0, 0.4) && range(b.h, 0, 360);
    }) && sentiments.every(s => typeof colors.ramps[s] === "string" && Object.hasOwn(colors.bases, colors.ramps[s])) &&
    Object.entries(colors.shades).every(([key, tone]) => names.has(key) && tones.includes(tone));
}
