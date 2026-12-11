import Color from "colorjs.io";
import { colorSteps, colorValue, starterPalettes, type ColorStep, type Palette } from "@/lib/brand";

export const physicalFamilies = ["grey", "purple", "red", "green", "amber"] as const;
export type PhysicalFamily = typeof physicalFamilies[number];
export const sentiments = ["neutral", "brand", "negative", "positive", "warning"] as const;
export type Sentiment = typeof sentiments[number];
export const defaultSentiments: Record<Sentiment, PhysicalFamily> = { neutral: "grey", brand: "purple", negative: "red", positive: "green", warning: "amber" };

// Nonlinear lightness gives pale surfaces more separation from saturated actions.
const greyLightness = [1, 0.985, 0.962, 0.925, 0.87, 0.707, 0.552, 0.446, 0.37, 0.28, 0.242, 0.22, 0.206225];
const chromaProfile = [0, 0.08, 0.16, 0.32, 0.54, 0.8, 1.04, 1, 0.86, 0.68, 0.5, 0.35, 0.22];
const anchors: Record<Exclude<PhysicalFamily, "grey">, string> = { purple: "#5A47D7", red: "#D92D20", green: "#078647", amber: "#CA8504" };

export function physicalRamp(family: PhysicalFamily): Palette {
  const ramp = {} as Palette;
  if (family === "grey") {
    colorSteps.forEach((step, index) => { ramp[step] = step === 1000 ? starterPalettes.neutral[1000] : colorValue(greyLightness[index], 0.015956 * step / 1000, 296.430949); });
    return ramp;
  }
  const [baseL, baseC, hue] = new Color(anchors[family]).to("oklch").coords as [number, number, number];
  const lightness = [1, 0.978, 0.95, 0.9, 0.83, 0.73, (0.73 + baseL) / 2, baseL, baseL * 0.82, baseL * 0.67, baseL * 0.54, baseL * 0.44, baseL * 0.36];
  colorSteps.forEach((step, index) => { ramp[step] = colorValue(lightness[index], baseC * chromaProfile[index], hue); });
  return ramp;
}

export const physicalRamps = Object.fromEntries(physicalFamilies.map((family) => [family, physicalRamp(family)])) as Record<PhysicalFamily, Palette>;
export function colorValueWithAlpha(lightness: number, chroma: number, hue: number, alpha: number) {
  const color = new Color(colorValue(lightness, chroma, hue));
  color.alpha = Math.max(0, Math.min(1, alpha));
  return color.toString({ format: "oklch", precision: 6 });
}
export function sameColor(left: string | number, right: string | number) {
  try { return new Color(String(left)).to("srgb").toString({ format: "hex" }) === new Color(String(right)).to("srgb").toString({ format: "hex" }); }
  catch { return false; }
}
export function compositeColor(foreground: string, background: string) {
  const fg = new Color(foreground).to("srgb");
  const bg = new Color(background).to("srgb");
  const alpha = fg.alpha + bg.alpha * (1 - fg.alpha);
  const coords = fg.coords.map((channel, index) => alpha === 0 ? 0 : ((channel ?? 0) * fg.alpha + (bg.coords[index] ?? 0) * bg.alpha * (1 - fg.alpha)) / alpha) as [number, number, number];
  return new Color("srgb", coords, alpha).toString({ format: "color" });
}
export function contrastRatio(foreground: string, background: string, canvas = "#fff") {
  const bg = compositeColor(background, canvas);
  return new Color(compositeColor(foreground, bg)).contrast(new Color(bg), "WCAG21");
}
export type PhysicalStop = { family: PhysicalFamily; step: ColorStep };
