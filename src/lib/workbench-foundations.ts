import Color from "colorjs.io";
import { compositeColor, contrastRatio } from "./color-foundations";
import { appearanceVariables, type SavedTheme } from "./appearance";
import { baseFont, colorValue } from "./brand";

export const families = {
  "Overused Grotesk": baseFont,
  Aspekta: "var(--font-aspekta), sans-serif",
  System: "system-ui, sans-serif",
};

// IDs describe size, never the HTML element or the component using it.
export const weights = { regular: 300, medium: 400, strong: 470 };
export const leading = { tight: 1.15, normal: 1.4, relaxed: 1.55 };
export const scale = {
  xs: [11, "relaxed", "Last updated"],
  sm: [14, "relaxed", "Captures"],
  md: [16, "relaxed", "Review the latest changes"],
  lg: [17, "normal", "What makes an interface feel expensive?"],
  xl: [22, "normal", "Design principles"],
  "2xl": [28, "tight", "Appearance"],
  "3xl": [36, "tight", "Today"],
  "4xl": [48, "tight", "Today"],
} as const satisfies Record<
  string,
  readonly [number, keyof typeof leading, string]
>;
export type Step = keyof typeof scale;
export const minTextSize = (id: Step) => (id === "xs" ? 11 : 12);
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
    valid(edits.sizes, scale, minTextSize("xs"), 48) &&
    steps.every(
      (id) => (edits.sizes?.[id] ?? scale[id][0]) >= minTextSize(id),
    ) &&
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
  "--selected": ["Selected controls and themes", "bg-neutral-strong"],
  "--foreground": ["Headings and entered text", "text-normal"],
  "--body": ["Entry titles", "text-normal"],
  "--secondary-ink": ["Control labels", "text-subtle"],
  "--dim": ["Metadata and placeholders", "text-subtle"],
  "--line": ["Separators", "border-subtle"],
  "--border": ["Control boundaries", "border-normal"],
  "--ring": ["Focus, links and active icons", "ring-focus"],
  "--primary": ["Action fill", "bg-inverted"],
  "--primary-foreground": ["Action label", "text-inverted"],
} as const satisfies Record<Slot, readonly [string, string]>;
export const slotIds = Object.keys(slots) as Slot[];
export const bindings = {
  "bg-neutral": ["grey-0", "grey-1000"],
  "bg-neutral-subtle": ["grey-25", "grey-975"],
  "bg-neutral-normal": ["grey-50", "grey-950"],
  "bg-neutral-strong": ["grey-100", "grey-900"],
  "bg-inverted": ["grey-1000", "grey-0"],
  "text-inverted": ["grey-0", "grey-1000"],
  "text-normal": ["grey-925", "grey-75"],
  "text-subtle": ["grey-650", "grey-350"],
  "text-strong": ["grey-1000", "grey-0"],
  "border-subtle": ["grey-150", "grey-850"],
  "border-normal": ["grey-250", "grey-750"],
  "overlay-hover": ["black-4", "white-5"],
  "overlay-pressed": ["black-8", "white-9"],
  "ring-focus": ["brand-700", "brand-300"],
  "bg-brand-strong": ["brand-600", "brand-400"],
  "text-on-brand": ["contrast-0", "contrast-1000"],
} as const;
export type Role = keyof typeof bindings;
export const roleIds = Object.keys(bindings) as Role[];
export type Changes = {
  heights?: Partial<Record<ControlSize, number>>;
  button?: ButtonEdits;
  tabs?: TabEdits;
  family?: keyof typeof families;
  type?: LegacyType;
  typography?: TypeEdits;
  raw?: Record<string, string>;
  curve?: number;
  roles?: Partial<Record<Role, [string, string]>>;
  sidebar?: Partial<Record<Part, Role>>;
  sidebarText?: Partial<typeof sidebarText>;
  composerText?: Partial<typeof composerText>;
  composer?: Partial<Record<ComposerPart, Role>>;
  surfaces?: Partial<Record<Source, Role>>;
};

const text = ["text-normal", "text-subtle", "text-strong"] as const;
const quietText = ["text-subtle", "text-normal", "text-strong"] as const;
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
  fill: [
    "Soft fill",
    ["bg-neutral-strong", "bg-neutral-normal", "bg-neutral-subtle"],
  ],
  border: ["Outline border", ["border-subtle", "border-normal"]],
  soft: ["Soft label", text],
  outline: ["Outline label", text],
  ghost: ["Ghost label", text],
} as const satisfies Record<string, readonly [string, readonly Role[]]>;
export type ButtonPart = keyof typeof buttonParts;
export const buttonPartIds = Object.keys(buttonParts) as ButtonPart[];
export const buttonMotion = { duration: 150, press: 99 };
export type ButtonEdits = {
  sizes?: Partial<Record<ControlSize, ButtonGeometry>>;
  roles?: Partial<Record<ButtonPart, Role>>;
  motion?: typeof buttonMotion;
};
export function buttonRole(part: ButtonPart, edits?: ButtonEdits): Role {
  return edits?.roles?.[part] ?? buttonParts[part][1][0];
}

export function controlSizeIssues(c: Changes) {
  const t = typography(c.typography);
  const lineHeight = (text: ComponentText) =>
    t.size(text.size) *
    t.leading[text.line === "auto" ? t.line(text.size) : text.line];
  const issues: string[] = [];
  let previous = 0;
  for (const id of controlSizes) {
    const height = controlHeight(c, id);
    const button = c.button?.sizes?.[id] ?? buttonDefaults[id];
    const tab = tabRecipe(c, id);
    if (height <= previous)
      issues.push("Control heights must increase from sm to lg");
    if (Math.max(lineHeight(button.text), button.icon) > height - 2)
      issues.push("Button " + id + " is too short for its label or icon");
    if (Math.max(lineHeight(tab.text), tab.icon) > tab.height)
      issues.push("Tabs " + id + ": reduce the inset, label or icon size");
    previous = height;
  }
  return issues;
}
export const sidebar = {
  background: [
    "Background",
    [
      "bg-neutral-subtle",
      "bg-neutral",
      "bg-neutral-normal",
      "bg-neutral-strong",
    ],
  ],
  divider: ["Divider", ["border-subtle", "border-normal"]],
  title: ["Title", text],
  label: ["Label", text],
  count: ["Count at rest", quietText],
  active: ["Active label", text],
  selection: [
    "Selection",
    [
      "bg-neutral-strong",
      "bg-neutral-normal",
      "bg-neutral",
      "bg-neutral-subtle",
    ],
  ],
  hover: ["Hover", ["overlay-hover"]],
  pressed: ["Pressed", ["overlay-pressed"]],
  focus: ["Focus", ["ring-focus"]],
} as const satisfies Record<string, readonly [string, readonly Role[]]>;
export const composer = {
  background: [
    "Background",
    [
      "bg-neutral-normal",
      "bg-neutral-subtle",
      "bg-neutral",
      "bg-neutral-strong",
    ],
  ],
  border: ["Border", ["border-normal", "border-subtle"]],
  input: ["Input", text],
  placeholder: ["Placeholder", quietText],
  controls: ["Controls", quietText],
  active: ["Active control", text],
  selection: ["Selected tool", sidebar.selection[1]],
  hover: sidebar.hover,
  pressed: sidebar.pressed,
  focus: sidebar.focus,
  action: ["Send", ["bg-inverted"]],
  icon: ["Send icon", ["text-inverted"]],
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
  duration: 150,
  text: { size: "xs", weight: "medium", line: "auto" } as ComponentText,
};
export const workspaceTabDefaults = { size: "sm", layout: "Leading" } as const;
export const spaces = ["All", "Personal", "Clueso"] as const;
export const tabLayouts = [
  "Label",
  "Leading",
  "Trailing",
  "Icon only",
] as const;
type TabGeometry = Omit<typeof tabDefaults, "duration">;
export type TabEdits = Partial<typeof tabDefaults> & {
  roles?: Partial<Record<TabPart, Role>>;
  sizes?: Partial<Record<"sm" | "lg", Partial<TabGeometry>>>;
  size?: ControlSize;
  layout?: (typeof tabLayouts)[number];
  icons?: Partial<Record<(typeof spaces)[number], string | null>>;
};

const tabPresets = {
  sm: { padding: 7, icon: 14, inset: 2, gap: 2 },
  md: {},
  lg: {
    padding: 14,
    icon: 16,
    iconGap: 8,
    inset: 4,
    gap: 4,
    text: { size: "sm", weight: "regular", line: "auto" },
  },
} satisfies Record<ControlSize, Partial<TabGeometry>>;

// Medium edits were originally stored flat. The track owns the outer height.
export function tabRecipe(changes: Changes = {}, size: ControlSize = "md") {
  const edits = changes.tabs;
  const geometry = size === "md" ? edits : edits?.sizes?.[size];
  const recipe = { ...tabDefaults, ...tabPresets[size], ...geometry };
  return {
    ...recipe,
    height: controlHeight(changes, size) - 2 * recipe.inset,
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
export type Part = keyof typeof sidebar;
export const parts = Object.keys(sidebar) as Part[];
export function assignment(part: Part, c: Changes): Role {
  return c.sidebar?.[part] ?? sidebar[part][1][0];
}
export function usages(role: Role, c: Changes) {
  return [
    ...tabPartIds
      .filter((p) => tabRole(p, c) === role)
      .map((p) => "Tabs / " + tabParts[p][0]),
    ...buttonPartIds
      .filter((p) => buttonRole(p, c.button) === role)
      .map((p) => "Button / " + buttonParts[p][0]),
    ...(["bg-inverted", "text-inverted"].includes(role)
      ? ["Button / Solid"]
      : []),
    ...(["overlay-hover", "overlay-pressed", "ring-focus"].includes(role)
      ? ["Button", "Tabs"]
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
export function choices(slot: Slot) {
  const group = (name: Role) =>
    name.startsWith("bg-neutral")
      ? "surface"
      : name === "text-normal" ||
          name === "text-subtle" ||
          name === "text-strong"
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

export function resolveFoundation(
  item: SavedTheme,
  brands: string[],
  changes: Changes,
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
  const palette = { ...raw, ...changes.raw };
  function resolve(index: number) {
    const colors = {} as Record<Slot | `--${Role}`, string>;
    for (const role of roleIds)
      colors[`--${role}`] =
        palette[(changes.roles?.[role] ?? bindings[role])[index]];
    for (const slot of slotIds) {
      const role = roleFor(slot, changes);
      colors[slot] = colors[`--${role}`];
    }
    // An inverted fill needs the other mode's translucent ink, not a new ramp.
    const opposite = (role: "overlay-hover" | "overlay-pressed") =>
      palette[(changes.roles?.[role] ?? bindings[role])[1 - index]];
    return {
      ...colors,
      "--opposite-hover": opposite("overlay-hover"),
      "--opposite-pressed": opposite("overlay-pressed"),
    };
  }
  return { raw, palette, changes, light: resolve(0), dark: resolve(1) };
}

export const modes: Mode[] = ["light", "dark"];
export const alphaStops = ["black", "white"].flatMap((color) =>
  [2, 4, 5, 6, 8, 9, 10, 12, 16].map((n) => color + "-" + n),
);
export const primitives = Object.values(sources)
  .flat()
  .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

export function primitiveChoices(role: Role) {
  if (role.startsWith("overlay-")) return alphaStops;
  if (role === "bg-inverted" || role === "text-inverted")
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
  ["--ring", ["--canvas", "--background", "--raised", "--selected"], 4.5],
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
function stateLayer(
  colors: ResolvedColors,
  inverted: boolean,
  state: "hover" | "pressed",
) {
  return inverted
    ? colors[`--opposite-${state}`]
    : colors[`--overlay-${state}`];
}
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
        stateLayer(colors, fill === "--primary", state),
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

export function sidebarChecks(
  colors: Record<`--${Role}`, string>,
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
  check("selection", "Rest", get("selection"), base, 1.01);
  for (const selected of [false, true]) {
    const fill = selected ? get("selection") : base;
    const hover = compositeColor(get("hover"), fill);
    const pressed = compositeColor(get("pressed"), fill);
    const prefix = selected ? "Selected · " : "";
    check("hover", prefix + "Rest", hover, fill, 1.01);
    check("pressed", prefix + "Hover", pressed, hover, 1.01);
    for (const [state, bg] of [
      ["Rest", fill],
      ["Hover", hover],
      ["Pressed", pressed],
    ]) {
      const label = selected || state !== "Rest" ? "active" : "label";
      check(label, prefix + state, get(label), bg);
      if (label === "label") check("count", prefix + state, get("count"), bg);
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
  check("selection", base, "Rest", 1.01);
  check("input");
  check("input", get("selection"), "Inline code");
  check("placeholder");
  check("controls");
  check("focus", base, "Links");
  check("icon", get("action"));
  check(
    "icon",
    compositeColor(colors["--opposite-hover"], get("action")),
    "Hover",
  );
  check(
    "icon",
    compositeColor(colors["--opposite-pressed"], get("action")),
    "Pressed",
  );
  check("action", base, "Rest", 1.01);
  for (const selected of [false, true]) {
    const fill = selected ? get("selection") : base;
    const prefix = selected ? "Selected · " : "";
    for (const [state, bg] of [
      ["Rest", fill],
      ["Hover", compositeColor(get("hover"), fill)],
      ["Pressed", compositeColor(get("pressed"), fill)],
    ]) {
      check("active", bg, prefix + state);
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
  const role = solid ? "text-inverted" : buttonRole(variant, changes.button);
  const fill = solid
    ? colors["--bg-inverted"]
    : variant === "soft"
      ? colors[`--${buttonRole("fill", changes.button)}`]
      : surface;
  for (const state of ["rest", "hover", "pressed", "disabled"] as const) {
    const ink = state === "disabled" ? "text-subtle" : role;
    const bg =
      state === "disabled"
        ? solid || variant === "soft"
          ? colors["--bg-neutral-normal"]
          : surface
        : state === "rest"
          ? fill
          : compositeColor(stateLayer(colors, solid, state), fill);
    result.push({
      variant,
      state,
      name: variant + " / " + state,
      role: ink,
      min: 4.5,
      score: contrastRatio(colors[`--${ink}`], bg),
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
  checks.push({
    name: "Selection on track",
    role: selection,
    min: 1.01,
    score: contrastRatio(colors[`--${selection}`], track),
  });
  for (const selected of [false, true]) {
    const fill = selected ? colors[`--${selection}`] : track;
    const prefix = selected ? "Selected" : "Unselected";
    for (const state of ["rest", "hover", "pressed"] as const) {
      const bg =
        state === "rest"
          ? fill
          : compositeColor(colors[`--overlay-${state}`], fill);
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
      new Color(colors["--bg-inverted"]).luminance >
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
    if (
      new Color(colors["--overlay-pressed"]).alpha <=
      new Color(colors["--overlay-hover"]).alpha
    )
      issues.push(prefix + "Pressed opacity must exceed hover");
    for (const [component, checks] of [
      ["Button", buttonChecks(colors, pair.changes)],
      ["Tabs", tabChecks(colors, pair.changes)],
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
    const emphasis = (role: "text-subtle" | "text-normal" | "text-strong") =>
      contrastRatio(colors[`--${role}`], colors["--canvas"]);
    if (
      emphasis("text-strong") <= emphasis("text-normal") ||
      emphasis("text-normal") <= emphasis("text-subtle")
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
      if (
        !edits.icons ||
        typeof edits.icons !== "object" ||
        Array.isArray(edits.icons)
      )
        return false;
      for (const [space, name] of Object.entries(edits.icons)) {
        if (
          !spaces.some((s) => s === space) ||
          (name !== null &&
            (typeof name !== "string" || !/^[a-zA-Z-]{1,40}$/.test(name)))
        )
          return false;
      }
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
          !(tabParts[id as TabPart][1] as readonly Role[]).includes(role)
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

function validButton(edits: ButtonEdits) {
  for (const [id, recipe] of Object.entries(edits.sizes ?? {})) {
    if (!Object.hasOwn(buttonDefaults, id) || !validComponentText(recipe.text))
      return false;
    for (const [key, [min, max, step]] of Object.entries(controlRanges)) {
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
  for (const [key, role] of Object.entries(edits.roles ?? {})) {
    if (
      !Object.hasOwn(buttonParts, key) ||
      !(buttonParts[key as ButtonPart][1] as readonly Role[]).includes(role)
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
    if (legacy) migrateFoundations(c);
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
    if (c.composer?.icon === "text-on-brand") delete c.composer.icon;
    if (c.surfaces?.["--primary"] === "bg-brand-strong")
      delete c.surfaces["--primary"];
    if (c.surfaces?.["--primary-foreground"] === "text-on-brand")
      delete c.surfaces["--primary-foreground"];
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
        !roleIds.includes(id as Role) ||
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
        !(sidebar[key as Part][1] as readonly Role[]).includes(role)
      )
        return {};
    }
    for (const [key, role] of Object.entries(c.composer ?? {})) {
      if (
        !composerParts.includes(key as ComposerPart) ||
        !(composer[key as ComposerPart][1] as readonly Role[]).includes(role)
      )
        return {};
    }
    return c;
  } catch {
    return {};
  }
}
