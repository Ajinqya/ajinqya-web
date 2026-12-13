import Color from "colorjs.io";

export const colorSteps = [0, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950, 1000] as const;
export type ColorStep = (typeof colorSteps)[number];
export type Palette = Record<ColorStep, string>;
export type BrandPalettes = { neutral: Palette; brand: Palette };
export const baseFamily = "Overused Grotesk";
export const baseFont = `"${baseFamily}", Arial, ui-sans-serif, system-ui, sans-serif`;

export function colorValue(lightness: number, chroma: number, hue: number) {
  const color = new Color("oklch", [lightness, chroma, hue])
    .toGamut({ space: "srgb", method: "oklch.c" })
    .to("oklch");
  return `oklch(${color.coords.map((value) => typeof value === "number" && Number.isFinite(value) ? Number(value.toFixed(6)) : 0).join(" ")})`;
}

export const periwinkle = "oklch(66% 0.18 287)";
const accent = new Color(periwinkle);
export const typographyDefaults = { bodyWeight: 400, headingWeight: 500, labelWeight: 500 };
export const accentCoordinates = accent.coords as [number, number, number];

export function createPalettes(darkestHex = "#18161E"): BrandPalettes {
  const darkest = new Color(darkestHex).to("oklch").coords.map((value) => value ?? 0);
  const neutral = {} as Palette;
  const brand = {} as Palette;
  const [baseL, baseC, hue] = accentCoordinates;
  const greyLevels = [1, .985, .962, .925, .87, .707, .552, .446, .37, .28, .242, .22, darkest[0]];
  const levels = [1, .978, .95, .9, .83, .75, baseL, baseL - .11, .48, .41, .34, .28, .22];
  const chroma = [0, .08, .16, .32, .54, .8, 1, 1, .92, .78, .62, .48, .32];
  colorSteps.forEach((step, i) => {
    const amount = step / 1000;
    const l = greyLevels[i];
    neutral[step] = colorValue(l, darkest[1] * amount, Number.isFinite(darkest[2]) ? darkest[2] : 0);
    brand[step] = colorValue(levels[i], baseC * chroma[i], hue);
  });
  return { neutral, brand };
}

export const starterPalettes = createPalettes();

// Reconstruct the old palette for a one-time, stop-by-stop draft migration.
export function adoptBrandRamp(previous: Palette) {
  const [l, c, h] = new Color("#5a47d7").to("oklch").coords as number[];
  const darkest = new Color("#18161e").to("oklch").coords[0]!;
  const next = { ...previous };
  for (const step of colorSteps) {
    const level = step <= 600 ? 1 - (1 - l) * step / 600 : l - (l - darkest) * (step - 600) / 400;
    const old = step === 1000 ? starterPalettes.neutral[1000] :
      colorValue(level, c * Math.min(1, Math.sin(Math.PI * level) * 1.15), h);
    if (previous[step] === old || (step === 600 && previous[step].toLowerCase() === "#5a47d7")) {
      next[step] = starterPalettes.brand[step];
    }
  }
  return next;
}

export function semanticColors(palettes: BrandPalettes, dark = false) {
  const n = palettes.neutral;
  const b = palettes.brand;
  const background = dark ? n[1000] : n[0];
  const foreground = dark ? n[0] : n[1000];
  const surface = dark ? n[950] : n[50];
  const muted = dark ? n[900] : n[100];
  const border = dark ? n[700] : n[200];
  const action = dark ? b[300] : b[600];
  return {
    surfaceInverse: foreground, textInverse: background,
    background, foreground, card: surface, cardForeground: foreground,
    popover: surface, popoverForeground: foreground,
    primary: action, primaryForeground: dark ? n[1000] : n[0],
    secondary: muted, secondaryForeground: foreground,
    muted, mutedForeground: dark ? n[300] : n[600],
    accent: action, accentForeground: dark ? n[1000] : n[0],
    border, input: border, ring: action, rule: border,
    destructive: "oklch(0.52 0.19 28)", destructiveForeground: n[0],
  };
}

export function paletteCss(palettes: BrandPalettes) {
  return Object.entries(palettes).flatMap(([name, ramp]) =>
    colorSteps.map((step) => `  --color-${name}-${step}: ${ramp[step]};`),
  ).join("\n");
}

export function brandCss() {
  const roles = (dark: boolean) => Object.entries(semanticColors(starterPalettes, dark))
    .map(([key, value]) => `--${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${value};`).join("\n");
  return `:root { ${paletteCss(starterPalettes)} ${roles(false)} --font-sans: ${baseFont}; --font-serif: ${baseFont};
    --text-primary: var(--foreground); --text-secondary: var(--muted-foreground); --text-accent: var(--accent); --text-on-action: var(--primary-foreground);
    --font-weight-body: ${typographyDefaults.bodyWeight}; --font-weight-heading: ${typographyDefaults.headingWeight}; --font-weight-label: ${typographyDefaults.labelWeight};
    --space-unit: 4px; --layout-gutter: 32px; --layout-max-width: 1160px; --icon-size-sm: 16px; --icon-size-md: 20px; --icon-size-lg: 24px;
  } .dark { ${roles(true)} }`;
}
