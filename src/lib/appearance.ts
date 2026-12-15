import Color from "colorjs.io";
import { colorValue } from "./brand";
import { contrastRatio } from "./color-foundations";

export type Appearance = {
  mode: "system" | "light" | "dark";
  hue: number;
  tint: number;
  contrast: number;
  accent: string;
  intensity: number;
};

export const defaults: Appearance = {
  mode: "dark",
  hue: 285,
  tint: 0,
  contrast: 50,
  accent: "",
  intensity: 80,
};

export function normalize(input?: Partial<Appearance> | null): Appearance {
  const range = (key: "hue" | "tint" | "contrast" | "intensity", max = 100) => {
    const n = input?.[key];
    return typeof n === "number" && Number.isFinite(n)
      ? Math.max(0, Math.min(max, n))
      : defaults[key];
  };
  return {
    mode:
      input?.mode === "system" || input?.mode === "light" ? input.mode : "dark",
    hue: range("hue", 360),
    tint: range("tint"),
    contrast: range("contrast"),
    accent:
      typeof input?.accent === "string" &&
      (input.accent === "brand" || /^#[0-9a-f]{6}$/i.test(input.accent))
        ? input.accent
        : "",
    intensity: range("intensity"),
  };
}

export function appearanceVariables(
  a: Appearance,
  dark: boolean,
  brand = "#9484ec",
) {
  const contrast = (a.contrast - 50) / 50;
  const neutral = (night: number, day: number, boost = 0) => {
    const l = dark ? night + boost * contrast : day - boost * contrast;
    return colorValue(
      l,
      a.tint * 0.00055 * Math.min(1, l * 4, (1 - l) * 6),
      a.hue,
    );
  };
  const strength = a.accent ? a.intensity / 100 : 0;
  const target = a.accent === "brand" ? brand : a.accent;
  const accent = new Color(target || "#808080").to("oklch");
  const mix = (base: string, target: string, amount = strength) =>
    new Color(base)
      .range(target, { space: "oklab" })(amount)
      .to("srgb")
      .toString({ format: "hex" });
  const ink = neutral(0.945, 0.215, 0.035);
  const hover = neutral(0.26, 0.922, 0.019);
  const selected = mix(hover, target || hover, strength * 0.12);
  const action = mix(ink, target || ink);
  const onAction =
    contrastRatio(action, "#fff") > contrastRatio(action, "#000")
      ? "#fff"
      : "#000";
  const focus = mix(
    neutral(0.78, 0.4),
    colorValue(dark ? 0.8 : 0.43, accent.c ?? 0, accent.h || 0),
  );
  return {
    "--canvas": neutral(0.178, 0.994),
    "--rail": neutral(0.188, 0.972),
    "--background": neutral(0.195, 0.985),
    "--raised": neutral(0.222, 0.952),
    "--foreground": ink,
    "--body": neutral(0.88, 0.31, 0.045),
    "--secondary-ink": neutral(0.77, 0.407, 0.067),
    "--dim": neutral(0.71, 0.45, 0.048),
    "--line": neutral(0.28, 0.883, 0.06),
    "--border": neutral(0.34, 0.803, 0.095),
    "--hover": hover,
    "--selected": selected,
    "--ring": focus,
    "--primary": action,
    "--primary-foreground": onAction,
    "--primary-hover": mix(action, onAction === "#fff" ? "#000" : "#fff", 0.12),
  };
}

export type SavedTheme = {
  id: string;
  name: string;
  value: Appearance;
  rationale?: string;
};
export type Library = { active: string; themes: SavedTheme[] };

export const builtins: SavedTheme[] = [
  { id: "graphite", name: "Graphite", value: defaults },
  {
    id: "paper",
    name: "Paper",
    value: { ...defaults, mode: "light", hue: 82, tint: 42 },
  },
  {
    id: "auto",
    name: "Periwinkle",
    value: { ...defaults, mode: "system", accent: "brand", tint: 40 },
  },
];

export function themeLibrary(
  raw: string | null,
  oldAppearance: string | null,
  directions: string | null,
): Library {
  function parse(text: string | null) {
    try {
      return JSON.parse(text ?? "null");
    } catch {
      return null;
    }
  }
  const saved = parse(raw);
  const themes = [...builtins];
  if (Array.isArray(saved?.themes)) {
    for (const item of saved.themes) {
      if (
        typeof item?.id === "string" &&
        typeof item.name === "string" &&
        !themes.some((t) => t.id === item.id)
      )
        themes.push({ ...item, value: normalize(item.value) });
    }
    return {
      themes,
      active: themes.find((t) => t.id === saved.active)?.id ?? themes[0].id,
    };
  }
  const presets = parse(directions)?.presets;
  if (Array.isArray(presets)) {
    for (const preset of presets) {
      if (!preset?.tokens?.appearance || typeof preset.name !== "string")
        continue;
      themes.push({
        id: "legacy-" + themes.length,
        name: preset.name,
        value: normalize(preset.tokens.appearance),
        rationale: preset.rationale,
      });
    }
  }
  // Seed an editable theme only when creating a library, never on restore.
  if (!themes.some((t) => t.name === "Brown"))
    themes.push({
      id: "brown",
      name: "Brown",
      value: { ...defaults, hue: 81, tint: 21, contrast: 13 },
    });
  const value = normalize(parse(oldAppearance));
  const match = themes.find(
    (t) => JSON.stringify(t.value) === JSON.stringify(value),
  );
  if (match) return { themes, active: match.id };
  themes.push({ id: "previous", name: "My appearance", value });
  return { themes, active: "previous" };
}
