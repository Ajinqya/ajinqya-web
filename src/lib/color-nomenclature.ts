// Public vocabulary. Stable IDs remain compatible with saved directions and shadcn.
export const semanticColorNames: Record<string, string> = {
  background: "bg-page", "bg-shell": "bg-app-frame", card: "bg-surface", popover: "bg-raised", "bg-sunken": "bg-sunken",
  surfaceInverse: "bg-inverse", foreground: "text-default", mutedForeground: "text-muted", textInverse: "text-on-inverse",
  cardForeground: "text-on-surface", popoverForeground: "text-on-raised",
  primary: "bg-brand-strong", primaryForeground: "text-on-brand", primaryHover: "bg-brand-strong-hover", primaryPressed: "bg-brand-strong-pressed",
  secondary: "bg-neutral-interactive", secondaryForeground: "text-on-neutral-interactive",
  "bg-control-hover": "bg-neutral-interactive-hover", "bg-control-pressed": "bg-neutral-interactive-pressed",
  muted: "bg-neutral-subtle", accent: "bg-brand-highlight", accentForeground: "text-on-brand-highlight",
  border: "border-default", rule: "border-subtle", input: "border-input", ring: "ring-focus",
  destructive: "bg-negative-strong", destructiveForeground: "text-on-negative", destructiveHover: "bg-negative-strong-hover", destructivePressed: "bg-negative-strong-pressed",
  "bg-neutral-weakest": "bg-neutral-tint", "border-neutral-weak": "border-neutral-subtle", "icon-neutral-strong": "icon-default",
};
for (const sentiment of ["brand", "positive", "negative", "warning"]) {
  semanticColorNames[`bg-${sentiment}-weakest`] = `bg-${sentiment}-subtle`;
  semanticColorNames[`text-${sentiment}-strong`] = `text-${sentiment}`;
  semanticColorNames[`icon-${sentiment}-strong`] = `icon-${sentiment}`;
  semanticColorNames[`border-${sentiment}-weak`] = `border-${sentiment}-subtle`;
}

export const colorContracts = [
  ["raw -> semantic -> component part/state", "Raw names identify colors. Semantic names identify jobs. Component recipes select the right job for each part and state."],
  ["Same value does not mean same role", "Keep roles separate when their behavior can diverge. A neutral button and a content surface can share a grey without sharing a contract."],
  ["bg-neutral-selected", "A persistently selected neutral control, including a segmented content tab. Separate from temporary hover."],
  ["tabs-track / tabs-selected", "Component aliases: the tabs recipe chooses the background. Page builders use the Tabs component rather than deciding its colors."],
  ["bg-page", "Layout only: the overall page canvas. Never choose this merely because a tab is on a page."],
  ["bg-app-frame", "Layout only: surrounding workspace chrome. It is not a component state; a simple page does not need this extra region."],
  ["bg-surface / text-on-surface", "A distinct content container. Ordinary sections can remain transparent."],
  ["bg-raised / text-on-raised", "Floating menus, popovers and dialogs."],
  ["bg-sunken", "Recessed code blocks or embedded data wells."],
  ["bg-inverse / text-on-inverse", "An intentionally inverted region; always use the pair."],
  ["text-default / text-muted", "Readable content / supporting descriptions and metadata."],
  ["bg-neutral-interactive / text-on-neutral-interactive", "Neutral filled buttons and select triggers."],
  ["bg-neutral-subtle / bg-neutral-tint", "Quiet supporting regions / neutral message backgrounds."],
  ["bg-{sentiment}-strong / text-on-{sentiment}", "High-contrast filled actions. Currently brand and negative."],
  ["bg-{sentiment}-subtle / text-{sentiment}", "Quiet sentiment messages and badges; brand, positive, negative or warning."],
  ["bg-brand-highlight / text-on-brand-highlight", "Brand-colored interactive highlights. Use the matching foreground."],
  ["border-default / border-subtle / border-input", "Component boundaries / quiet dividers / form field outlines."],
  ["border-{sentiment}-subtle", "Sentiment message boundaries."],
  ["icon-default / icon-{sentiment}", "Standalone neutral or sentiment icons. Icons beside text can inherit its color."],
  ["ring-focus", "Visible keyboard focus. Independent of hover and selection."],
  ["{background}-hover / {background}-pressed", "Interaction states of that exact background; explicit pairs in both modes."],
] as const;
