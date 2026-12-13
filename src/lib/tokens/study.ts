import Color from "colorjs.io";
import { periwinkle, starterPalettes } from "../brand";
import { compositeColor, contrastRatio } from "../color-foundations";

export const alternates = {
  ss01: ["Single-storey a", "a"],
  ss02: ["Curled l", "l"],
  ss03: ["Rounded dots", "i!"],
  ss04: ["Spurless G", "G"],
  ss05: ["Straight leg", "R"],
  ss06: ["Alternate J", "J"],
  ss07: ["Alternate y", "y"],
  ss08: ["Arcless t", "t"],
  ss09: ["Asterisk", "*"],
  ss10: ["No terminal", "u"],
  ss11: ["Serif I", "I"],
  ss12: ["Bulgarian", "Дд"],
  cv01: ["Filled squares", "12"],
  cv02: ["Open squares", "12"],
  cv03: ["Filled circles", "12"],
  cv04: ["Open circles", "12"],
  cv05: ["Spurred a", "a"],
};
export type Feature = keyof typeof alternates;
export const defaultFeatures: Feature[] = ["ss02"];
export function toggleFeature(active: Feature[], tag: Feature) {
  if (active.includes(tag)) return active.filter(item => item !== tag);
  const numeral = (item: Feature) => /^cv0[1-4]$/.test(item);
  return [...active.filter(item => !numeral(tag) || !numeral(item)), tag];
}
export function featureSettings(active = defaultFeatures) {
  return Object.keys(alternates).map(tag =>
    `"${tag}" ${active.includes(tag as Feature) ? 1 : 0}`).join(", ");
}

export const accents = { Periwinkle: periwinkle };
export const neutralAccent = "oklch(29% 0 0)";
export const studyPresets = { Neutral: neutralAccent, ...accents };
export const initialStudy = { accent: periwinkle, separation: 7, divider: 18 };
export const buttonDefaults = {
  start: starterPalettes.brand[600], end: starterPalettes.brand[700], angle: 180,
  stroke: starterPalettes.brand[800], width: 1, edge: 2,
  inset: "#ffffff42", insetY: 2, insetBlur: 1,
  shadow: new Color(periwinkle).set("alpha", 0.48).toString(), x: 0, y: 6, blur: 12, spread: -4, glow: 36,
  hover: 96, saturation: 118, travel: 2, press: 34,
};
export type ButtonFinish = typeof buttonDefaults;

// Only replace retired defaults in the working draft, not named directions.
export function adoptPeriwinkle(study: Study): Study {
  const retired = ["#6321f2", "#7f5eff", "#b344d6", "#5a47d7", "#ff632e", "#add18a",
    "oklch(48% 0.155 293)", "oklch(47% 0.155 275)", "oklch(46% 0.125 315)"];
  const next = { ...study };
  if (retired.includes(next.accent)) next.accent = periwinkle;
  if (next.darkAccent && ["#8c70ff", "#997fff", "#cf75ef"].includes(next.darkAccent)) delete next.darkAccent;
  if (next.button) {
    const button = { ...next.button };
    if (button.start === "#7343fa") delete button.start;
    if (button.end === "#672af4") delete button.end;
    if (button.stroke === "#4921ad") delete button.stroke;
    if (button.shadow === "#6321f27a") delete button.shadow;
    next.button = button;
  }
  return next;
}
export type Study = typeof initialStudy & {
  features?: Feature[];
  button?: Partial<ButtonFinish>;
  finish?: "Flat" | "Dimensional";
  darkAccent?: string;
  tint?: number;
  font?: string;
  leading?: number;
  tracking?: number;
  measure?: number;
  weight?: number;
  layout?: "Essay" | "Drafting" | "Index";
  passage?: string;
  titleFont?: string;
  bodyFont?: string;
  titleSize?: number;
  bodySize?: number;
  specimen?: string;
  lightness?: number;
  darkness?: number;
  matched?: boolean;
  target?: number;
};

const darkPairs: Record<string, string> = {
  [neutralAccent]: "oklch(89% 0 0)",
  [periwinkle]: starterPalettes.brand[400],
};

export function studyAccent(dark: boolean, study: Study) {
  const value = dark ? study.darkAccent ?? darkPairs[study.accent] ?? study.accent : study.accent;
  const [l, c, h] = new Color(value).to("oklch").coords;
  return {
    value,
    channels: [Math.round((l ?? 0) * 100), Number((c ?? 0).toFixed(3)), Math.round(h ?? 0)],
    hex: new Color(value).to("srgb").toGamut({ method: "oklch.c" }).toString({ format: "hex" }),
  };
}

export function studyLc(text: string, fill: string) {
  return new Color(fill).contrast(new Color(text), "APCA");
}

// Experimental local roles. Recompute each ink against the actual opaque fill.
function neutral(level: number, hue: number, strength: number) {
  // Taper the chroma near paper white and black to keep the brand hue in gamut.
  const chroma =
    (Math.min(0.04, level * 0.18, (1 - level) * 0.34) * strength) / 100;
  return new Color("oklch", [level, chroma, hue])
    .to("srgb")
    .toGamut({ method: "oklch.c" });
}

export function studyRoles(fill: string, divider: number, target?: number) {
  const background = new Color(fill).to("oklch");
  const darkInk = contrastRatio("black", fill) > contrastRatio("white", fill);
  const ink = neutral(
    darkInk ? 0.17 : 0.99,
    background.coords[2] || 0,
    Math.min(35, (background.coords[1] ?? 0) * 1800),
  )
    .coords.map((c) => (c ?? 0) * 255)
    .join(" ");
  const blend = (amount: number) =>
    compositeColor(`rgb(${ink} / ${amount}%)`, fill);
  // Search the composited result so each background can use a different opacity.
  if (target !== undefined) {
    let low = 0,
      high = 100;
    for (let i = 0; i < 10; i++) {
      const mid = (low + high) / 2;
      if (contrastRatio(blend(mid), fill) < target) low = mid;
      else high = mid;
    }
    divider = high;
  }
  return {
    opacity: divider,
    strong: blend(96),
    normal: blend(81),
    subtle: blend(70),
    line: blend(divider),
  };
}

export function studyFills(dark: boolean, study: Study) {
  const level = (dark ? (study.darkness ?? 31) : (study.lightness ?? 98)) / 100;
  const { channels: [, chroma, hue], hex } = studyAccent(dark, study);
  const tone = (l: number) =>
    neutral(l, hue, chroma === 0 ? 0 : (study.tint ?? 25)).toString({ format: "hex" });
  const normal = tone(level);
  const subtle = tone(level - study.separation * (dark ? 0.007 : 0.005));
  return { normal, subtle, brand: hex };
}
