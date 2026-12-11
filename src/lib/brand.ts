import Color from "colorjs.io";

export const colorSteps = [0, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950, 1000] as const;
export type ColorStep = (typeof colorSteps)[number];
export type Palette = Record<ColorStep, string>;
export type BrandPalettes = { neutral: Palette; brand: Palette };
export const baseFont = 'var(--font-aileron), Arial, ui-sans-serif, system-ui, sans-serif';

export function colorValue(lightness: number, chroma: number, hue: number) {
  const color = new Color("oklch", [lightness, chroma, hue])
    .toGamut({ space: "srgb", method: "oklch.c" })
    .to("oklch");
  return `oklch(${color.coords.map((value) => typeof value === "number" && Number.isFinite(value) ? Number(value.toFixed(6)) : 0).join(" ")})`;
}

const accent = new Color("#5A47D7").to("oklch");
export const typographyDefaults = { bodyWeight: 400, headingWeight: 500, labelWeight: 500 };
export const accentCoordinates = accent.coords as [number, number, number];

export function createPalettes(darkestHex = "#18161E"): BrandPalettes {
  const darkest = new Color(darkestHex).to("oklch").coords.map((value) => value ?? 0);
  const neutral = {} as Palette;
  const brand = {} as Palette;
  for (const step of colorSteps) {
    const amount = step / 1000;
    const l = 1 - (1 - darkest[0]) * amount;
    neutral[step] = colorValue(l, darkest[1] * amount, Number.isFinite(darkest[2]) ? darkest[2] : 0);
    // Anchor the ramp at brand.600 without reversing adjacent lightness steps.
    const brandL = step <= 600
      ? 1 - (1 - accentCoordinates[0]) * step / 600
      : accentCoordinates[0] - (accentCoordinates[0] - darkest[0]) * (step - 600) / 400;
    const c = accentCoordinates[1] * Math.min(1, Math.sin(Math.PI * brandL) * 1.15);
    brand[step] = step === 1000 ? neutral[1000] : step === 600 ? colorValue(...accentCoordinates) : colorValue(brandL, c, accentCoordinates[2]);
  }
  return { neutral, brand };
}

export const starterPalettes = createPalettes();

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
