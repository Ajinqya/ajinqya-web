// Only migrate shipped names. Custom names belong to the saved direction.
export const previousColorNames: Record<string, string> = {
  surfaceInverse: "bg-inverse", textInverse: "text-on-inverse", background: "bg-page", "bg-shell": "bg-app-frame", popover: "bg-raised",
  popoverForeground: "text-on-raised", "bg-sunken": "bg-sunken", foreground: "text-default",
  mutedForeground: "text-muted", border: "border-default", "icon-neutral-strong": "icon-default",
};

// Public vocabulary. Stable IDs remain compatible with saved directions and shadcn.
export const semanticColorNames: Record<string, string> = {
  background: "bg-neutral-normal", "bg-shell": "bg-surface-subtle", card: "bg-surface", popover: "bg-overlay", "bg-sunken": "bg-neutral-group",
  surfaceInverse: "bg-neutral-strong", foreground: "text-normal", mutedForeground: "text-subtle", textInverse: "text-on-neutral-strong",
  cardForeground: "text-on-surface", popoverForeground: "text-on-overlay",
  primary: "bg-brand-strong", primaryForeground: "text-on-brand", primaryHover: "bg-brand-strong-hover", primaryPressed: "bg-brand-strong-pressed",
  secondary: "bg-neutral-interactive", secondaryForeground: "text-on-neutral-interactive",
  "bg-control-hover": "bg-neutral-interactive-hover", "bg-control-pressed": "bg-neutral-interactive-pressed",
  muted: "bg-neutral-subtle", accent: "bg-brand-highlight", accentForeground: "text-on-brand-highlight",
  border: "border-normal", rule: "border-subtle", input: "border-input", ring: "ring-focus",
  destructive: "bg-negative-strong", destructiveForeground: "text-on-negative", destructiveHover: "bg-negative-strong-hover", destructivePressed: "bg-negative-strong-pressed",
  "bg-neutral-weakest": "bg-neutral-tint", "border-neutral-weak": "border-neutral-subtle", "icon-neutral-strong": "icon-normal",
};
for (const sentiment of ["brand", "positive", "negative", "warning"]) {
  semanticColorNames[`bg-${sentiment}-weakest`] = `bg-${sentiment}-subtle`;
  semanticColorNames[`text-${sentiment}-strong`] = `text-${sentiment}`;
  semanticColorNames[`icon-${sentiment}-strong`] = `icon-${sentiment}`;
  semanticColorNames[`border-${sentiment}-weak`] = `border-${sentiment}-subtle`;
}

// Component consumers inherit an emphasis; they are not additional color choices.
export const neutralConsumers: Record<string, string> = {
  "bg-shell": "muted", "bg-sunken": "muted", "bg-neutral-weakest": "muted",
  card: "background", popover: "background",
  cardForeground: "foreground", popoverForeground: "foreground",
};

export const colorContracts = [
  ["raw -> definition -> semantic -> component part/state", "Raw names identify colors. Semantic names identify jobs. Component recipes select the right job for each part and state."],
  ["Same value does not mean same role", "Keep roles separate when their behavior can diverge. A neutral button and a content surface can share a grey without sharing a contract."],
  ["bg-neutral-selected", "A persistently selected neutral control, including a segmented content tab. Separate from temporary hover."],
  ["tabs-track / tabs-selected", "Component aliases: the tabs recipe chooses the background. Page builders use the Tabs component rather than deciding its colors."],
  ["bg-neutral-subtle", "Lower emphasis. Supporting navigation, grouped values and tab tracks."],
  ["bg-neutral-normal", "Standard emphasis. Reading areas, cards and menus."],
  ["bg-neutral-strong / text-on-neutral-strong", "Higher emphasis. Use the matching text color on a contrasting fill."],
  ["text-normal / text-subtle", "Readable content / supporting descriptions and metadata."],
  ["bg-neutral-interactive / text-on-neutral-interactive", "Neutral filled buttons and select triggers."],
  ["bg-{sentiment}-strong / text-on-{sentiment}", "High-contrast filled actions. Currently brand and negative."],
  ["bg-{sentiment}-subtle / text-{sentiment}", "Quiet sentiment messages and badges; brand, positive, negative or warning."],
  ["bg-brand-highlight / text-on-brand-highlight", "Brand-colored interactive highlights. Use the matching foreground."],
  ["border-normal / border-subtle / border-input", "Component boundaries / quiet dividers / form field outlines."],
  ["border-{sentiment}-subtle", "Sentiment message boundaries."],
  ["icon-normal / icon-{sentiment}", "Standalone neutral or sentiment icons. Icons beside text can inherit its color."],
  ["ring-focus", "Visible keyboard focus. Independent of hover and selection."],
  ["{background}-hover / {background}-pressed", "Interaction states of that exact background; explicit pairs in both modes."],
] as const;
