import { iconNames, type DrawingName } from "./icon-drawings";
import Color from "colorjs.io";
import {
  applications, defaultColors, interactionValues, resolveColors, semanticColors, staticColors, type Application, type SemanticColor,
} from "./studio-colors";
import { compositeColor, contrastRatio } from "./color-foundations";
import { appearanceVariables, type SavedTheme } from "./appearance";
import { baseFont, colorValue } from "./brand";

export const families = {
  "Overused Grotesk": baseFont,
  Aspekta: "var(--font-aspekta), sans-serif",
  Inter: '"Workbench Inter", system-ui, sans-serif',
  Aileron: "var(--font-aileron), sans-serif",
  System: "system-ui, sans-serif",
};

// IDs describe size, never the HTML element or the component using it.
export const weights = { regular: 300, medium: 400, strong: 470 };
export const leading = { tight: 1.15, normal: 1.4, relaxed: 1.5 };
export const scale = {
  xs: [10, "relaxed", "Last updated"],
  sm: [12, "relaxed", "Captures"],
  md: [14, "relaxed", "Review the latest changes"],
  lg: [16, "normal", "What makes an interface feel expensive?"],
  xl: [20, "normal", "Design principles"],
  "2xl": [24, "tight", "Appearance"],
  "3xl": [32, "tight", "Today"],
  "4xl": [40, "tight", "Today"],
} as const satisfies Record<
  string,
  readonly [number, keyof typeof leading, string]
>;
export type Step = keyof typeof scale;
export const minTextSize = 1;
export const steps = Object.keys(scale) as Step[];
export type Weight = keyof typeof weights;
export type Leading = keyof typeof leading;
export const compactSteps = ["xs", "sm", "md", "lg"] as const;
export type ComponentText = {
  size: (typeof compactSteps)[number];
  weight: Weight;
  line: Leading | "auto";
};
export const sidebarText: Record<"title" | "rows", ComponentText> = {
  title: { size: "md", weight: "medium", line: "auto" },
  rows: { size: "xs", weight: "regular", line: "tight" },
};
export const composerText: Record<"input" | "controls", ComponentText> = {
  input: { size: "lg", weight: "regular", line: "auto" },
  controls: { size: "xs", weight: "regular", line: "auto" },
};

export function textFont({
  size,
  weight,
  line,
}: {
  size: Step;
  weight: Weight;
  line: Leading | "auto";
}) {
  const height =
    line === "auto" ? `var(--text-${size}-leading)` : `var(--leading-${line})`;
  return `var(--weight-${weight}) var(--text-${size})/${height} var(--face)`;
}
export type TypeEdits = {
  sizes?: Partial<Record<Step, number>>;
  line?: Partial<Record<Step, Leading>>;
  weights?: Partial<typeof weights>;
  leading?: Partial<typeof leading>;
};

export function typography(edits?: TypeEdits) {
  return {
    size: (id: Step) => edits?.sizes?.[id] ?? scale[id][0],
    line: (id: Step) => edits?.line?.[id] ?? scale[id][1],
    weights: { ...weights, ...edits?.weights },
    leading: { ...leading, ...edits?.leading },
  };
}

export function typeIssues(edits?: TypeEdits) {
  const type = typography(edits);
  const issues: string[] = [];
  for (const [prefix, values] of [
    ["text", Object.fromEntries(steps.map((id) => [id, type.size(id)]))],
    ["weight", type.weights],
    ["leading", type.leading],
  ] as const) {
    const entries = Object.entries(values);
    for (const [i, [name, value]] of entries.entries()) {
      if (i && value <= entries[i - 1][1])
        issues.push(
          `${prefix}-${name} must be greater than ${prefix}-${entries[i - 1][0]}`,
        );
    }
  }
  return issues;
}

// Keep old, independently tuned recipes intact until their owner adopts the scale.
// Two old recipes can have different overrides even when they now share one size.
const oldLimits = {
  page: 48,
  tool: 32,
  section: 20,
  heading: 32,
  reading: 24,
  body: 19,
  nav: 17,
  meta: 16,
};
type LegacyType = Partial<
  Record<
    keyof typeof oldLimits,
    { size: number; weight: number; leading: number }
  >
>;

export function typeVariables(changes: Changes) {
  const type = typography(changes.typography);
  const vars: Record<string, string> = {
    "--face": families[changes.family ?? "Overused Grotesk"],
    "--text-4xl-color": "var(--text-neutral-normal)",
    "--text-4xl-casing": "none",
    "--text-4xl-decoration": "none",
    "--text-4xl-slant": "normal",
  };
  for (const [id, value] of Object.entries(type.weights))
    vars["--weight-" + id] = String(value);
  for (const [id, value] of Object.entries(type.leading))
    vars["--leading-" + id] = String(value);
  for (const id of steps) {
    vars["--text-" + id] = type.size(id) + "px";
    vars["--text-" + id + "-leading"] = "var(--leading-" + type.line(id) + ")";
    vars["--font-" + id] = textFont({
      size: id,
      weight: "regular",
      line: "auto",
    });
  }
  for (const [id, { size, weight, leading }] of Object.entries(
    changes.type ?? {},
  )) {
    const font = (px: number) =>
      weight + " " + px + "px/" + leading + " var(--face)";
    vars["--type-" + id] = font(size);
    if (id === "page")
      vars["--type-phone"] = font(Math.max(12, Math.round((size * 28) / 36)));
  }
  return vars;
}

function validEdits(edits: TypeEdits) {
  const valid = (
    input: object | undefined,
    names: object,
    min: number,
    max: number,
  ) =>
    Object.entries(input ?? {}).every(
      ([id, value]) =>
        Object.hasOwn(names, id) &&
        Number.isFinite(value) &&
        value >= min &&
        value <= max,
    );
  return (
    valid(edits.sizes, scale, minTextSize, 48) &&
    steps.slice(0, 4).every((id) => (edits.sizes?.[id] ?? 0) <= 20) &&
    valid(edits.weights, weights, 300, 900) &&
    valid(edits.leading, leading, 1, 2) &&
    Object.entries(edits.line ?? {}).every(
      ([id, value]) =>
        Object.hasOwn(scale, id) &&
        typeof value === "string" &&
        Object.hasOwn(leading, value),
    ) &&
    !typeIssues(edits).length
  );
}

type Source = keyof ReturnType<typeof appearanceVariables>;
export type Slot = Exclude<Source, "--rail" | "--hover" | "--primary-hover">;
export type Mode = "light" | "dark";
// These are existing consumers, not public token names. Keep the two mode bindings explicit.
export const slots = {
  "--canvas": ["Workspace", "bg-neutral"],
  "--background": ["Entry preview", "bg-neutral"],
  "--raised": ["Menus and controls", "bg-neutral-normal"],
  "--selected": ["Strong neutral surfaces", "bg-neutral-strong"],
  "--foreground": ["Headings and entered text", "text-neutral-normal"],
  "--body": ["Entry titles", "text-neutral-normal"],
  "--secondary-ink": ["Control labels", "text-neutral-subtle"],
  "--dim": ["Metadata and placeholders", "text-neutral-subtle"],
  "--line": ["Separators", "border-neutral-subtle"],
  "--border": ["Control boundaries", "border-neutral-normal"],
  "--ring": ["Keyboard focus", "ring-focus"],
  "--primary": ["Action fill", "bg-inverted-strong"],
  "--primary-foreground": ["Action label", "text-inverted-strong"],
} as const satisfies Record<Slot, readonly [string, string]>;
export const slotIds = Object.keys(slots) as Slot[];
export const bindings = {
  "bg-neutral": ["grey-0", "grey-1000"],
  "bg-neutral-subtle": ["grey-25", "grey-975"],
  "bg-neutral-normal": ["grey-50", "grey-950"],
  "bg-neutral-strong": ["grey-100", "grey-900"],
  "bg-inverted-strong": ["grey-1000", "grey-0"],
  "text-inverted-strong": ["grey-0", "grey-1000"],
  "icon-inverted-strong": ["grey-0", "grey-1000"],
  "icon-neutral-subtle": ["grey-700", "grey-300"],
  "icon-neutral-normal": ["grey-925", "grey-75"],
  "icon-neutral-strong": ["grey-1000", "grey-0"],
  "icon-accent-normal": ["brand-700", "brand-300"],
  "text-accent-normal": ["brand-700", "brand-300"],
  "border-neutral-strong": ["grey-925", "grey-75"],
  "text-neutral-normal": ["grey-925", "grey-75"],
  "text-neutral-subtle": ["grey-650", "grey-350"],
  "text-neutral-strong": ["grey-1000", "grey-0"],
  "border-neutral-subtle": ["grey-150", "grey-850"],
  "border-neutral-normal": ["grey-250", "grey-750"],
  "overlay-hover": ["black-4", "white-5"],
  "overlay-selected": ["black-6", "white-6"],
  "overlay-disabled": ["white-50", "black-50"],
  "ring-focus": ["brand-700", "brand-300"],
  "bg-brand-strong": ["brand-600", "brand-400"],
} as const;
type BoundRole = keyof typeof bindings;
export type Role = BoundRole | SemanticColor;
export const roleIds = Object.keys(bindings) as BoundRole[];
export type Changes = {
  heights?: Partial<Record<ControlSize, number>>;
  button?: ButtonEdits;
  tabs?: TabEdits;
  lineTabs?: LineTabEdits;
  select?: SelectEdits;
  input?: InputEdits;
  toast?: Partial<typeof toastDefaults>;
  accordion?: { [L in AccordionLevel]?: Partial<AccordionSettings<L>> };
  sectionNavigation?: Partial<typeof sectionDefaults>;
  navigationItem?: Partial<typeof itemDefaults>;
  resizeHandle?: Partial<typeof resizeDefaults>;
  scrollArea?: Partial<typeof scrollDefaults>;
  colorPicker?: Partial<typeof colorPickerDefaults>;
  kbd?: Partial<typeof kbdDefaults> & Partial<Record<keyof typeof kbdColors, Role>>;
  tooltip?: TooltipEdits;
  slider?: SliderEdits;
  menu?: MenuEdits;
  family?: keyof typeof families;
  type?: LegacyType;
  typography?: TypeEdits;
  raw?: Record<string, string>;
  curve?: number;
  roles?: Partial<Record<Role, [string, string]>>;
  sidebar?: Partial<Record<Part, Role>>;
  sidebarLayout?: Partial<typeof sidebarDefaults>;
  sidebarOptions?: {
    search?: "Row" | "Input";
    collapse?: string;
    expand?: string;
    dividers?: SidebarBoundary[];
  };
  sidebarText?: Partial<typeof sidebarText>;
  composerText?: Partial<typeof composerText>;
  composer?: Partial<Record<ComposerPart, Role>>;
  surfaces?: Partial<Record<Source, Role>>;
};

// Keep each recipe's first choice as its default, including older aliases.
function eligible(...roles: Role[]) {
  return [...new Set(roles)];
}
// Defaults match the part. Studio still allows explicit cross-family experiments.
export const componentTokens = eligible(...applications.flatMap(semanticColors),
  "static-white", "static-black", "bg-neutral", "overlay-hover", "overlay-selected", "overlay-disabled", "ring-focus");

function savedChoice(options: readonly string[], value: unknown) {
  return typeof value === "string" && options.includes(value);
}

function choicesFor(family: Application, initial: Role) {
  return Object.assign(eligible(initial, ...componentTokens), { family });
}
const backgrounds = choicesFor("bg", "bg-neutral");
const borders = choicesFor("border", "border-neutral-subtle");
export const textRoles = choicesFor("text", "text-neutral-normal");
const text = textRoles;
const quietText = choicesFor("text", "text-neutral-subtle");
const icons = choicesFor("icon", "icon-neutral-subtle");
const selections = choicesFor("bg", "bg-neutral-strong");
export const buttonVariants = ["solid", "soft", "outline", "ghost"] as const;
export type ButtonVariant = (typeof buttonVariants)[number];
export const controlSizes = ["sm", "md", "lg"] as const;
export type ControlSize = (typeof controlSizes)[number];
export const controlHeights = { sm: 24, md: 28, lg: 32 };
export const heightRange = [24, 32, 1] as const;
export function controlHeight(changes: Changes, size: ControlSize) {
  return changes.heights?.[size] ?? controlHeights[size];
}
export const controlRanges = {
  padding: [4, 24, 2],
  gap: [0, 16, 2],
  radius: [0, 24, 1],
  icon: [12, 24, 1],
} as const;
type ButtonGeometry = Record<keyof typeof controlRanges, number> & {
  text: ComponentText;
};
export const buttonDefaults: Record<ControlSize, ButtonGeometry> = {
  sm: {
    padding: 8,
    gap: 4,
    radius: 0,
    icon: 14,
    text: { size: "xs", weight: "medium", line: "tight" },
  },
  md: {
    padding: 8,
    gap: 6,
    radius: 0,
    icon: 16,
    text: { size: "sm", weight: "medium", line: "tight" },
  },
  lg: {
    padding: 12,
    gap: 8,
    radius: 0,
    icon: 20,
    text: { size: "md", weight: "medium", line: "tight" },
  },
};
export const buttonParts = {
  fill: ["Soft fill", choicesFor("bg", "bg-neutral-strong")],
  border: ["Outline border", borders],
  soft: ["Soft label", text],
  outline: ["Outline label", text],
  ghost: ["Ghost label", text],
} as const satisfies Record<string, readonly [string, readonly Role[]]>;
export type ButtonPart = keyof typeof buttonParts;
export const buttonPartIds = Object.keys(buttonParts) as ButtonPart[];
export const motionDurations = { feedback: 150, fade: 120, layout: 250 };
export const buttonMotion = { duration: motionDurations.feedback, press: 97 };
export const webMotion = {
  "--motion-hover-in": motionDurations.fade + "ms",
  "--motion-hover-out": "200ms",
  "--motion-press": "80ms",
  "--motion-release": motionDurations.feedback + "ms",
  "--motion-press-scale": `var(--reduced-press-scale, ${buttonMotion.press / 100})`,
  "--motion-overlay-exit": motionDurations.feedback + "ms",
  "--motion-slide": `var(--reduced-slide, ${motionDurations.layout}ms)`,
  "--motion-ease": "cubic-bezier(0.22, 1, 0.36, 1)",
};
export type ButtonEdits = {
  sizes?: Partial<Record<ControlSize, ButtonGeometry>>;
  roles?: Partial<Record<ButtonPart, Role>>;
  motion?: typeof buttonMotion;
};
export function buttonRole(part: ButtonPart, edits?: ButtonEdits): Role {
  return edits?.roles?.[part] ?? buttonParts[part][1][0];
}

export function controlSizeIssues(
  c: Changes,
  styles?: Partial<Record<Step, { leading?: number }>>,
) {
  const t = typography(c.typography);
  const lineHeight = (text: ComponentText) =>
    t.size(text.size) *
    (text.line === "auto"
      ? styles?.[text.size]?.leading ?? t.leading[t.line(text.size)]
      : t.leading[text.line]);
  const issues: string[] = [];
  let previous = 0;
  for (const id of controlSizes) {
    const height = controlHeight(c, id);
    const button = c.button?.sizes?.[id] ?? buttonDefaults[id];
    const select = selectRecipe(c, id);
    const menu = menuRecipe(c, id);
    const input = inputRecipe(c, id);
    if (height <= previous)
      issues.push("Control heights must increase from sm to lg");
    if (Math.max(lineHeight(button.text), button.icon) > height - 2)
      issues.push("Button " + id + " is too short for its label or icon");
    if (Math.max(lineHeight(select.text), select.icon) > height - 2)
      issues.push("Select " + id + " is too short for its label or icon");
    if (
      Math.max(lineHeight(menu.text), menu.icons ? menu.icon : 0) >
      height - 2
    )
      issues.push("Menu " + id + " is too short for its label or icon");
    if (Math.max(lineHeight(input.text), input.icon) > height - 2)
      issues.push("Input " + id + " is too short for its text or icon");
    previous = height;
  }
  for (const id of tabSizes) {
    const height = controlHeight(c, id);
    const tab = tabRecipe(c, id);
    const line = lineTabRecipe(c, id);
    if (Math.max(lineHeight(tab.text), tab.icon) > tab.height)
      issues.push("Tabs " + id + ": reduce the inset, label or icon size");
    const content = Math.max(
      lineHeight(line.text),
      line.layout === "Label" ? 0 : line.icon,
    );
    // Moving content up buys space above the line but consumes the top inset.
    if (
      (height - content) / 2 <
      Math.max(line.lineGap, line.thickness - line.lineGap)
    )
      issues.push(
        "Line tabs " + id + ": check the label, icon, line gap and thickness",
      );
  }
  return issues;
}
export const sidebarDefaults = {
  width: 224, height: 36, collection: 32, padding: 11, gap: 11, spacing: 3, radius: 5,
  searchGap: 13, leadingIcon: 18, buttonIcon: 20, toggleIcon: 18,
  avatarSize: 24, avatarRadius: 12,
};
export const sidebarRanges = {
  width: [192, 320, 1], height: [28, 48, 1], collection: [24, 48, 1],
  padding: [4, 20, 1], gap: [0, 20, 1], spacing: [0, 12, 1], radius: [0, 14, 1],
  searchGap: [0, 48, 1], leadingIcon: [12, 24, 1], buttonIcon: [12, 24, 1],
  toggleIcon: [12, 24, 1], avatarSize: [16, 48, 1], avatarRadius: [0, 16, 1],
} as const satisfies Record<keyof typeof sidebarDefaults, readonly [number, number, number]>;

export const sidebarBoundaries = {
  search: "Search", home: "Home", stream: "Stream", library: "Library",
  collections: "Collections heading", between: "Every collection after the first",
  design: "Design System", account: "Account",
};
export type SidebarBoundary = keyof typeof sidebarBoundaries | `collection-${number}`;
export function sidebarDividers(c: Changes): SidebarBoundary[] {
  return c.sidebarOptions?.dividers ?? ["collections"];
}

export function collectionDivider(index: number, dividers: readonly SidebarBoundary[]) {
  return (index > 0 && dividers.includes("between")) || dividers.includes(`collection-${index + 1}`);
}

function validSidebarOptions(options: NonNullable<Changes["sidebarOptions"]>) {
  return validSettings(options, {}, (key, value) => {
    if (key === "search") return value === "Row" || value === "Input";
    if (key === "collapse" || key === "expand")
      return typeof value === "string" && /^[a-zA-Z-]{1,40}$/.test(value);
    return key === "dividers" && Array.isArray(value) && new Set(value).size === value.length &&
      value.every(slot => typeof slot === "string" &&
        (Object.hasOwn(sidebarBoundaries, slot) || /^collection-[1-9]\d*$/.test(slot)));
  });
}

export function sidebarVariables(changes: Changes) {
  const vars: Record<string, string> = {};
  for (const key of Object.keys(sidebarDefaults) as (keyof typeof sidebarDefaults)[]) {
    vars["--sidebar-" + key] = (changes.sidebarLayout?.[key] ?? sidebarDefaults[key]) + "px";
  }
  for (const part of parts) {
    vars["--sidebar-" + part] = part === "selection"
      ? selectionCss(changes.sidebar?.selection)
      : "var(--" + assignment(part, changes) + ")";
  }
  const field = inputRecipe(changes);
  vars["--sidebar-search-border"] = "var(--" + inputRole("border", changes) + ")";
  vars["--sidebar-search-fill"] = field.variant === "soft" ? "var(--" + inputRole("fill", changes) + ")" : "var(--bg-neutral)";
  vars["--sidebar-search-radius"] = field.radius + "px";
  vars["--sidebar-title-font"] = textFont(changes.sidebarText?.title ?? sidebarText.title);
  vars["--sidebar-row-font"] = changes.type?.nav && !changes.sidebarText?.rows
    ? "var(--type-nav)" : textFont(changes.sidebarText?.rows ?? sidebarText.rows);
  return vars;
}

export const sidebar = {
  background: ["Background", choicesFor("bg", "bg-neutral-subtle")],
  divider: ["Divider", borders],
  title: ["Title", text],
  label: ["Label", text],
  count: ["Search shortcut", quietText],
  shortcutBorder: ["Shortcut border", borders],
  avatarFill: ["Avatar fill", choicesFor("bg", "bg-neutral-strong")],
  avatarInk: ["Avatar ink", icons],
  active: ["Active label", text],
  selection: ["Selection", selections],
  hover: ["Hover", ["overlay-hover"]],
  focus: ["Focus", choicesFor("border", "ring-focus")],
} as const satisfies Record<string, readonly [string, readonly Role[]]>;
export const composer = {
  background: ["Background", choicesFor("bg", "bg-neutral-normal")],
  border: ["Border", choicesFor("border", "border-neutral-normal")],
  input: ["Input", text],
  placeholder: ["Placeholder", quietText],
  controls: ["Controls", choicesFor("icon", "icon-neutral-normal")],
  active: ["Active control", choicesFor("icon", "icon-neutral-strong")],
  selection: ["Selected tool", selections],
  hover: sidebar.hover,
  focus: sidebar.focus,
  action: ["Send", ["bg-inverted-strong"]],
  icon: ["Send icon", choicesFor("icon", "icon-inverted-strong")],
} as const satisfies Record<string, readonly [string, readonly Role[]]>;
export type ComposerPart = keyof typeof composer;
export const tabParts = {
  track: ["Track", composer.background[1]],
  selection: sidebar.selection,
  label: ["Label", quietText],
  active: sidebar.active,
} as const satisfies Record<string, readonly [string, readonly Role[]]>;
export type TabPart = keyof typeof tabParts;
export const tabPartIds = Object.keys(tabParts) as TabPart[];
export const tabRanges = {
  padding: [4, 18, 1],
  icon: [12, 24, 1],
  iconGap: [0, 12, 1],
  inset: [0, 5, 1],
  gap: [0, 8, 1],
  radius: [0, 20, 1],
  duration: [0, 300, 10],
} as const;
export const tabDefaults = {
  padding: 8,
  icon: 15,
  iconGap: 6,
  inset: 3,
  gap: 6,
  radius: 0,
  duration: motionDurations.layout,
  text: { size: "xs", weight: "medium", line: "auto" } as ComponentText,
};
export const tabSizes = ["sm", "md"] as const;
type TabSize = (typeof tabSizes)[number];
export const workspaceTabDefaults = { size: "md", layout: "Leading" } as const;
export const spaces = ["All", "Personal", "Clueso"] as const;
export const destinations = [spaces[1], spaces[2]] as const;
export const selectVariants = ["ghost", "outline", "soft"] as const;
export const selectDefaults: Record<ControlSize, ButtonGeometry> = {
  sm: { ...buttonDefaults.sm, icon: 10 },
  md: { ...buttonDefaults.md, icon: 12 },
  lg: { ...buttonDefaults.lg, icon: 14 },
};
export const selectIconRange = [10, 24, 1] as const;
export const defaultSelectSize = "lg";
export const triggerGapRange = [0, 32, 1] as const;
export const selectParts = {
  fill: buttonParts.fill,
  border: ["Border", buttonParts.border[1]],
  label: ["Trigger label", text],
  menu: ["Menu fill", sidebar.background[1]],
  item: ["Option label", text],
  selection: sidebar.selection,
  active: ["Selected label", text],
} as const satisfies Record<string, readonly [string, readonly Role[]]>;
export type SelectPart = keyof typeof selectParts;
export const selectPartIds = Object.keys(selectParts) as SelectPart[];
export const menuDefaults = { inset: 4, radius: 0, offset: 4, duration: motionDurations.layout };
export const menuRanges = {
  inset: [0, 10, 1],
  radius: [0, 24, 1],
  offset: [0, 16, 1],
  duration: tabRanges.duration,
} as const;
export type SelectEdits = {
  size?: ControlSize;
  variant?: (typeof selectVariants)[number];
  sizes?: Partial<
    Record<ControlSize, ButtonGeometry & { triggerGap?: number }>
  >;
  menu?: Partial<typeof menuDefaults>;
  roles?: Partial<Record<SelectPart, Role>>;
  icons?: Partial<Record<(typeof destinations)[number], string | null>>;
};
export function selectRecipe(
  c: Changes,
  size = c.select?.size ?? defaultSelectSize,
) {
  const custom = c.select?.sizes?.[size];
  return {
    ...(custom ?? selectDefaults[size]),
    triggerGap: custom?.triggerGap ?? custom?.gap ?? buttonDefaults[size].gap,
    height: controlHeight(c, size),
    variant: c.select?.variant ?? "outline",
    menu: { ...menuDefaults, ...c.select?.menu },
  };
}
export function selectRole(part: SelectPart, c: Changes): Role {
  return c.select?.roles?.[part] ?? selectParts[part][1][0];
}

export const menuParts = {
  fill: selectParts.menu,
  border: selectParts.border,
  item: ["Label", text],
  icon: ["Icons", icons],
  divider: ["Divider", buttonParts.border[1]],
} as const;
type MenuPart = keyof typeof menuParts;
export const menuPartIds = Object.keys(menuParts) as MenuPart[];
export type MenuEdits = {
  size?: ControlSize;
  sizes?: ButtonEdits["sizes"];
  surface?: Partial<typeof menuDefaults>;
  roles?: Partial<Record<MenuPart, Role>>;
  icons?: boolean;
};
export const defaultMenuSize = "md";
export function menuRecipe(c: Changes, size = c.menu?.size ?? defaultMenuSize) {
  return {
    ...(c.menu?.sizes?.[size] ?? inputGeometry(size)),
    height: controlHeight(c, size),
    icons: c.menu?.icons ?? true,
    surface: { ...menuDefaults, ...c.select?.menu, ...c.menu?.surface },
  };
}
export function menuRole(part: MenuPart, c: Changes): Role {
  const custom = c.menu?.roles?.[part];
  if (custom) return custom;
  if (part === "icon") return menuParts.icon[1][0];
  return selectRole(
    part === "divider" ? "border" : part === "fill" ? "menu" : part,
    c,
  );
}
export const tabLayouts = [
  "Label",
  "Leading",
  "Trailing",
  "Icon only",
] as const;
type TabGeometry = Omit<typeof tabDefaults, "duration">;
export type TabEdits = Partial<typeof tabDefaults> & {
  roles?: Partial<Record<TabPart, Role>>;
  sizes?: Partial<Record<"sm", Partial<TabGeometry>>>;
  size?: TabSize;
  layout?: (typeof tabLayouts)[number];
  icons?: Partial<Record<(typeof spaces)[number], string | null>>;
};

export const inputVariants = ["outline", "soft"] as const;
export const inputParts = {
  fill: ["Soft fill", composer.background[1]],
  border: selectParts.border,
  active: ["Active border", choicesFor("border", "border-neutral-strong")],
  value: ["Value", choicesFor("text", "text-neutral-strong")],
  placeholder: composer.placeholder,
  icon: ["Icons", icons],
} as const;
type InputPart = keyof typeof inputParts;
export const inputPartIds = Object.keys(inputParts) as InputPart[];
export const inputShadowRanges = {
  spread: [0, 12, 1], blur: [0, 24, 1], opacity: [0, 100, 1],
} as const;
export const inputShadowDefaults = { spread: 2, blur: 0, opacity: 20 };
export type InputEdits = {
  activeShadow?: Partial<typeof inputShadowDefaults>;
  size?: ControlSize;
  sizes?: ButtonEdits["sizes"];
  variant?: (typeof inputVariants)[number];
  roles?: Partial<Record<InputPart, Role>>;
  duration?: number;
};
export const defaultInputSize = "lg";
export function inputGeometry(size: ControlSize): ButtonGeometry {
  const control = buttonDefaults[size];
  return {
    ...control,
    padding: size === "sm" ? 6 : 8,
    gap: size === "sm" ? 6 : 8,
    icon: { sm: 12, md: 14, lg: 16 }[size],
    text: { ...control.text, weight: "regular" },
  };
}
export function inputRecipe(
  c: Changes,
  size = c.input?.size ?? defaultInputSize,
) {
  return {
    ...(c.input?.sizes?.[size] ?? inputGeometry(size)),
    height: controlHeight(c, size),
    variant: c.input?.variant ?? "outline",
    duration: c.input?.duration ?? motionDurations.feedback,
    activeShadow: { ...inputShadowDefaults, ...c.input?.activeShadow },
  };
}
export function inputShadow(c: Changes) {
  const { spread, blur, opacity } = inputRecipe(c).activeShadow;
  return "0 0 " + blur + "px " + spread + "px color-mix(in srgb, var(--input-active) " + opacity + "%, transparent)";
}
export function inputRole(part: InputPart, c: Changes): Role {
  return c.input?.roles?.[part] ?? inputParts[part][1][0];
}

const toastIcons = ["circle-exclamation", "circle-check", "check", "flag", "clock", "microphone", "bookmark", "none"] as const;
const dismissModes = ["Auto hide", "Persistent"] as const;
export const toastChoices = {
  errorDismiss: dismissModes, successDismiss: dismissModes, neutralDismiss: dismissModes,
  errorIcon: toastIcons, successIcon: toastIcons, neutralIcon: toastIcons,
  position: ["Automatic", "Top left", "Top center", "Top right", "Bottom left", "Bottom center", "Bottom right"],
  motion: ["Slide", "Fade", "Scale", "None"],
  easing: ["ease-out", "ease-in-out", "linear"],
  behavior: ["Replace", "Queue", "Stack", "Compact"],
} as const;
export const toastColors = {
  progressColor: backgrounds,
  errorIconColor: icons, errorBackground: backgrounds, errorBorder: borders, errorText: text,
  successIconColor: icons, successBackground: backgrounds, successBorder: borders, successText: text,
  neutralIconColor: icons, neutralBackground: backgrounds, neutralBorder: borders, neutralText: text,
  shadowColor: choicesFor("bg", "static-black"),
};
type ToastColors = Record<keyof typeof toastColors, Role | `#${string}`>;
export const toastRanges = {
  padding: [0, 24, 1], paddingWithIcon: [0, 24, 1], vertical: [0, 20, 1], end: [0, 24, 1],
  gap: [0, 20, 1], detailGap: [0, 20, 1], radius: [0, 32, 1], width: [200, 600, 10],
  icon: [12, 24, 1], shadow: [0, 100, 1], duration: [0, 500, 10],
  shadowX: [-32, 32, 1], shadowY: [-32, 32, 1], blur: [0, 64, 1], spread: [-16, 24, 1],
  offset: [0, 64, 1], distance: [0, 64, 1], exit: [0, 500, 10],
  limit: [2, 5, 1], stackGap: [0, 24, 1], peek: [4, 16, 1], depthScale: [0, 10, 1], glide: [0, 600, 10],
  neutral: [1000, 15000, 500], progress: [0, 100, 1],
  success: [1000, 15000, 500], error: [1000, 20000, 500],
} as const;
type ToastRecipe = ToastColors & Record<keyof typeof toastRanges, number> &
  { [K in keyof typeof toastChoices]: typeof toastChoices[K][number] } & { text: ComponentText };
export const toastDefaults: ToastRecipe = {
  padding: 12, paddingWithIcon: 8, vertical: 4, end: 4, gap: 8, detailGap: 2, radius: 0, width: 420,
  icon: 15, shadow: 8, duration: 180, success: 3000, error: 8000, neutral: 4000,
  text: { size: "xs", weight: "medium", line: "auto" },
  progressColor: "bg-neutral-subtle",
  errorIcon: "flag", successIcon: "circle-check", neutralIcon: "none",
  errorIconColor: "icon-negative-subtle", errorBackground: "bg-neutral", errorBorder: "border-neutral-subtle", errorText: "text-neutral-normal",
  successIconColor: "icon-positive-subtle", successBackground: "bg-neutral", successBorder: "border-neutral-subtle", successText: "text-neutral-normal",
  neutralIconColor: "icon-neutral-normal", neutralBackground: "bg-neutral", neutralBorder: "border-neutral-subtle", neutralText: "text-neutral-normal",
  shadowColor: "static-black", shadowX: 0, shadowY: 4, blur: 12, spread: 0,
  position: "Automatic", offset: 12, motion: "Slide", easing: "ease-out", distance: 12, exit: 120,
  glide: 280, peek: 8, depthScale: 5, progress: 100,
  errorDismiss: "Auto hide", successDismiss: "Auto hide", neutralDismiss: "Auto hide",
  behavior: "Compact", limit: 3, stackGap: 8,
};
export const accordionLevels = ["section", "category"] as const;
export type AccordionLevel = (typeof accordionLevels)[number];
export const accordionEasings = {
  Sidebar: "cubic-bezier(0.2, 0.7, 0.2, 1)", "Ease out": "ease-out", "Ease in out": "ease-in-out", Linear: "linear",
};
const sharedAccordionRanges = {
  vertical: [0, 20, 1], indent: [0, 24, 1], gap: [0, 24, 1], icon: [10, 24, 1], duration: [0, 600, 10], blur: [0, 8, 1],
} as const;
export const accordionRanges = {
  section: { horizontal: [0, 24, 1], ...sharedAccordionRanges },
  category: { left: [0, 24, 1], right: [0, 24, 1], ...sharedAccordionRanges },
} as const;
type AccordionSettings<L extends AccordionLevel> = Record<keyof typeof accordionRanges[L], number> & {
  text: ComponentText;
  glyph: DrawingName | null;
  placement: "Start" | "End";
  easing: keyof typeof accordionEasings;
  expanded: boolean;
  exclusive: boolean;
  guide: boolean;
};
const sharedAccordion = {
  vertical: 4, gap: 8, icon: 14, duration: motionDurations.layout, blur: 3, easing: "Sidebar",
  glyph: "chevron-right", placement: "End", expanded: true, exclusive: false,
} as const;
const accordionDefaults: { [L in AccordionLevel]: AccordionSettings<L> } = {
  section: { ...sharedAccordion, text: { size: "sm", weight: "medium", line: "auto" },
    horizontal: 0, indent: 0, guide: false },
  category: { ...sharedAccordion, text: { size: "sm", weight: "medium", line: "auto" },
    left: 0, right: 0, indent: 24, guide: true },
};
export const sectionRanges = {
  width: [192, 360, 1], inset: [0, 32, 1], mobileInset: [0, 24, 1],
} as const;
export const sectionDefaults = { width: 300, inset: 18, mobileInset: 12 };
export const itemRanges = {
  indent: [0, 32, 1], horizontal: [0, 24, 1], vertical: [0, 16, 1], indicator: [1, 4, 1],
} as const;
export const itemDefaults = {
  indent: 8, horizontal: 12, vertical: 6, indicator: 1, guide: true,
  text: { size: "sm", weight: "regular", line: "auto" } as ComponentText,
};
export const scrollRanges = {
  thickness: [1, 10, 1], inset: [0, 16, 1], opacity: [10, 100, 1],
  topFade: [0, 80, 1], bottomFade: [0, 80, 1], fadeStrength: [0, 100, 1],
} as const;
export const scrollColors = choicesFor("icon", "icon-neutral-normal");
export const scrollDefaults = {
  thickness: 2, inset: 3, opacity: 30, color: "icon-neutral-normal" as Role, hover: "icon-neutral-subtle" as Role,
  topFade: 32, bottomFade: 32, fadeStrength: 100,
};

export function scrollVariables(r: typeof scrollDefaults) {
  return {
    "--scroll-thickness": r.thickness + "px",
    "--scroll-inset": r.inset + "px",
    "--scroll-opacity": r.opacity + "%",
    "--scroll-color": "var(--" + r.color + ")",
    "--scroll-hover": "var(--" + r.hover + ")",
    "--scroll-top": r.topFade + "px",
    "--scroll-bottom": r.bottomFade + "px",
    "--scroll-fade": r.fadeStrength + "%",
  };
}

export const resizeStyles = ["Line", "Grip", "Dots", "Gradient"] as const;
export const resizeColors = choicesFor("border", "border-neutral-subtle");
export const resizeRanges = {
  thickness: [1, 4, 1], target: [10, 32, 1], step: [1, 24, 1],
} as const;
export const resizeDefaults = {
  appearance: "Gradient" as (typeof resizeStyles)[number],
  rest: "border-neutral-subtle" as Role,
  hover: "border-accent-normal" as Role,
  dragging: "border-accent-strong" as Role,
  thickness: 1, target: 16, step: 8,
};

export function resizeVariables(r: typeof resizeDefaults) {
  return {
    "--resize-appearance": r.appearance,
    "--resize-rest": "var(--" + r.rest + ")",
    "--resize-hover": "var(--" + r.hover + ")",
    "--resize-dragging": "var(--" + r.dragging + ")",
    "--resize-thickness": r.thickness + "px",
    "--resize-target": r.target + "px",
    "--resize-step": String(r.step),
  };
}

export function navigationRecipes(c: Changes) {
  return {
    accordion: {
      section: { ...accordionDefaults.section, ...c.accordion?.section },
      category: { ...accordionDefaults.category, ...c.accordion?.category },
    },
    sectionNavigation: { ...sectionDefaults, ...c.sectionNavigation },
    navigationItem: { ...itemDefaults, ...c.navigationItem },
    resizeHandle: { ...resizeDefaults, ...c.resizeHandle },
    scrollArea: { ...scrollDefaults, ...c.scrollArea },
  };
}

export function navigationVariables(c: Changes) {
  const { accordion, sectionNavigation, navigationItem, resizeHandle, scrollArea } = navigationRecipes(c);
  const vars: Record<string, string> = {};
  for (const [prefix, recipe] of Object.entries({
    "accordion-section": accordion.section, "accordion-category": accordion.category,
    "section-nav": sectionNavigation, "nav-item": navigationItem,
  })) {
    for (const [key, value] of Object.entries(recipe)) {
      const name = "--" + prefix + "-" + key;
      if (typeof value === "number") vars[name] = value + (key === "duration" ? "ms" : "px");
      if (key === "guide") vars[name] = value ? "var(--line)" : "transparent";
    }
    if ("text" in recipe) vars["--" + prefix + "-font"] = textFont(recipe.text);
    if ("easing" in recipe) vars["--" + prefix + "-easing"] = accordionEasings[recipe.easing];
  }
  return { ...vars, ...resizeVariables(resizeHandle), ...scrollVariables(scrollArea) };
}

function validToastOption(key: string, value: unknown) {
  if (typeof value !== "string") return false;
  if (Object.hasOwn(toastColors, key)) return /^#[0-9a-f]{6}$/i.test(value) ||
    savedChoice(toastColors[key as keyof typeof toastColors], value);
  return Object.hasOwn(toastChoices, key) &&
    toastChoices[key as keyof typeof toastChoices].some(option => option === value);
}

export const colorPickerRanges = {
  height: [24, 48, 1], padding: [2, 20, 1], gap: [2, 16, 1], swatch: [8, 22, 1], icon: [10, 20, 1],
  width: [220, 420, 4], maxHeight: [160, 480, 4], offset: [0, 16, 1],
  searchHeight: [24, 52, 1], rowHeight: [24, 48, 1], inset: [4, 24, 1],
  shadow: [0, 40, 1], blur: [0, 32, 1],
} as const;
export const colorPickerColors = {
  fill: backgrounds, ink: text, heading: quietText, border: choicesFor("border", "border-neutral-normal"),
  highlight: choicesFor("bg", "overlay-hover"),
};
export const colorPickerSamples = {
  Text: text, Background: backgrounds, Icon: choicesFor("icon", "icon-neutral-normal"), Border: borders,
};
type PickerColor = keyof typeof colorPickerColors;
export const colorPickerDefaults: Record<keyof typeof colorPickerRanges, number> &
  Record<PickerColor, Role> & { text: ComponentText } = {
  height: 28, padding: 8, gap: 8, swatch: 14, icon: 14,
  width: 320, maxHeight: 336, offset: 4, searchHeight: 36, rowHeight: 30, inset: 12,
  shadow: 10, blur: 16, text: { size: "sm", weight: "regular", line: "auto" },
  fill: "bg-neutral", ink: "text-neutral-normal", heading: "text-neutral-subtle", border: "border-neutral-normal", highlight: "overlay-hover",
};

export function colorPickerVariables(edits: Changes["colorPicker"], palette?: Record<string, string>) {
  const recipe = { ...colorPickerDefaults, ...edits };
  const vars: Record<string, string> = { "--picker-font": edits?.text ? textFont(recipe.text) : "var(--font-sm)" };
  for (const key of Object.keys(colorPickerRanges) as (keyof typeof colorPickerRanges)[]) {
    const name = key.replace(/[A-Z]/g, letter => "-" + letter.toLowerCase());
    vars["--picker-" + name] = recipe[key] + (key === "shadow" ? "%" : "px");
  }
  for (const key of Object.keys(colorPickerColors) as PickerColor[]) {
    const token = "--" + recipe[key];
    vars["--picker-" + key] = palette?.[token] ?? "var(" + token + ")";
  }
  return vars;
}

export const kbdRanges = {
  height: [14, 32, 1], padding: [0, 12, 1], radius: [0, 16, 1], border: [0, 3, 1],
} as const;
export const kbdColors = { fill: backgrounds, borderColor: borders, textColor: textRoles };
export const kbdDefaults = {
  height: 18, padding: 4, radius: 0, border: 1,
  text: { size: "xs", weight: "regular", line: "auto" } as ComponentText,
};

// Older directions and isolated dark previews have no editable sentiment wall.
let defaultNoticeColors: Record<string, string> | undefined;
function kbdInk(colors: ResolvedColors, kbd: Changes["kbd"]) {
  if (kbd?.textColor) return kbd.textColor;
  const fill = kbd?.fill;
  if (!fill) return undefined;
  const background = colors[`--${fill}`];
  return contrastRatio(colors["--text-neutral-normal"], background) >= contrastRatio(colors["--text-inverted-strong"], background)
    ? "text-neutral-normal" : "text-inverted-strong";
}

export function noticeVariables(c: Changes, palette: ResolvedColors) {
  const { fill, borderColor, textColor, ...kbd } = c.kbd ?? {};
  const ink = kbdInk(palette, { fill, textColor });
  const vars: Record<string, string> = {
    "--kbd-text-color": ink ? "var(--" + ink + ")" : "initial",
    "--kbd-fill": fill ? "var(--" + fill + ")" : "transparent",
    "--kbd-border-color": borderColor ? "var(--" + borderColor + ")" : "initial",
  };
  for (const [name, recipe] of [
    ["kbd", { ...kbdDefaults, ...kbd }],
    ["toast", { ...toastDefaults, ...c.toast }],
  ] as const) {
    for (const [key, value] of Object.entries(recipe)) {
      const unit = ["shadow", "depthScale", "progress"].includes(key) ? "%" : key === "limit" ? "" :
        ["duration", "exit", "success", "error", "neutral", "glide"].includes(key) ? "ms" : "px";
      const id = "--" + name + "-" + key.replace(/[A-Z]/g, letter => "-" + letter.toLowerCase());
      if (typeof value === "number") vars[id] = value + unit;
      else if (typeof value === "string") {
        const token = Object.hasOwn(toastColors, key) && !value.startsWith("#");
        if (token && !Object.hasOwn(palette, "--" + value)) {
          if (!defaultNoticeColors) {
            const fallback = resolveColors(defaultColors);
            defaultNoticeColors = { ...fallback.values, ...interactionValues(fallback.interactions) };
          }
          vars["--" + value] = defaultNoticeColors["--" + value];
        }
        vars[id] = token ? "var(--" + value + ")" : value;
      } else vars[id] = name === "toast" || c[name]?.text ? textFont(value) : "var(--font-" + value.size + ")";
    }
  }
  return vars;
}

export const tooltipRanges = {
  padding: [4, 16, 1],
  vertical: [2, 10, 1],
  radius: [0, 16, 1],
  offset: [2, 16, 1],
  delay: [0, 1000, 50],
  duration: tabRanges.duration,
} as const;
export const tooltipDefaults = {
  padding: 8,
  vertical: 5,
  radius: 0,
  offset: 8,
  delay: 300,
  duration: motionDurations.fade,
  text: { size: "xs", weight: "medium", line: "normal" } as ComponentText,
  variant: "Inverted" as "Inverted" | "Neutral",
};
export type TooltipEdits = Partial<typeof tooltipDefaults>;
export function tooltipRecipe(c: Changes) {
  const recipe = { ...tooltipDefaults, ...c.tooltip };
  const inverted = recipe.variant === "Inverted";
  return {
    ...recipe,
    fill: inverted ? "bg-inverted-strong" : "bg-neutral-strong",
    ink: inverted ? "text-inverted-strong" : "text-neutral-strong",
  } as const;
}
export const sliderRanges = {
  track: [2, 8, 1],
  thumb: [10, 22, 1],
  radius: [0, 12, 1],
  growth: [0, 4, 1],
  duration: tabRanges.duration,
} as const;
const sliderInk = choicesFor("bg", "bg-inverted-strong");
export const sliderParts = {
  rail: ["Track", choicesFor("border", "border-neutral-normal")],
  fill: ["Fill", sliderInk],
  handle: ["Thumb", sliderInk],
} as const;
export type SliderPart = keyof typeof sliderParts;
export const sliderPartIds = Object.keys(sliderParts) as SliderPart[];
export const sliderDefaults = {
  track: 2,
  thumb: 14,
  radius: 0,
  growth: 0,
  duration: motionDurations.feedback,
};
export type SliderEdits = Partial<typeof sliderDefaults> & {
  roles?: Partial<Record<SliderPart, Role>>;
};
export function sliderRole(part: SliderPart, c: Changes): Role {
  return c.slider?.roles?.[part] ?? sliderParts[part][1][0];
}

export const componentTabs = [
  "Count", "Tag", "Avatar", "Modal", "File picker", "Textarea",
  "Button",
  "Tabs",
  "Select",
  "Input",
  "Tooltip",
  "Toast",
  "KBD",
  "Color Picker",
  "Slider",
  "Menu",
  "Sidebar",
  "Accordion",
  "Section navigation",
  "Navigation item",
  "Resize handle",
  "Scroll area",
  "Composer",
] as const;
export const lineTabDefaults = {
  size: "md",
  layout: "Label",
  thickness: 1,
} as const;
export const lineTabRanges = {
  padding: [0, 18, 1],
  gap: [0, 32, 1],
  lineGap: [0, 6, 1],
  thickness: [1, 3, 1],
  duration: tabRanges.duration,
} as const;
export const lineTabParts = {
  label: tabParts.label,
  active: ["Active label", text],
  indicator: ["Indicator", choicesFor("border", "border-neutral-strong")],
} as const;
export type LineTabPart = keyof typeof lineTabParts;
export type LineTabEdits = {
  size?: TabSize;
  layout?: TabEdits["layout"];
  icons?: Partial<Record<(typeof componentTabs)[number], string | null>>;
  sizes?: Partial<
    Record<
      TabSize,
      {
        padding: number;
        gap: number;
        text: ComponentText;
        icon?: number;
        iconGap?: number;
        lineGap?: number;
      }
    >
  >;
  thickness?: number;
  duration?: number;
  roles?: Partial<Record<LineTabPart, Role>>;
};
export const lineTabPartIds = Object.keys(lineTabParts) as LineTabPart[];
export function lineTabRecipe(
  c: Changes,
  size = c.lineTabs?.size ?? lineTabDefaults.size,
) {
  const edits = c.lineTabs;
  const geometry = edits?.sizes?.[size];
  return {
    padding: geometry?.padding ?? (size === "md" ? 8 : 6),
    gap: geometry?.gap ?? 12,
    text: geometry?.text ?? {
      ...tabDefaults.text,
      size: size === "sm" ? ("xs" as const) : ("sm" as const),
      line: size === "sm" ? ("auto" as const) : ("normal" as const),
    },
    icon: geometry?.icon ?? (size === "sm" ? 14 : 15),
    iconGap: geometry?.iconGap ?? 6,
    lineGap: geometry?.lineGap ?? (size === "md" ? 4 : 2),
    layout: edits?.layout ?? lineTabDefaults.layout,
    height: controlHeight(c, size),
    thickness: edits?.thickness ?? lineTabDefaults.thickness,
    duration: edits?.duration ?? tabDefaults.duration,
  };
}
export function lineTabRole(part: LineTabPart, c: Changes): Role {
  return c.lineTabs?.roles?.[part] ?? lineTabParts[part][1][0];
}

const tabPresets = {
  sm: { padding: 7, icon: 14, inset: 2, gap: 2 },
  md: {},
} satisfies Record<TabSize, Partial<TabGeometry>>;

// Medium edits were originally stored flat. The track owns the outer height.
export function tabRecipe(changes: Changes = {}, size: TabSize = "md") {
  const edits = changes.tabs;
  const geometry = size === "md" ? edits : edits?.sizes?.[size];
  const recipe = { ...tabDefaults, ...tabPresets[size], ...geometry };
  return {
    ...recipe,
    height: controlHeight(changes, size) - 2 * recipe.inset,
    trackRadius: recipe.radius === 0 ? 0 : recipe.radius + recipe.inset,
    duration: edits?.duration ?? tabDefaults.duration,
  };
}
export function tabRole(part: TabPart, changes: Changes): Role {
  if (part === "selection")
    return changes.tabs?.roles?.selection ?? tabParts.selection[1][0];
  const slot = {
    track: "--raised",
    label: "--secondary-ink",
    active: "--foreground",
  } as const;
  return changes.tabs?.roles?.[part] ?? roleFor(slot[part], changes);
}

export const composerParts = Object.keys(composer) as ComposerPart[];
export function composerRole(part: ComposerPart, changes: Changes): Role {
  return changes.composer?.[part] ?? composer[part][1][0];
}
export function composerInputFont(changes: Changes) {
  return changes.type?.reading && !changes.composerText?.input
    ? "var(--type-reading)"
    : textFont(changes.composerText?.input ?? composerText.input);
}
export type Part = keyof typeof sidebar;
export const parts = Object.keys(sidebar) as Part[];
export function assignment(part: Part, c: Changes): Role {
  return c.sidebar?.[part] ?? sidebar[part][1][0];
}
export function usages(role: Role, c: Changes) {
  const tip = tooltipRecipe(c);
  return [
    ...(Object.keys(colorPickerColors) as PickerColor[])
      .filter(key => (c.colorPicker?.[key] ?? colorPickerDefaults[key]) === role)
      .map(key => "Color Picker / " + key),
    ...(Object.keys(toastColors) as (keyof typeof toastColors)[])
      .filter(key => (c.toast?.[key] ?? toastDefaults[key]) === role)
      .map(key => "Toast / " + key.replace(/[A-Z]/g, letter => " " + letter.toLowerCase())),
    ...(tip.fill === role ? ["Tooltip / Background"] : []),
    ...(tip.ink === role ? ["Tooltip / Text"] : []),
    ...sliderPartIds
      .filter((p) => sliderRole(p, c) === role)
      .map((p) => "Slider / " + sliderParts[p][0]),
    ...menuPartIds
      .filter((p) => menuRole(p, c) === role)
      .map((p) => "Menu / " + menuParts[p][0]),
    ...inputPartIds
      .filter((p) => inputRole(p, c) === role)
      .map((p) => "Input / " + inputParts[p][0]),
    ...lineTabPartIds
      .filter((p) => lineTabRole(p, c) === role)
      .map((p) => "Line tabs / " + lineTabParts[p][0]),
    ...selectPartIds
      .filter((p) => selectRole(p, c) === role)
      .map((p) => "Select / " + selectParts[p][0]),
    ...tabPartIds
      .filter((p) => tabRole(p, c) === role)
      .map((p) => "Tabs / " + tabParts[p][0]),
    ...buttonPartIds
      .filter((p) => buttonRole(p, c.button) === role)
      .map((p) => "Button / " + buttonParts[p][0]),
    ...(["bg-inverted-strong", "text-inverted-strong"].includes(role)
      ? ["Button / Solid"]
      : []),
    ...(["overlay-hover", "overlay-disabled", "ring-focus"].includes(role)
      ? ["Button", "Tabs", "Line tabs", "Select", "Input", "Menu"]
      : []),
    ...parts
      .filter((p) => assignment(p, c) === role)
      .map((p) => "Sidebar / " + sidebar[p][0]),
    ...composerParts
      .filter((p) => composerRole(p, c) === role)
      .map((p) => "Composer / " + composer[p][0]),
    ...slotIds.filter((k) => roleFor(k, c) === role).map((k) => slots[k][0]),
  ];
}

export function roleFor(slot: Slot, changes: Changes): Role {
  return changes.surfaces?.[slot] ?? slots[slot][1];
}
export function choices(slot: Slot): Role[] {
  const group = (name: Role) =>
    name.startsWith("bg-neutral")
      ? "surface"
      : name === "text-neutral-normal" ||
          name === "text-neutral-subtle" ||
          name === "text-neutral-strong"
        ? "text"
        : name.startsWith("border-")
          ? "border"
          : name;
  return roleIds.filter((role) => group(role) === group(slots[slot][1]));
}

// Stable source bindings for the existing theme generator. Component and role
// edits must never change which raw value a physical stop starts with.
const sources = {
  "--canvas": ["grey-0", "grey-1000"],
  "--rail": ["grey-25", "grey-975"],
  "--background": ["grey-40", "grey-960"],
  "--raised": ["grey-50", "grey-950"],
  "--hover": ["grey-100", "grey-900"],
  "--selected": ["tint-100", "tint-900"],
  "--foreground": ["grey-925", "grey-75"],
  "--body": ["grey-875", "grey-125"],
  "--secondary-ink": ["grey-700", "grey-300"],
  "--dim": ["grey-650", "grey-350"],
  "--line": ["grey-150", "grey-850"],
  "--border": ["grey-250", "grey-750"],
  "--ring": ["brand-700", "brand-300"],
  "--primary": ["brand-600", "brand-400"],
  "--primary-foreground": ["contrast-0", "contrast-1000"],
  "--primary-hover": ["brand-650", "brand-350"],
} satisfies Record<Source, [string, string]>;
const sourceIds = Object.keys(sources) as Source[];

export const defaultCurve = 25;

const defaultWall = resolveColors(defaultColors);
const defaultSemantic: Record<string, string> = { ...defaultWall.values, ...interactionValues(defaultWall.interactions) };

export function resolveFoundation(
  item: SavedTheme,
  brands: string[],
  changes: Changes,
  generatedStops?: Record<string, string>,
  lightRoles?: Partial<Record<Role, string>>,
  semantic?: Record<string, string>,
) {
  const raw: Record<string, string> = {};
  for (const [index, dark] of [false, true].entries()) {
    const generated = appearanceVariables(item.value, dark, brands[index]);
    for (const slot of sourceIds) raw[sources[slot][index]] = generated[slot];
  }
  // Warp neutral lightness around fixed black and white endpoints.
  // Authored stops are overlaid afterwards, so their IDs and values stay stable.
  const curve = changes.curve ?? defaultCurve;
  if (curve)
    for (const id of Object.keys(raw)) {
      if (!id.startsWith("grey-")) continue;
      const { l, c, h } = new Color(raw[id]).to("oklch");
      const light = l ?? 0;
      raw[id] = colorValue(
        light + (curve / 100) * light * (1 - light) * (2 * light - 1),
        c ?? 0,
        h || 0,
      );
    }
  for (const id of alphaStops) {
    const [color, alpha] = id.split("-");
    raw[id] =
      "rgb(" +
      (color === "white" ? "255 255 255" : "0 0 0") +
      " / " +
      alpha +
      "%)";
  }
  Object.assign(raw, generatedStops);
  const palette = { ...raw, ...changes.raw };
  // Where there is no second-mode mapping, preview the chosen token as-is.
  // Do not manufacture a dark palette by reversing the light ramps.
  const extra: Record<string, string> = {
    "--static-white": staticColors["static-white"],
    "--static-black": staticColors["static-black"],
    "--icon-brand-normal": (semantic ?? defaultSemantic)["--icon-brand-normal"],
  };
  const { rest, hover, dragging } = { ...resizeDefaults, ...changes.resizeHandle };
  for (const mapping of [{ rest, hover, dragging },
    { color: changes.scrollArea?.color, hover: changes.scrollArea?.hover }, changes.sidebar, changes.composer, changes.button?.roles,
    changes.tabs?.roles, changes.lineTabs?.roles, changes.select?.roles, changes.menu?.roles,
    changes.input?.roles, changes.slider?.roles,
    { fill: changes.kbd?.fill, border: changes.kbd?.borderColor, text: changes.kbd?.textColor },
    Object.fromEntries(Object.keys(colorPickerColors).map(key => [key, changes.colorPicker?.[key as PickerColor]])),
    Object.fromEntries(Object.keys(toastColors).map(key => [key, changes.toast?.[key as keyof ToastColors]]))]) {
    for (const role of Object.values(mapping ?? {})) {
      if (!role || role.startsWith("#") || Object.hasOwn(bindings, role)) continue;
      const key = "--" + role;
      if (Object.hasOwn(extra, key)) continue;
      extra[key] = (semantic ?? defaultSemantic)[key];
    }
  }
  function resolve(index: number) {
    const colors = { ...extra } as Record<Slot | `--${Role}`, string>;
    for (const role of roleIds)
      colors[`--${role}`] =
        (index === 0 || role === "ring-focus" ? lightRoles?.[role] : undefined) ??
        palette[(changes.roles?.[role] ?? bindings[role])[index]];
    // Resize handles keep their dark defaults while the editable ramps are light-only.
    if (index === 1) {
      colors["--border-accent-normal"] = defaultSemantic["--border-accent-normal"];
      colors["--border-accent-strong"] = defaultSemantic["--border-accent-strong"];
    }
    for (const slot of slotIds) {
      const role = roleFor(slot, changes);
      colors[slot] = colors[`--${role}`];
    }
    return colors;
  }
  return { raw, palette, changes, light: resolve(0), dark: resolve(1) };
}

export const modes: Mode[] = ["light", "dark"];
export const alphaStops = ["black", "white"].flatMap((color) =>
  [2, 4, 5, 6, 8, 9, 10, 12, 16, 50].map((n) => color + "-" + n),
);
export const primitives = Object.values(sources)
  .flat()
  .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

export function primitiveChoices(role: Role) {
  if (role.startsWith("overlay-")) return alphaStops;
  if (role === "bg-inverted-strong" || role === "text-inverted-strong" || role === "icon-inverted-strong")
    return primitives.filter((id) => id.startsWith("grey-"));
  return primitives;
}

// Validate actual overlapping pairs, not just each token against the page.
const surfaces: Slot[] = ["--canvas", "--background", "--raised", "--selected"];
const checks: [Slot, Slot[], number][] = [
  ["--foreground", surfaces, 4.5],
  ["--dim", surfaces, 4.5],
  ["--secondary-ink", surfaces, 4.5],
  ["--body", ["--canvas", "--selected"], 4.5],
  ["--primary-foreground", ["--primary"], 4.5],
  ["--ring", surfaces, 3],
];
function ratios(colors: Record<Slot, string>) {
  const luminance = {} as Record<Slot, number>;
  for (const slot of slotIds)
    luminance[slot] = new Color(colors[slot]).luminance;
  return (a: Slot, b: Slot) => {
    const x = luminance[a] + 0.05,
      y = luminance[b] + 0.05;
    return Math.max(x / y, y / x);
  };
}

type ResolvedColors = ReturnType<typeof resolveFoundation>["light"];
export function contrastChecks(colors: ResolvedColors) {
  const ratio = ratios(colors);
  const results = checks.flatMap(([ink, fills, min]) =>
    fills.map((fill) => ({
      ink,
      fill,
      min,
      score: ratio(ink, fill),
      state: "Rest",
    })),
  );
  for (const fill of [...surfaces, "--primary"] as const) {
    const ink = fill === "--primary" ? "--primary-foreground" : "--foreground";
    for (const state of ["hover", "pressed"] as const) {
      const bg = compositeColor(
        colors["--overlay-hover"],
        colors[fill],
      );
      results.push({
        ink,
        fill,
        min: 4.5,
        score: contrastRatio(colors[ink], bg),
        state,
      });
      if (fill !== "--primary")
        results.push({
          ink: "--ring",
          fill,
          min: 3,
          score: contrastRatio(colors["--ring"], bg),
          state,
        });
    }
  }
  return results;
}

export function selectionCss(choice?: Role) {
  return !choice || choice === "overlay-selected"
    ? "var(--overlay-selected, var(--bg-neutral-strong))"
    : "var(--" + choice + ")";
}

function selectedFill(colors: Record<`--${Role}`, string>, base: string, choice?: Role) {
  const fill = colors[`--${choice ?? "overlay-selected"}`] ?? colors["--bg-neutral-strong"];
  return new Color(fill).alpha === 1 ? fill : compositeColor(fill, base);
}

export function sidebarChecks(
  colors: ResolvedColors,
  changes: Changes,
) {
  const get = (part: Part) => colors[`--${assignment(part, changes)}`];
  const results: { name: string; role: Role; score: number; min: number }[] =
    [];
  function check(
    part: Part,
    state: string,
    ink: string,
    fill: string,
    min = 4.5,
  ) {
    results.push({
      name: sidebar[part][0] + " · " + state,
      role: assignment(part, changes),
      score: contrastRatio(ink, fill),
      min,
    });
  }
  const base = get("background");
  check("title", "Rest", get("title"), base);
  check("divider", "Rest", get("divider"), base, 1.01);
  const field = changes.sidebarOptions?.search === "Input";
  const inputFill = inputRecipe(changes).variant === "soft"
    ? colors[`--${inputRole("fill", changes)}`] : colors["--bg-neutral"];
  const search = field ? inputFill : base;
  for (const state of ["Rest", "Hover", "Pressed"] as const) {
    const bg = state === "Rest" ? search : compositeColor(get("hover"), search);
    const fill = changes.kbd?.fill;
    const role = kbdInk(colors, changes.kbd);
    if (role) {
      results.push({ name: "Search shortcut · " + state, role, min: 4.5,
        score: contrastRatio(colors[`--${role}`], fill ? colors[`--${fill}`] : bg) });
    } else {
      check("count", state, get("count"), bg);
    }
    if (field) {
      const ink = state === "Rest" ? "label" : "active";
      check(ink, "Search · " + state, get(ink), bg);
      check("focus", "Search · " + state, get("focus"), bg, 3);
    }
  }
  const selection = selectedFill(colors, base, changes.sidebar?.selection);
  check("selection", "Rest", selection, base, 1.01);
  for (const selected of [false, true]) {
    const fill = selected ? selection : base;
    const hover = compositeColor(get("hover"), fill);
    const prefix = selected ? "Selected · " : "";
    if (!selected) {
      check("hover", "Rest", hover, fill, 1.01);
    }
    for (const [state, bg] of [
      ["Rest", fill],
      ["Hover", hover],
      ["Pressed", hover],
    ]) {
      if (selected && state === "Hover") continue;
      const label = selected || state !== "Rest" ? "active" : "label";
      check(label, prefix + state, get(label), bg);
      check("focus", prefix + state, get("focus"), bg, 3);
    }
  }
  return results;
}

export function composerChecks(colors: ResolvedColors, changes: Changes) {
  const get = (part: ComposerPart) =>
    colors[`--${composerRole(part, changes)}`];
  const base = get("background");
  const results: { name: string; role: Role; score: number; min: number }[] =
    [];
  function check(part: ComposerPart, fill = base, state = "Rest", min = 4.5) {
    results.push({
      name: composer[part][0] + " · " + state,
      role: composerRole(part, changes),
      score: contrastRatio(get(part), fill),
      min,
    });
  }
  check("border", base, "Rest", 1.01);
  const selection = selectedFill(colors, base, changes.composer?.selection);
  results.push({ name: composer.selection[0] + " · Rest", role: composerRole("selection", changes),
    score: contrastRatio(selection, base), min: 1.01 });
  check("input");
  check("input", get("selection"), "Inline code");
  check("placeholder");
  check("controls", base, "Rest", 3);
  results.push({ name: "Links", role: "text-accent-normal", min: 4.5,
    score: contrastRatio(colors["--text-accent-normal"], base) });
  check("icon", get("action"), "Rest", 3);
  check(
    "icon",
    compositeColor(colors["--overlay-hover"], get("action")),
    "Hover", 3,
  );
  check(
    "icon",
    compositeColor(colors["--overlay-hover"], get("action")),
    "Pressed", 3,
  );
  check("action", base, "Rest", 1.01);
  for (const selected of [false, true]) {
    const fill = selected ? selection : base;
    const prefix = selected ? "Selected · " : "";
    for (const [state, bg] of [
      ["Rest", fill],
      ["Hover", compositeColor(get("hover"), fill)],
      ["Pressed", compositeColor(get("hover"), fill)],
    ]) {
      check("active", bg, prefix + state, 3);
      check("focus", bg, prefix + state, 3);
    }
  }
  results.push(...variantChecks(colors, changes, "ghost", base));
  return results;
}

function variantChecks(
  colors: ResolvedColors,
  changes: Changes,
  variant: ButtonVariant,
  surface: string,
) {
  const result = [];
  const solid = variant === "solid";
  const role = solid ? "text-inverted-strong" : buttonRole(variant, changes.button);
  const fill = solid
    ? colors["--bg-inverted-strong"]
    : variant === "soft"
      ? colors[`--${buttonRole("fill", changes.button)}`]
      : surface;
  for (const state of ["rest", "hover", "pressed", "disabled"] as const) {
    let paint = colors[`--${role}`];
    let bg = fill;
    if (state === "hover" || state === "pressed") {
      bg = compositeColor(colors["--overlay-hover"], fill);
    } else if (state === "disabled") {
      const layer = colors["--overlay-disabled"];
      paint = compositeColor(layer, compositeColor(paint, fill));
      bg = compositeColor(layer, fill);
    }
    result.push({
      variant,
      state,
      name: variant + " / " + state,
      role,
      min: state === "disabled" ? 0 : 4.5,
      score: contrastRatio(paint, bg),
    });
  }
  return result;
}

export function buttonChecks(colors: ResolvedColors, changes: Changes) {
  return buttonVariants.flatMap((variant) =>
    variantChecks(colors, changes, variant, colors["--canvas"]),
  );
}

export function tabChecks(colors: ResolvedColors, changes: Changes) {
  const checks: { name: string; role: Role; score: number; min: number }[] = [];
  const track = colors[`--${tabRole("track", changes)}`];
  const selection = tabRole("selection", changes);
  const active = selectedFill(colors, track, changes.tabs?.roles?.selection);
  checks.push({
    name: "Selection on track",
    role: selection,
    min: 1.01,
    score: contrastRatio(active, track),
  });
  for (const selected of [false, true]) {
    const fill = selected ? active : track;
    const prefix = selected ? "Selected" : "Unselected";
    for (const state of ["rest", "hover", "pressed"] as const) {
      if (selected && state === "hover") continue;
      const bg =
        state === "rest"
          ? fill
          : compositeColor(colors["--overlay-hover"], fill);
      const role = tabRole(
        selected || state !== "rest" ? "active" : "label",
        changes,
      );
      checks.push({
        name: prefix + " / " + state,
        role,
        min: 4.5,
        score: contrastRatio(colors[`--${role}`], bg),
      });
      checks.push({
        name: prefix + " focus / " + state,
        role: "ring-focus",
        min: 3,
        score: contrastRatio(colors["--ring-focus"], bg),
      });
    }
  }
  return checks;
}

export function lineTabChecks(colors: ResolvedColors, c: Changes) {
  const checks = [];
  for (const state of ["rest", "hover", "pressed"] as const) {
    const bg =
      state === "rest"
        ? colors["--canvas"]
        : compositeColor(colors["--overlay-hover"], colors["--canvas"]);
    for (const part of lineTabPartIds) {
      if (state !== "rest" && part === "label") continue;
      if (state === "hover" && part === "indicator") continue;
      const role = lineTabRole(part, c);
      checks.push({
        name: lineTabParts[part][0] + " / " + state,
        role,
        min: part === "indicator" ? 3 : 4.5,
        score: contrastRatio(colors[`--${role}`], bg),
      });
    }
  }
  return checks;
}

export function tooltipChecks(colors: ResolvedColors, c: Changes) {
  const { ink, fill } = tooltipRecipe(c);
  return [
    {
      role: ink,
      name: "Text",
      min: 4.5,
      score: contrastRatio(colors[`--${ink}`], colors[`--${fill}`]),
    },
  ];
}
export function sliderChecks(colors: ResolvedColors, c: Changes) {
  const rail = colors[`--${sliderRole("rail", c)}`];
  return (["fill", "handle"] as const).map((part) => {
    const role = sliderRole(part, c);
    const paint = colors[`--${role}`];
    return {
      role,
      name: sliderParts[part][0],
      min: 3,
      score: Math.min(
        contrastRatio(paint, rail),
        contrastRatio(paint, colors["--canvas"]),
      ),
    };
  });
}

export function inputChecks(colors: ResolvedColors, c: Changes) {
  const base =
    c.input?.variant === "soft"
      ? colors[`--${inputRole("fill", c)}`]
      : colors["--canvas"];
  const checks = [];
  for (const state of ["rest", "hover", "active"] as const) {
    const bg = state === "hover" ? compositeColor(colors["--overlay-hover"], base) : base;
    for (const part of ["value", "placeholder", "icon"] as const) {
      const role = inputRole(part, c);
      checks.push({
        role,
        name: inputParts[part][0] + " / " + state,
        min: part === "icon" ? 3 : 4.5,
        score: contrastRatio(colors[`--${role}`], bg),
      });
    }
  }
  checks.push({
    role: "ring-focus" as const,
    name: "Focus",
    min: 3,
    score: contrastRatio(colors["--ring-focus"], colors["--canvas"]),
  });
  return checks;
}

export function menuChecks(colors: ResolvedColors, c: Changes) {
  const base = colors[`--${menuRole("fill", c)}`];
  const checks = [];
  for (const state of ["rest", "hover", "pressed"] as const) {
    const bg =
      state === "rest"
        ? base
        : compositeColor(colors["--overlay-hover"], base);
    for (const part of ["item", "icon"] as const) {
      if (part === "icon" && c.menu?.icons === false) continue;
      const role = menuRole(part, c);
      checks.push({
        role,
        name: menuParts[part][0] + " / " + state,
        min: part === "item" ? 4.5 : 3,
        score: contrastRatio(colors[`--${role}`], bg),
      });
    }
  }
  checks.push({
    role: "ring-focus" as const,
    name: "Focus",
    min: 3,
    score: contrastRatio(colors["--ring-focus"], base),
  });
  return checks;
}

export function selectChecks(colors: ResolvedColors, c: Changes) {
  const fill = (p: SelectPart) => colors[`--${selectRole(p, c)}`];
  const surface = colors[`--${composerRole("background", c)}`];
  const trigger = c.select?.variant === "soft" ? fill("fill") : surface;
  const checks = [];
  for (const [name, part, base] of [
    ["Trigger", "label", trigger],
    [
      "Design System",
      "label",
      c.select?.variant === "soft" ? fill("fill") : colors["--canvas"],
    ],
    ["Option", "item", fill("menu")],
    ["Selected", "active", selectedFill(colors, fill("menu"), c.select?.roles?.selection)],
  ] as const) {
    for (const state of ["rest", "hover", "pressed"] as const) {
      const bg =
        state === "rest"
          ? base
          : compositeColor(colors["--overlay-hover"], base);
      checks.push({
        name: name + " / " + state,
        role: selectRole(part, c),
        min: 4.5,
        score: contrastRatio(fill(part), bg),
      });
    }
  }
  checks.push({
    name: "Trigger focus",
    role: "ring-focus" as const,
    min: 3,
    score: contrastRatio(colors["--ring-focus"], surface),
  });
  return checks;
}

export function failures(
  item: SavedTheme,
  pair: ReturnType<typeof resolveFoundation>,
) {
  const issues: string[] = [];
  for (const mode of modes) {
    const colors = pair[mode];
    const prefix = item.name + " / " + mode + " · ";
    const ratio = ratios(colors);
    const lighter =
      new Color(colors["--bg-inverted-strong"]).luminance >
      new Color(colors["--canvas"]).luminance;
    if (lighter !== (mode === "dark") || ratio("--primary", "--canvas") < 3)
      issues.push(prefix + "Inverted fill must oppose the canvas");
    for (const part of ["fill", "border"] as const) {
      if (
        contrastRatio(
          colors[`--${buttonRole(part, pair.changes.button)}`],
          colors["--canvas"],
        ) < 1.01
      )
        issues.push(
          prefix +
            "Button / " +
            buttonParts[part][0] +
            " disappears against workspace",
        );
    }
    for (const [component, checks] of [
      ["Button", buttonChecks(colors, pair.changes)],
      ["Tabs", tabChecks(colors, pair.changes)],
      ["Line tabs", lineTabChecks(colors, pair.changes)],
      ["Select", selectChecks(colors, pair.changes)],
      ["Input", inputChecks(colors, pair.changes)],
      ["Tooltip", tooltipChecks(colors, pair.changes)],
      ["Slider", sliderChecks(colors, pair.changes)],
      ["Menu", menuChecks(colors, pair.changes)],
      ["Sidebar", sidebarChecks(colors, pair.changes)],
      ["Composer", composerChecks(colors, pair.changes)],
    ] as const)
      for (const check of checks) {
        if (check.score < check.min)
          issues.push(
            prefix +
              component +
              " / " +
              check.name +
              ": " +
              check.score.toFixed(2) +
              " / " +
              check.min +
              ":1",
          );
      }
    for (const { ink, fill, min, score, state } of contrastChecks(colors)) {
      if (score < min)
        issues.push(
          prefix +
            slots[ink][0] +
            " on " +
            slots[fill][0] +
            " (" +
            state +
            ")" +
            ": " +
            score.toFixed(2) +
            " / " +
            min +
            ":1",
        );
    }
    const ramp = [
      "--bg-neutral",
      "--bg-neutral-subtle",
      "--bg-neutral-normal",
      "--bg-neutral-strong",
    ] as const;
    let previous = new Color(colors[ramp[0]]).luminance;
    for (const step of ramp.slice(1)) {
      const next = new Color(colors[step]).luminance;
      if (mode === "light" ? next >= previous : next <= previous)
        issues.push(prefix + step.slice(2) + " must increase neutral emphasis");
      previous = next;
    }
    if (ratio("--foreground", "--canvas") < ratio("--dim", "--canvas"))
      issues.push(prefix + "Metadata outranks headings");
    const emphasis = (role: "text-neutral-subtle" | "text-neutral-normal" | "text-neutral-strong") =>
      contrastRatio(colors[`--${role}`], colors["--canvas"]);
    if (
      emphasis("text-neutral-strong") <= emphasis("text-neutral-normal") ||
      emphasis("text-neutral-normal") <= emphasis("text-neutral-subtle")
    )
      issues.push(
        prefix + "Text contrast must increase from subtle to normal to strong",
      );
    for (const [a, b] of [
      ["--selected", "--raised"],
      ["--line", "--canvas"],
      ["--border", "--raised"],
      ["--border", "--background"],
      ["--line", "--raised"],
    ] as const)
      if (ratio(a, b) < 1.01)
        issues.push(
          prefix + slots[a][0] + " disappears against " + slots[b][0],
        );
  }
  return issues;
}

// v1 used "normal" for the base. Translate once, before validating assignments.
function migrateFoundations(c: Changes) {
  const rename = (role: string) => {
    switch (role) {
      case "bg-neutral-normal":
        return "bg-neutral";
      case "bg-neutral-interactive":
        return "bg-neutral-normal";
      case "bg-neutral-interactive-hover":
        return "bg-neutral-strong";
      default:
        return role;
    }
  };
  if (c.roles)
    c.roles = Object.fromEntries(
      Object.entries(c.roles)
        .filter(([id]) => id !== "bg-brand-strong-hover")
        .map(([id, refs]) => [rename(id), refs]),
    );
  for (const key of ["sidebar", "composer", "surfaces"] as const) {
    if (!c[key]) continue;
    c[key] = Object.fromEntries(
      Object.entries(c[key])
        .filter(
          ([id]) => !["--hover", "--primary-hover", "actionHover"].includes(id),
        )
        .map(([id, role]) => [id, rename(role)]),
    );
  }
  // A sparse override can collide with an adjacent step in the new scale.
  const t = c.typography;
  if (t && typeIssues(t).length) {
    t.sizes = {
      xs: 11,
      sm: 14,
      md: 15,
      lg: 16,
      xl: 22,
      "2xl": 24,
      "3xl": 28,
      "4xl": 36,
      ...t.sizes,
    };
    t.weights = { regular: 350, medium: 450, strong: 500, ...t.weights };
    t.leading = { tight: 1.15, normal: 1.45, relaxed: 1.55, ...t.leading };
  }
}

function validComponentText(text: ComponentText) {
  return (
    text &&
    compactSteps.includes(text.size) &&
    typeof text.weight === "string" &&
    Object.hasOwn(weights, text.weight) &&
    typeof text.line === "string" &&
    (text.line === "auto" || Object.hasOwn(leading, text.line))
  );
}

function validTabIcons(icons: unknown, options: readonly string[]) {
  return (
    !!icons &&
    typeof icons === "object" &&
    !Array.isArray(icons) &&
    Object.entries(icons).every(
      ([id, name]) =>
        options.includes(id) &&
        (name === null ||
          (typeof name === "string" && /^[a-zA-Z-]{1,40}$/.test(name))),
    )
  );
}

function validTabs(edits: TabEdits, geometryOnly = false) {
  if (!edits || typeof edits !== "object" || Array.isArray(edits)) return false;
  for (const [key, value] of Object.entries(edits)) {
    if (
      geometryOnly &&
      key !== "text" &&
      (!Object.hasOwn(tabRanges, key) || key === "duration")
    )
      return false;
    if (key === "text") {
      if (!edits.text || !validComponentText(edits.text)) return false;
    } else if (key === "size") {
      if (!edits.size || !controlSizes.includes(edits.size)) return false;
    } else if (key === "layout") {
      if (!edits.layout || !tabLayouts.includes(edits.layout)) return false;
    } else if (key === "sizes") {
      if (
        !edits.sizes ||
        typeof edits.sizes !== "object" ||
        Array.isArray(edits.sizes)
      )
        return false;
      for (const [id, recipe] of Object.entries(edits.sizes))
        if ((id !== "sm" && id !== "lg") || !validTabs(recipe, true))
          return false;
    } else if (key === "icons") {
      if (!validTabIcons(edits.icons, spaces)) return false;
    } else if (key === "roles") {
      if (
        !edits.roles ||
        typeof edits.roles !== "object" ||
        Array.isArray(edits.roles)
      )
        return false;
      for (const [id, role] of Object.entries(edits.roles)) {
        if (
          !Object.hasOwn(tabParts, id) ||
          !savedChoice(tabParts[id as TabPart][1], role)
        )
          return false;
      }
    } else {
      if (!Object.hasOwn(tabRanges, key) || typeof value !== "number")
        return false;
      const [min, max, step] = tabRanges[key as keyof typeof tabRanges];
      if (
        !Number.isFinite(value) ||
        value < min ||
        value > max ||
        (value - min) % step
      )
        return false;
    }
  }
  return true;
}

function validControlSizes(sizes: ButtonEdits["sizes"], icon: readonly number[] = controlRanges.icon) {
  if (sizes === undefined) return true;
  if (!sizes || typeof sizes !== "object" || Array.isArray(sizes)) return false;
  for (const [id, recipe] of Object.entries(sizes)) {
    if (
      !Object.hasOwn(buttonDefaults, id) ||
      !recipe ||
      !validComponentText(recipe.text)
    )
      return false;
    for (const [key, [min, max, step]] of Object.entries({ ...controlRanges, icon })) {
      const value = recipe[key as keyof typeof controlRanges];
      if (
        !Number.isFinite(value) ||
        value < min ||
        value > max ||
        (value - min) % step
      )
        return false;
    }
  }
  return true;
}

function inRange(value: number, [min, max, step]: readonly number[]) {
  return (
    Number.isInteger(value) &&
    value >= min &&
    value <= max &&
    (value - min) % step === 0
  );
}

function validLineTabs(edits: LineTabEdits) {
  if (
    !edits ||
    typeof edits !== "object" ||
    Array.isArray(edits) ||
    (edits.layout !== undefined && !tabLayouts.includes(edits.layout)) ||
    (edits.icons !== undefined && !validTabIcons(edits.icons, componentTabs)) ||
    (edits.size !== undefined && !controlSizes.includes(edits.size)) ||
    (edits.thickness !== undefined &&
      !inRange(edits.thickness, lineTabRanges.thickness)) ||
    (edits.duration !== undefined &&
      !inRange(edits.duration, lineTabRanges.duration))
  )
    return false;
  for (const obj of [edits.sizes, edits.roles]) {
    if (
      obj !== undefined &&
      (!obj || typeof obj !== "object" || Array.isArray(obj))
    )
      return false;
  }
  for (const [size, recipe] of Object.entries(edits.sizes ?? {})) {
    if (
      !Object.hasOwn(controlHeights, size) ||
      !recipe ||
      !validComponentText(recipe.text) ||
      !inRange(recipe.padding, lineTabRanges.padding) ||
      (recipe.icon !== undefined && !inRange(recipe.icon, tabRanges.icon)) ||
      (recipe.iconGap !== undefined &&
        !inRange(recipe.iconGap, tabRanges.iconGap)) ||
      (recipe.lineGap !== undefined &&
        !inRange(recipe.lineGap, lineTabRanges.lineGap)) ||
      !inRange(recipe.gap, lineTabRanges.gap)
    )
      return false;
  }
  return Object.entries(edits.roles ?? {}).every(
    ([id, role]) =>
      Object.hasOwn(lineTabParts, id) &&
      savedChoice(lineTabParts[id as LineTabPart][1], role),
  );
}

function validSettings(
  edits: object,
  ranges: Record<string, readonly number[]>,
  extra: (key: string, value: unknown) => boolean,
) {
  return (
    !!edits &&
    typeof edits === "object" &&
    !Array.isArray(edits) &&
    Object.entries(edits).every(([key, value]) =>
      Object.hasOwn(ranges, key)
        ? inRange(value, ranges[key])
        : extra(key, value),
    )
  );
}
function validTooltip(edits: TooltipEdits) {
  return validSettings(edits, tooltipRanges, (key, value) =>
    key === "variant"
      ? value === "Neutral" || value === "Inverted"
      : key === "text" && validComponentText(edits.text!),
  );
}
function validSlider(edits: SliderEdits) {
  return validSettings(
    edits,
    sliderRanges,
    (key, value) =>
      key === "roles" &&
      !!value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      Object.entries(value).every(
        ([id, role]) =>
          Object.hasOwn(sliderParts, id) &&
          savedChoice(sliderParts[id as SliderPart][1], role),
      ),
  );
}
function validMenu(edits: MenuEdits) {
  return validSettings(edits, {}, (key) => {
    switch (key) {
      case "size":
        return !!edits.size && controlSizes.includes(edits.size);
      case "sizes":
        return validControlSizes(edits.sizes);
      case "icons":
        return typeof edits.icons === "boolean";
      case "surface":
        return (
          !!edits.surface &&
          validSettings(edits.surface, menuRanges, () => false)
        );
      case "roles":
        return (
          !!edits.roles &&
          validSettings(
            edits.roles,
            {},
            (part, role) =>
              Object.hasOwn(menuParts, part) &&
              savedChoice(menuParts[part as MenuPart][1], role),
          )
        );
      default:
        return false;
    }
  });
}
function validInput(edits: InputEdits) {
  if (
    !edits ||
    typeof edits !== "object" ||
    Array.isArray(edits) ||
    !validControlSizes(edits.sizes) ||
    (edits.size !== undefined && !controlSizes.includes(edits.size)) ||
    (edits.variant !== undefined && !inputVariants.includes(edits.variant)) ||
    (edits.activeShadow !== undefined && !validSettings(edits.activeShadow, inputShadowRanges, () => false)) ||
    (edits.duration !== undefined &&
      !inRange(edits.duration, tabRanges.duration))
  )
    return false;
  const roles = edits.roles;
  return (
    roles === undefined ||
    (!!roles &&
      typeof roles === "object" &&
      !Array.isArray(roles) &&
      Object.entries(roles).every(
        ([id, role]) =>
          Object.hasOwn(inputParts, id) &&
          savedChoice(inputParts[id as InputPart][1], role),
      ))
  );
}

function validSelect(edits: SelectEdits) {
  if (
    !edits ||
    typeof edits !== "object" ||
    Array.isArray(edits) ||
    !validControlSizes(edits.sizes, selectIconRange) ||
    (edits.size !== undefined && !controlSizes.includes(edits.size)) ||
    (edits.variant !== undefined && !selectVariants.includes(edits.variant))
  )
    return false;
  for (const size of Object.values(edits.sizes ?? {})) {
    if (
      size.triggerGap !== undefined &&
      !inRange(size.triggerGap, triggerGapRange)
    )
      return false;
  }
  for (const obj of [edits.roles, edits.icons, edits.menu]) {
    if (
      obj !== undefined &&
      (!obj || typeof obj !== "object" || Array.isArray(obj))
    )
      return false;
  }
  for (const [id, role] of Object.entries(edits.roles ?? {})) {
    if (
      !Object.hasOwn(selectParts, id) ||
      !savedChoice(selectParts[id as SelectPart][1], role)
    )
      return false;
  }
  for (const [id, glyph] of Object.entries(edits.icons ?? {})) {
    if (
      !destinations.some((d) => d === id) ||
      (glyph !== null &&
        (typeof glyph !== "string" || !/^[a-zA-Z-]{1,40}$/.test(glyph)))
    )
      return false;
  }
  for (const [id, value] of Object.entries(edits.menu ?? {})) {
    if (!Object.hasOwn(menuRanges, id)) return false;
    const [min, max, step] = menuRanges[id as keyof typeof menuRanges];
    if (
      !Number.isInteger(value) ||
      value < min ||
      value > max ||
      (value - min) % step
    )
      return false;
  }
  return true;
}

function validButton(edits: ButtonEdits) {
  if (!validControlSizes(edits.sizes)) return false;
  for (const [key, role] of Object.entries(edits.roles ?? {})) {
    if (
      !Object.hasOwn(buttonParts, key) ||
      !savedChoice(buttonParts[key as ButtonPart][1], role)
    )
      return false;
  }
  const m = edits.motion;
  return (
    !m ||
    (Number.isFinite(m.duration) &&
      m.duration >= 0 &&
      m.duration <= 300 &&
      Number.isFinite(m.press) &&
      m.press >= 94 &&
      m.press <= 100)
  );
}

// A previously valid sparse edit can now cross a neighbouring default.
// Keep the former values only for the affected scale, then validate normally.
export function preserveOverrides(c: Changes) {
  // Split the original navigation recipe without losing saved row overrides.
  const nav = c.sectionNavigation;
  if (nav && typeof nav === "object" && !Array.isArray(nav)) {
    for (const key of ["text", "indent", "horizontal", "vertical"] as const) {
      if (!Object.hasOwn(nav, key)) continue;
      c.navigationItem ??= {};
      if (!Object.hasOwn(c.navigationItem, key)) Object.assign(c.navigationItem, { [key]: Reflect.get(nav, key) });
      Reflect.deleteProperty(nav, key);
    }
    if ("guide" in nav && typeof nav.guide === "boolean") {
      c.accordion ??= {};
      c.accordion.category ??= {};
      c.accordion.category.guide ??= nav.guide;
      delete nav.guide;
    }
    if (!Object.keys(nav).length) delete c.sectionNavigation;
  }
  // Early Accordion drafts stored a midpoint that has since become text-xs.
  for (const level of accordionLevels) {
    const text = c.accordion?.[level]?.text;
    if (text && String(text.size) === "xs-sm") text.size = "xs";
  }
  const category = c.accordion?.category;
  if (category && typeof category === "object" && "horizontal" in category && typeof category.horizontal === "number") {
    category.left ??= category.horizontal;
    category.right ??= category.horizontal;
    delete category.horizontal;
  }
  const t = c.typography;
  if (!t) return;
  if (t.sizes && typeIssues({ sizes: t.sizes }).length) {
    const prior = { xs: 12, sm: 14, md: 16, lg: 18, ...t.sizes };
    if (prior.sm <= prior.xs && t.sizes.xs === undefined) prior.xs = 11;
    if (!typeIssues({ sizes: prior }).length) t.sizes = prior;
  }
  if (t.sizes && typeIssues({ sizes: t.sizes }).length)
    t.sizes = { lg: 17, xl: 22, "2xl": 28, "3xl": 36, "4xl": 48, ...t.sizes };
  if (t.leading && typeIssues({ leading: t.leading }).length)
    t.leading = { relaxed: 1.55, ...t.leading };
}

const oldNames: Record<string, Role> = {
  "text-subtle": "text-neutral-subtle", "text-normal": "text-neutral-normal",
  "text-strong": "text-neutral-strong", "border-subtle": "border-neutral-subtle",
  "border-normal": "border-neutral-normal", "border-emphasis": "border-neutral-strong",
  "bg-inverted": "bg-inverted-strong", "bg-neutral-inverted": "bg-inverted-strong",
  "text-inverted": "text-inverted-strong", "icon-inverted": "icon-inverted-strong",
  "text-on-brand": "text-inverted-strong", "overlay-pressed": "overlay-hover",
  "overlay-inverted-hover": "overlay-hover", "overlay-inverted-selected": "overlay-selected",
};

export function canonicalRole(role: Role): Role {
  if (Object.hasOwn(oldNames, role)) return oldNames[role];
  return role.replace(/^(text|icon|border)-(neutral|positive|negative|brand|warning|accent)-inverted-/, "$1-inverted-")
    .replace(/^bg-(positive|negative|brand|warning|accent)-inverted$/, "bg-inverted-strong")
    .replace(/^(text|icon|bg|border)-warning-/, "$1-neutral-") as Role;
}

function colorAssignments(c: Changes) {
  return [c.surfaces, c.sidebar, c.composer, c.colorPicker, c.scrollArea, c.resizeHandle, c.button?.roles, c.tabs?.roles, c.lineTabs?.roles,
    c.select?.roles, c.menu?.roles, c.input?.roles, c.slider?.roles, c.kbd, c.toast];
}

export function upgradeColorNames(c: Changes) {
  if (c.sidebar) Reflect.deleteProperty(c.sidebar, "pressed");
  if (c.composer) Reflect.deleteProperty(c.composer, "pressed");
  if (c.composer && (c.composer.icon as string) === "text-on-brand") c.composer.icon = "icon-inverted-strong";
  for (const map of colorAssignments(c)) {
    if (!map) continue;
    for (const [key, value] of Object.entries(map))
      if (typeof value === "string") Reflect.set(map, key, canonicalRole(value as Role));
  }
  if (c.roles) for (const [old, current] of Object.entries(oldNames)) {
    if (!Object.hasOwn(c.roles, old)) continue;
    if (old !== "overlay-pressed") c.roles[current] ??= Reflect.get(c.roles, old);
    Reflect.deleteProperty(c.roles, old);
  }
}

// Validate the legacy recipes before discarding the retired Large geometry.
// Medium already has its own settings and may not fit a Large recipe.
export function upgradeTabSizes(c: Changes) {
  function upgrade(edits: TabEdits | LineTabEdits) {
    if ((edits.size as ControlSize | undefined) === "lg") edits.size = "md";
    if (edits.sizes && Object.hasOwn(edits.sizes, "lg")) {
      Reflect.deleteProperty(edits.sizes, "lg");
      if (!Object.keys(edits.sizes).length) delete edits.sizes;
    }
  }
  if (c.tabs && validTabs(c.tabs)) upgrade(c.tabs);
  if (c.lineTabs && validLineTabs(c.lineTabs)) upgrade(c.lineTabs);
}

export function readChanges(raw: string | null, legacy = false): Changes {
  try {
    const c: Changes = JSON.parse(raw ?? "{}");
    if (
      !c ||
      typeof c !== "object" ||
      (c.curve !== undefined &&
        (!Number.isFinite(c.curve) || Math.abs(c.curve) > 40)) ||
      (c.family && !Object.hasOwn(families, c.family))
    )
      return {};
    upgradeColorNames(c);
    if (legacy) migrateFoundations(c);
    else preserveOverrides(c);
    // Retire the state role before validation without overriding the strong ramp.
    const retired: string = "bg-neutral-selected";
    if (c.roles) Reflect.deleteProperty(c.roles, retired);
    for (const assignments of [
      c.tabs?.roles,
      c.sidebar,
      c.composer,
      c.surfaces,
    ]) {
      if (!assignments) continue;
      for (const [key, role] of Object.entries(assignments)) {
        if (role === retired)
          Reflect.set(assignments, key, "bg-neutral-strong");
      }
    }
    if (c.composer?.action === "bg-brand-strong") delete c.composer.action;
    if (c.surfaces?.["--primary"] === "bg-brand-strong")
      delete c.surfaces["--primary"];
    // Old heights were per component, and tabs measured the inner segment.
    // Keep every other saved decision when adopting the shared outer sizes.
    for (const recipe of [
      c.tabs,
      ...Object.values(c.tabs?.sizes ?? {}),
      ...Object.values(c.button?.sizes ?? {}),
    ]) {
      if (recipe && typeof recipe === "object")
        Reflect.deleteProperty(recipe, "height");
    }
    if (
      c.heights &&
      (typeof c.heights !== "object" ||
        Array.isArray(c.heights) ||
        Object.entries(c.heights).some(
          ([key, value]) =>
            !Object.hasOwn(controlHeights, key) ||
            !Number.isInteger(value) ||
            value < heightRange[0] ||
            value > heightRange[1],
        ))
    )
      delete c.heights;
    if (c.button && !validButton(c.button)) delete c.button;
    if (c.tabs !== undefined && !validTabs(c.tabs)) delete c.tabs;
    if (c.lineTabs !== undefined && !validLineTabs(c.lineTabs))
      delete c.lineTabs;
    upgradeTabSizes(c);
    if (c.select !== undefined && !validSelect(c.select)) delete c.select;
    if (c.input !== undefined && !validInput(c.input)) delete c.input;
    // Retire the previous Studio experiments without losing unrelated edits.
    if (c.toast && typeof c.toast === "object") {
      for (const key of ["closePosition", "errorProgress", "successProgress", "neutralProgress"])
        Reflect.deleteProperty(c.toast, key);
    }
    for (const key of ["toast", "kbd"] as const) {
      const edits = c[key];
      if (edits !== undefined && !validSettings(edits, key === "toast" ? toastRanges : kbdRanges,
        (field, value) => key === "kbd" && (field === "fill" || field === "borderColor" || field === "textColor")
          ? savedChoice(kbdColors[field], value)
          : field === "text" ? validComponentText(edits.text!)
          : key === "toast" && validToastOption(field, value))) delete c[key];
    }
    if (c.accordion !== undefined && !validSettings(c.accordion, {}, (level, settings) =>
      accordionLevels.includes(level as AccordionLevel) && validSettings(settings as object, accordionRanges[level as AccordionLevel],
        (key, value) => {
          if (key === "glyph") return value === null || iconNames.includes(value as DrawingName);
          if (key === "placement") return value === "Start" || value === "End";
          if (key === "easing") return typeof value === "string" && Object.hasOwn(accordionEasings, value);
          if (["expanded", "exclusive", "guide"].includes(key)) return typeof value === "boolean";
          return key === "text" && validComponentText(value as ComponentText);
        }))) delete c.accordion;
    if (c.sectionNavigation !== undefined && !validSettings(c.sectionNavigation, sectionRanges, () => false))
      delete c.sectionNavigation;
    if (c.scrollArea !== undefined && !validSettings(c.scrollArea, scrollRanges,
      (key, value) => (key === "color" || key === "hover") && scrollColors.includes(value as Role)))
      delete c.scrollArea;
    if (c.resizeHandle !== undefined && !validSettings(c.resizeHandle, resizeRanges,
      (key, value) => key === "appearance" ? resizeStyles.some(style => style === value) :
        ["rest", "hover", "dragging"].includes(key) && resizeColors.includes(value as Role)))
      delete c.resizeHandle;
    if (c.navigationItem !== undefined && !validSettings(c.navigationItem, itemRanges,
      (key, value) => key === "guide" ? typeof value === "boolean" :
        key === "text" && validComponentText(value as ComponentText))) delete c.navigationItem;
    if (c.colorPicker !== undefined && !validSettings(c.colorPicker, colorPickerRanges, (key, value) =>
      key === "text" ? validComponentText(value as ComponentText) :
        Object.hasOwn(colorPickerColors, key) && colorPickerColors[key as PickerColor].includes(value as Role)
    )) delete c.colorPicker;
    if (c.tooltip !== undefined && !validTooltip(c.tooltip)) delete c.tooltip;
    if (c.slider !== undefined && !validSlider(c.slider)) delete c.slider;
    if (c.menu !== undefined && !validMenu(c.menu)) delete c.menu;
    if (c.sidebarLayout !== undefined && !validSettings(c.sidebarLayout, sidebarRanges, () => false))
      delete c.sidebarLayout;
    if (c.sidebarOptions !== undefined && !validSidebarOptions(c.sidebarOptions))
      delete c.sidebarOptions;
    if (c.typography && !validEdits(c.typography)) return {};
    for (const [defaults, edits] of [
      [sidebarText, c.sidebarText],
      [composerText, c.composerText],
    ] as const)
      for (const [part, text] of Object.entries(edits ?? {})) {
        if (!Object.hasOwn(defaults, part) || !validComponentText(text))
          return {};
      }
    for (const [id, v] of Object.entries(c.type ?? {})) {
      if (
        !Object.hasOwn(oldLimits, id) ||
        ![v.size, v.weight, v.leading].every(Number.isFinite) ||
        v.size < 12 ||
        v.size > oldLimits[id as keyof typeof oldLimits] ||
        v.weight < 300 ||
        v.weight > 900 ||
        v.leading < 1 ||
        v.leading > 2
      )
        return {};
    }
    for (const [name, value] of Object.entries(c.raw ?? {}))
      if (
        !primitives.includes(name) ||
        typeof value !== "string" ||
        !/^#[0-9a-f]{6}$/i.test(value)
      )
        return {};
    for (const [id, pair] of Object.entries(c.roles ?? {}))
      if (
        !roleIds.includes(id as BoundRole) ||
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        !pair.every((p) => primitiveChoices(id as Role).includes(p))
      )
        return {};
    const rail = c.surfaces?.["--rail"];
    if (
      rail &&
      !c.sidebar?.background &&
      (sidebar.background[1] as readonly Role[]).includes(rail)
    )
      c.sidebar = { ...c.sidebar, background: rail };
    if (c.surfaces) delete c.surfaces["--rail"];
    for (const [slot, role] of Object.entries(c.surfaces ?? {}))
      if (
        !slotIds.includes(slot as Slot) ||
        !choices(slot as Slot).includes(role)
      )
        return {};
    for (const [key, role] of Object.entries(c.sidebar ?? {})) {
      if (
        !parts.includes(key as Part) ||
        !savedChoice(sidebar[key as Part][1], role)
      )
        return {};
    }
    for (const [key, role] of Object.entries(c.composer ?? {})) {
      if (
        !composerParts.includes(key as ComposerPart) ||
        !savedChoice(composer[key as ComposerPart][1], role)
      )
        return {};
    }
    return c;
  } catch {
    return {};
  }
}
