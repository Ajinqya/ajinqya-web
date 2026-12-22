import { scaleSettings, workbenchDirection, type Direction } from "./design-studio";
import {
  buttonDefaults, selectDefaults, buttonMotion, controlHeights, controlSizes, defaultInputSize, defaultMenuSize,
  colorPickerDefaults, defaultSelectSize, selectRecipe, inputGeometry, inputShadowDefaults, navigationRecipes, kbdDefaults, lineTabDefaults, lineTabRecipe, menuDefaults,
  sidebarDefaults, sidebarText, sliderDefaults, tabDefaults, tabRecipe, toastDefaults, tooltipDefaults,
  workspaceTabDefaults, tabSizes, type Changes, type ControlSize, type componentTabs,
} from "./workbench-foundations";

type Component = (typeof componentTabs)[number];
type Foundation = "Typography" | "Colors" | "Space" | "Corners";
export type DecisionEditor = Component | Foundation;
export type DecisionScope = DecisionEditor | "Global" | "All";

const componentKeys = {
  Tag: [], Count: [], Avatar: ["sidebarLayout"], Modal: ["button"], "File picker": ["button"], Textarea: ["input"],
  "Color Picker": ["colorPicker"], Button: ["button"], Tabs: ["tabs", "lineTabs"], Select: ["select"], Input: ["input"],
  Tooltip: ["tooltip"], Toast: ["toast"], KBD: ["kbd"], Slider: ["slider"], Menu: ["menu"],
  "Navigation item": ["navigationItem"], "Resize handle": ["resizeHandle"], "Scroll area": ["scrollArea"],
  Accordion: ["accordion"], "Section navigation": ["sectionNavigation"],
  Sidebar: ["sidebar", "sidebarLayout", "sidebarOptions", "sidebarText"],
  Composer: ["composer", "composerText"],
} satisfies Record<Component, (keyof Changes)[]>;

function sizes<T>(resolve: (id: ControlSize) => T) {
  return Object.fromEntries(controlSizes.map(id => [id, resolve(id)])) as Record<ControlSize, T>;
}

// A single slider can materialise an entire size recipe. Compare against its
// defaults so unchanged siblings don't appear as new decisions.
function recipes(c: Changes) {
  return {
    ...c,
    ...navigationRecipes(c),
    heights: { ...controlHeights, ...c.heights },
    button: { motion: buttonMotion, ...c.button, sizes: sizes(id => c.button?.sizes?.[id] ?? buttonDefaults[id]) },
    input: { size: defaultInputSize, variant: "outline", duration: 150, ...c.input,
      activeShadow: { ...inputShadowDefaults, ...c.input?.activeShadow },
      sizes: sizes(id => c.input?.sizes?.[id] ?? inputGeometry(id)) },
    select: { size: defaultSelectSize, variant: "outline", ...c.select,
      menu: { ...menuDefaults, ...c.select?.menu },
      sizes: sizes(id => ({ ...(c.select?.sizes?.[id] ?? selectDefaults[id]), triggerGap: selectRecipe(c, id).triggerGap })) },
    menu: { size: defaultMenuSize, icons: true, ...c.menu,
      surface: { ...menuDefaults, ...c.menu?.surface }, sizes: sizes(id => c.menu?.sizes?.[id] ?? inputGeometry(id)) },
    tabs: { ...tabDefaults, ...workspaceTabDefaults, ...c.tabs,
      sizes: { sm: { ...tabRecipe({}, "sm"), ...c.tabs?.sizes?.sm } } },
    lineTabs: { ...lineTabDefaults, ...c.lineTabs,
      sizes: Object.fromEntries(tabSizes.map(id => [id, { ...lineTabRecipe({}, id), ...c.lineTabs?.sizes?.[id] }])) },
    sidebarLayout: { ...sidebarDefaults, ...c.sidebarLayout },
    sidebarText: { ...sidebarText, ...c.sidebarText },
    toast: { ...toastDefaults, ...c.toast },
    colorPicker: { ...colorPickerDefaults, ...c.colorPicker },
    kbd: { ...kbdDefaults, ...c.kbd },
    tooltip: { ...tooltipDefaults, ...c.tooltip },
    slider: { ...sliderDefaults, ...c.slider },
  };
}

function decisions(d: Direction, scope: DecisionScope) {
  const c = recipes(d.changes);
  const type = { scale: scaleSettings(d), styles: d.styles, narrow: d.narrow, localFace: d.localFace,
    family: c.family, typography: c.typography, type: c.type };
  const color = { colors: d.colors, brands: d.brands, walls: d.walls, names: d.names, positions: d.positions,
    raw: c.raw, roles: c.roles, surfaces: c.surfaces, curve: c.curve };
  // Corners writes the same radius to all four medium controls. A radius
  // changed only in Button belongs to Button, not to the global scope.
  const radius = c.button.sizes.md.radius;
  const shared = [c.input.sizes.md.radius, c.select.sizes.md.radius, c.tabs.radius].every(n => n === radius);
  const corners = { corners: d.corners, mediumControlRadius: shared ? radius : undefined };
  switch (scope) {
    case "Typography": return type;
    case "Colors": return color;
    case "Space": return { space: d.space };
    case "Corners": return corners;
    case "Global": return { ...type, ...color, ...corners, space: d.space, heights: c.heights, value: d.value };
    case "All": return { ...d, name: undefined, scale: type.scale, changes: c };
    default: {
      const local: Record<string, unknown> = Object.fromEntries(componentKeys[scope].map(key => [key, c[key]]));
      if (scope === "Tabs") local.heights = { sm: c.heights.sm, md: c.heights.md };
      if (["Button", "Input", "Select", "Menu", "Textarea", "Modal", "File picker"].includes(scope)) local.heights = c.heights;
      if (scope === "Composer") {
        const space = d.space;
        return { ...local, space: space && { inset: space.inset, narrowInset: "narrowInset" in space ? space.narrowInset : undefined },
          corners: { composer: d.corners?.composer } };
      }
      return local;
    }
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

// Arrays are ordered decisions. Keep explicit null (e.g. no icon) distinct
// from removing an override to restore inheritance.
function delta(before: unknown, after: unknown): unknown {
  if (before === after) return undefined;
  if (after === undefined) return { removed: true };
  if (record(after)) {
    const previous = record(before) ? before : {};
    const result = Object.fromEntries([...new Set([...Object.keys(previous), ...Object.keys(after)])]
      .map(key => [key, delta(previous[key], after[key])]).filter(([, value]) => value !== undefined));
    return Object.keys(result).length ? result : undefined;
  }
  return JSON.stringify(before) === JSON.stringify(after) ? undefined : after;
}

export function copyPayload(draft: Direction, scope: DecisionScope, changesOnly: boolean) {
  const values = decisions(draft, scope);
  if (!changesOnly) return { scope, decisions: values };
  const changes = delta(decisions(workbenchDirection, scope), values);
  return changes === undefined ? undefined : { scope, comparedTo: "Workbench", changes };
}
