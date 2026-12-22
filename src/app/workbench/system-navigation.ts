import { componentTabs } from "@/lib/workbench-foundations";

export type ComponentName = (typeof componentTabs)[number];
export const foundations = ["Typography", "Colors", "Space", "Corners", "Icons", "Sounds", "Writing"] as const;
export const componentGroups = {
  Actions: ["Button"],
  "Displaying data": ["Accordion", "Avatar", "Count", "KBD", "Tag"],
  Feedback: ["Toast"],
  Form: ["Input", "Textarea", "File picker", "Select", "Color Picker", "Slider", "Composer"],
  Layout: ["Sidebar", "Section navigation", "Resize handle", "Scroll area"],
  Navigation: ["Navigation item", "Tabs"],
  Overlays: ["Menu", "Modal", "Tooltip"],
} as const satisfies Record<string, readonly ComponentName[]>;

export type Destination = (typeof foundations)[number] | ComponentName;

export function isComponent(name: Destination): name is ComponentName {
  return componentTabs.some(component => component === name);
}

function componentId(name: ComponentName) {
  return name === "Color Picker" ? "color-picker" : name.toLowerCase();
}

export function destination(params: URLSearchParams): Destination {
  const section = params.get("section");
  if (section === "semantics" || section === "themes") return "Colors";
  if (section === "components")
    return componentTabs.find(name => componentId(name) === params.get("component")) ?? "Button";
  return foundations.find(name => name.toLowerCase() === section) ?? "Typography";
}

export function setDestination(params: URLSearchParams, name: Destination) {
  if (name === "Typography") params.delete("section");
  else params.set("section", isComponent(name) ? "components" : name.toLowerCase());
  if (isComponent(name) && name !== "Button") params.set("component", componentId(name));
  else params.delete("component");
  if (name !== "Tabs") params.delete("tabStyle");
}

const keywords: Partial<Record<Destination, string>> = {
  Typography: "font typeface weight leading",
  Colors: "colour palette tokens ramps",
  Space: "spacing padding gap",
  Corners: "radius radii",
  Icons: "glyph",
  Writing: "copy text",
  KBD: "keyboard shortcut cmd",
  Toast: "notification alert",
  Menu: "context dropdown",
  Select: "dropdown",
  "Color Picker": "colour swatch palette tokens",
  Sidebar: "side nav",
  "Navigation item": "page label row",
  "Scroll area": "scrollbar thumb overflow gradient fade",
  "Resize handle": "drag divider panel width splitter",
  Accordion: "disclosure expand collapse nested",
  "Section navigation": "studio contents",
  Composer: "message dictation",
  Tabs: "segmented line",
};

const pages = [
  ...foundations.map(name => ({ name, group: "Foundations" })),
  ...Object.entries(componentGroups).flatMap(([group, names]) =>
    names.map(name => ({ name, group: "Components " + group }))),
];

export function searchPages(query: string): Destination[] {
  const terms = query.toLowerCase().trim().split(/\s+/);
  return pages.filter(({ name, group }) => {
    const text = [name, group, keywords[name]].join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  }).map(({ name }) => name);
}
