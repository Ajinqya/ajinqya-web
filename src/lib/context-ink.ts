import Color from "colorjs.io";
import { compositeColor, contrastRatio } from "./color-foundations";

export const strategies = ["Fixed", "Alpha", "Context"] as const;
export const inkRoles = ["strong", "normal", "subtle", "line"] as const;
type InkRole = typeof inkRoles[number];
export type Strategy = typeof strategies[number];

// Experimental bands, not accessibility thresholds. Favor the page ink within each band.
const bands: Record<InkRole, [number, number]> = {
  strong: [12, 18], normal: [7, 10], subtle: [4.5, 6], line: [1.2, 1.6],
};
const opacity = { strong: .96, normal: .81, subtle: .70, line: .15 };

export function resolveInk(fill: string, page: string, endpoints: string[], strategy: Strategy, minimum = 0) {
  const best = (bg: string) => endpoints.reduce((a, b) =>
    contrastRatio(a, bg) >= contrastRatio(b, bg) ? a : b);
  const pageInk = best(page);
  const localInk = strategy === "Context" ? best(fill) : pageInk;
  const base = strategy === "Fixed" ? page : fill;
  const channel = new Color(localInk).to("srgb");
  const blend = (alpha: number) => {
    channel.alpha = alpha;
    return compositeColor(channel.toString({ format: "color" }), base);
  };
  const available = contrastRatio(localInk, fill);
  const resolve = (role: InkRole) => {
    const [lower, max] = bands[role];
    const min = role === "strong" ? Math.max(lower, minimum) : lower;
    let value = blend(opacity[role]);
    const ratio = contrastRatio(value, fill);
    if (strategy === "Context" && (ratio < min || ratio > max)) {
      if (available <= min) value = localInk;
      else {
        const target = ratio < min ? min : max;
        let low = 0, high = 1;
        for (let i = 0; i < 12; i++) {
          const mid = (low + high) / 2;
          if (contrastRatio(blend(mid), fill) < target) low = mid;
          else high = mid;
        }
        value = blend(ratio < min ? high : low);
      }
    }
    const contrast = contrastRatio(value, fill);
    return { value, contrast, limited: contrast < min };
  };
  return { strong: resolve("strong"), normal: resolve("normal"), subtle: resolve("subtle"), line: resolve("line") };
}

export type Polarity = "Auto" | "Light" | "Dark";

function tone(l: number, c: number, h: number) {
  return new Color("oklch", [l, c, h]).to("srgb").toGamut({ method: "oklch.c" })
    .toString({ format: "color", precision: 7 });
}

function tintedInk(endpoint: string, light: boolean, hue: number, amount: number) {
  if (!amount) return endpoint;
  const tinted = tone(light ? .964 : .155, light ? .025 : .052, hue);
  return new Color(endpoint).mix(tinted, amount, { space: "oklab" })
    .to("srgb").toGamut({ method: "oklch.c" }).toString({ format: "color", precision: 7 });
}

// Borrow the fill hue only as far as the available text contrast allows.
export function harmonise(fill: string, page: string, endpoints: string[], tint: number, minimum = 4.55) {
  const [light, dark] = endpoints;
  const [, chroma, hue] = new Color(fill).to("oklch").coords;
  const lightInk = contrastRatio(light, fill) >= contrastRatio(dark, fill);
  const original = lightInk ? light : dark;
  const floor = Math.min(minimum, contrastRatio(original, fill));
  const strength = tint * Math.min(1, (chroma ?? 0) / .12);
  if (!strength || !Number.isFinite(hue)) return resolveInk(fill, page, endpoints, "Context", minimum);

  let ink = original;
  let low = 0, high = strength;
  for (let i = 0; i < 10; i++) {
    const amount = i === 0 ? high : (low + high) / 2;
    const candidate = tintedInk(original, lightInk, hue!, amount);
    if (contrastRatio(candidate, fill) >= floor) {
      ink = candidate;
      low = amount;
      if (amount === high) break;
    } else high = amount;
  }
  return resolveInk(fill, page, [ink], "Context", minimum);
}

// Find the nearest usable lightness for each polarity, retaining hue in gamut.
export function optimiseFill(fill: string, endpoints: string[], target: number, preference: Polarity, tint = 0) {
  const [l, c, h] = new Color(fill).to("oklch").coords;
  const candidates = endpoints.map((endpoint, index) => {
    const ratio = (value: string) => {
      const [, chroma, hue] = new Color(value).to("oklch").coords;
      const ink = tintedInk(endpoint, index === 0, hue || 0, tint * Math.min(1, (chroma ?? 0) / .12));
      return contrastRatio(ink, value);
    };
    let near = l!, far = index === 0 ? 0 : 1;
    const at = (level: number) => tone(level, c ?? 0, h || 0);
    if (ratio(fill) >= target) return { value: fill, distance: 0 };
    if (ratio(at(far)) < target) return { value: fill, distance: Infinity };
    for (let i = 0; i < 14; i++) {
      const mid = (near + far) / 2;
      if (ratio(at(mid)) >= target) far = mid;
      else near = mid;
    }
    return { value: at(far), distance: Math.abs(far - l!) };
  });
  const nearest = candidates[0].distance <= candidates[1].distance ? candidates[0] : candidates[1];
  const choice = preference === "Auto" ? nearest : candidates[preference === "Light" ? 0 : 1];
  return Number.isFinite(choice.distance) ? choice.value : nearest.value;
}
