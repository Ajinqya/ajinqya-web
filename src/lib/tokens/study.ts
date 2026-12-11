import Color from "colorjs.io";
import { compositeColor, contrastRatio } from "../color-foundations";

export const initialStudy = { accent: "#ff632e", separation: 7, divider: 18 };
export type Study = typeof initialStudy & {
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
export function studyRoles(fill: string, divider: number, target?: number) {
  const ink =
    contrastRatio("black", fill) > contrastRatio("white", fill)
      ? "16 16 17"
      : "255 252 241";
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
  const level = dark ? study.darkness : study.lightness;
  const normal =
    level === undefined
      ? dark
        ? "#30302e"
        : "#ffffff"
      : new Color("oklch", [level / 100, dark ? 0.0035 : 0, 107])
          .to("srgb")
          .toGamut()
          .toString({ format: "hex" });
  const subtle = compositeColor(
    `rgb(${dark ? "0 0 0" : "64 55 40"} / ${study.separation * (dark ? 4 : 1)}%)`,
    normal,
  );
  return { normal, subtle, brand: study.accent };
}
