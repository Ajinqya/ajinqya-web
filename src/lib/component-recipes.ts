export const defaultTabsRecipe = {
  track: "muted", idle: "transparent", hover: "bg-control-hover", pressed: "bg-control-pressed", selected: "bg-neutral-selected",
  label: "mutedForeground", selectedLabel: "foreground", border: "border", focus: "ring",
};
export type TabsRecipe = typeof defaultTabsRecipe;
export const tabsRecipeLabels: Record<keyof TabsRecipe, string> = {
  track: "Track background", idle: "Idle tab background", hover: "Hovered tab background", pressed: "Pressed tab background", selected: "Selected tab background",
  label: "Idle label", selectedLabel: "Selected label", border: "Selected border", focus: "Keyboard focus",
};
