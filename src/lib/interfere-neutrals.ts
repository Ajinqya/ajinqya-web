// Observed at https://design.interfere.com/colors/ on 2026-10-17.
// Radix neutral scales; license: public/licenses/radix-colors.txt.
export type NeutralScale = { mode: "light" | "dark"; step: number; alpha: boolean };
const solid = {
  light: [.988, .975, .939, .908, .88, .849, .807, .732, .553, .512, .392, .125],
  dark: [.067, .098, .135, .163, .192, .228, .283, .375, .431, .484, .706, .933],
};
const alpha = {
  light: [.012, .024, .063, .09, .122, .153, .192, .267, .447, .486, .608, .875],
  dark: [0, .034, .071, .105, .134, .172, .231, .332, .391, .445, .685, .929],
};
export const neutralId = (mode: "light" | "dark", step: number, alpha = false) => `grey-${mode}-${alpha ? "a" : ""}${step}`;
export const interfereNeutralDefinitions = (["light", "dark"] as const).flatMap((mode) => [false, true].flatMap((isAlpha) => Array.from({ length: 12 }, (_, index) => {
  const value = solid[mode][index];
  const channel = mode === "light" || index === 0 ? 0 : 1;
  const id = neutralId(mode, index + 1, isAlpha);
  return { id, name: id, kind: "color" as const, neutralScale: { mode, step: index + 1, alpha: isAlpha }, value: isAlpha ? `color(display-p3 ${channel} ${channel} ${channel} / ${alpha[mode][index]})` : `color(display-p3 ${value} ${value} ${value})` };
})));
export const staticColorDefinitions = [
  { id: "white-static", name: "white-static", kind: "color" as const, value: "#fff" },
  { id: "black-static", name: "black-static", kind: "color" as const, value: "#000" },
  { id: "neutral-shell-light", name: "neutral-shell-light", kind: "color" as const, value: "oklch(97.3% 0 0)" },
  { id: "neutral-page-dark", name: "neutral-page-dark", kind: "color" as const, value: "oklch(15% 0 0)" },
  { id: "neutral-raised-dark", name: "neutral-raised-dark", kind: "color" as const, value: "oklch(25.2% 0 0)" },
  { id: "black-alpha-5", name: "black-alpha-5", kind: "color" as const, value: "color(display-p3 0 0 0 / .05)" },
  { id: "black-alpha-40", name: "black-alpha-40", kind: "color" as const, value: "color(display-p3 0 0 0 / .4)" },
];
const pair = (light: string, dark: string) => ({ light, dark });
const greyPair = (step: number, alpha = false) => pair(neutralId("light", step, alpha), neutralId("dark", step, alpha));
export const interfereNeutralBindings: Record<string, { light: string; dark: string }> = {
  background: pair("white-static", "neutral-page-dark"),
  "bg-shell": pair("neutral-shell-light", "black-static"),
  card: pair("white-static", neutralId("dark", 1)),
  popover: pair("white-static", "neutral-raised-dark"),
  "bg-neutral-selected": pair("white-static", "neutral-raised-dark"),
  "bg-sunken": pair("black-alpha-5", "black-alpha-40"),
  foreground: greyPair(12, true), cardForeground: greyPair(12, true), popoverForeground: greyPair(12, true),
  mutedForeground: greyPair(11, true), secondaryForeground: greyPair(12, true),
  secondary: greyPair(3, true), "bg-control-hover": greyPair(4, true), "bg-control-pressed": greyPair(5, true),
  muted: greyPair(2, true), border: greyPair(3, true), input: greyPair(6, true), rule: greyPair(2, true),
  surfaceInverse: pair("black-static", "white-static"), textInverse: pair("white-static", "black-static"),
  "bg-neutral-weakest": greyPair(2), "icon-neutral-strong": greyPair(12, true),
};

// Solid planes use the same editable ramp. Alpha roles composite on the local plane.
export const neutralBindings: typeof interfereNeutralBindings = {
  ...interfereNeutralBindings,
  surfaceInverse: pair("neutral-1000", "neutral-0"), textInverse: pair("neutral-0", "neutral-1000"),
  muted: pair("neutral-100", "neutral-900"),
  background: pair("neutral-0", "neutral-1000"),
  "bg-shell": pair("neutral-100", "neutral-1000"),
  card: pair("neutral-0", "neutral-950"),
  popover: pair("neutral-0", "neutral-800"),
  "bg-neutral-selected": pair("neutral-0", "neutral-800"),
  "bg-neutral-weakest": pair("neutral-50", "neutral-900"),
  "bg-sunken": greyPair(3, true),
  border: greyPair(5, true), rule: greyPair(3, true), input: greyPair(8, true),
};
