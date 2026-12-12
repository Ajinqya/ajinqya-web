import Color from "colorjs.io";
import { compositeColor, contrastRatio } from "../color-foundations";

export const initialStudy = { accent: "#ff632e", separation: 7, divider: 18 };
export type Study = typeof initialStudy & {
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

export const accents = {
  Ember: initialStudy.accent,
  Violet: "#5a47d7",
  Moss: "#add18a",
};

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
  const hue = new Color(study.accent).to("oklch").coords[2];
  const tone = (l: number) =>
    neutral(l, hue ?? 0, hue == null ? 0 : (study.tint ?? 50)).toString({ format: "hex" });
  const normal = tone(level);
  const subtle = tone(level - study.separation * (dark ? 0.007 : 0.005));
  return { normal, subtle, brand: study.accent };
}
