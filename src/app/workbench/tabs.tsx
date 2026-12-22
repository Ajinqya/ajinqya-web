import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  spaces,
  componentTabs,
  lineTabDefaults,
  lineTabRecipe,
  lineTabRole,
  tabRecipe,
  workspaceTabDefaults,
  tabRole,
  selectionCss,
  textFont,
  type Changes,
  type LineTabEdits,
  type TabEdits,
} from "@/lib/workbench-foundations";
import { glyph, isGlyph, type Glyph } from "./icon-picker";
import { Tooltip } from "./controls";
import s from "./workspace.module.css";

export { spaces };
type Space = (typeof spaces)[number];
const defaults = {
  All: "Sidebar",
  Personal: "Home",
  Clueso: "monitor",
} as const;
function resolveIcons<T extends string>(
  options: readonly T[],
  initial: Record<T, Glyph>,
  overrides?: Partial<Record<T, string | null>>,
) {
  const icons: Record<T, Glyph | null> = { ...initial };
  for (const option of options) {
    const name: string | null | undefined = overrides?.[option];
    if (name === null || isGlyph(name)) icons[option] = name;
  }
  return icons;
}
export function spaceIcons(edits?: TabEdits) {
  return resolveIcons(spaces, defaults, edits?.icons);
}
export function lineIcons(edits?: LineTabEdits) {
  return resolveIcons(
    componentTabs,
    {
      Button: "plus",
      Tabs: "Lab",
      Select: "chevrons-up-down",
      Input: "Notes",
      Count: "Drafts", Tag: "Drafts", Avatar: "Settings", Modal: "overlapping-squares", "File picker": "plus", Textarea: "Drafts",
      Tooltip: "Attention",
      Toast: "circle-check",
      KBD: "overlapping-squares",
      "Color Picker": "swatches",
      Slider: "Settings",
      Menu: "chevrons-up-down",
      "Navigation item": "arrow-right",
      "Resize handle": "split-panel",
      "Scroll area": "chevrons-up-down",
      Accordion: "chevrons-up-down",
      "Section navigation": "Sidebar",
      Sidebar: "Sidebar",
      Composer: "Drafts",
    },
    edits?.icons,
  );
}

export function TabRules({
  changes,
  sample = false,
  scope,
}: {
  changes: Changes;
  sample?: boolean;
  scope?: "baseline" | "candidate" | `corner-${number}` | "corner-draft";
}) {
  const root =
    "." + s.shell + (scope ? " [data-study=" + scope + "]" : "") +
    (sample ? " ." + s.tabSamples : "") + " ." + s.tabs;
  const line = lineTabRecipe(changes);
  const rule = root + "[data-line]";
  const geometry = (selector: string, v: ReturnType<typeof tabRecipe>) => `
    ${selector} {
      gap:${v.gap}px; padding:${v.inset}px; border-radius:${v.trackRadius}px;
      --slide:${v.duration}ms; --pad:${v.padding}px; --tab-height:${v.height}px;
      --tab-icon:${v.icon}px; --tab-icon-gap:${v.iconGap}px;
    }
    ${selector} > span {border-radius:${v.radius}px}
    ${selector} button {font:${textFont(v.text)};min-height:var(--tab-height);border-radius:${v.radius}px}
  `;
  return (
    <style>{`
      ${geometry(root, tabRecipe(changes))}
      ${geometry(root + "[data-workspace]", tabRecipe(changes, changes.tabs?.size ?? workspaceTabDefaults.size))}
      ${root} {background:var(--${tabRole("track", changes)})}
      ${root} > span {background:${selectionCss(changes.tabs?.roles?.selection)}}
      ${root} button {
        color:var(--${tabRole("label", changes)});
      }
      ${root} button:is([aria-pressed=true],[aria-selected=true],:enabled:hover,:enabled:active,[data-state=Hover],[data-state=Pressed]) {
        color:var(--${tabRole("active", changes)}); background:transparent;
      }
      ${rule} {
        gap:${line.gap}px; padding:0; background:transparent; border-radius:0;
        --slide:${line.duration}ms; --pad:${line.padding}px; --tab-height:${line.height}px;
        --tab-icon:${line.icon}px; --tab-icon-gap:${line.iconGap}px; --line-gap:${line.lineGap}px;
        --underline:${line.thickness}px solid var(--${lineTabRole("indicator", changes)});
      }
      ${rule} > span {background:transparent;border-radius:0;border-bottom:var(--underline);z-index:1}
      ${rule} button {font:${textFont(line.text)};color:var(--${lineTabRole("label", changes)});border-radius:0;height:var(--tab-height)}
      ${rule} button:is([aria-pressed=true],[aria-selected=true],:enabled:hover,:enabled:active,[data-state=Hover],[data-state=Pressed]){
        color:var(--${lineTabRole("active", changes)});
      }
    `}</style>
  );
}

export function SpaceTabs({
  edits,
  ...props
}: {
  edits?: TabEdits;
  label: string;
  value: Space;
  change: (next: Space) => void;
  state?: string;
}) {
  const icons = spaceIcons(edits);
  const layout = edits?.layout ?? workspaceTabDefaults.layout;
  return (
    <Tabs {...props} options={spaces} workspace icons={icons} layout={layout}
      iconSize={tabRecipe({ tabs: edits }, edits?.size ?? workspaceTabDefaults.size).icon} />
  );
}

type ComponentTab = (typeof componentTabs)[number];
export function ComponentTabs({
  edits,
  ...props
}: {
  edits?: LineTabEdits;
  label: string;
  value: ComponentTab;
  change: (value: ComponentTab) => void;
  children?: ReactNode;
  state?: string;
}) {
  return (
    <Tabs
      {...props}
      variant="line"
      options={componentTabs}
      icons={lineIcons(edits)}
      iconSize={lineTabRecipe({ lineTabs: edits }).icon}
      layout={edits?.layout ?? lineTabDefaults.layout}
    />
  );
}

// Panels use tab semantics. Single-choice filters remain labelled button groups.
export function Tabs<T extends string>({
  variant = "segmented",
  label,
  options,
  value,
  change,
  children,
  state,
  workspace,
  disabled,
  icons,
  iconSize,
  layout = "Label",
}: {
  variant?: "segmented" | "line";
  label: string;
  options: readonly T[];
  value: T | null;
  change: (next: T) => void;
  children?: ReactNode;
  state?: string;
  workspace?: boolean;
  disabled?: boolean;
  icons?: Record<T, Glyph | null>;
  iconSize?: number;
  layout?: TabEdits["layout"];
}) {
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const panels = children != null;
  const index = value === null ? -1 : options.indexOf(value);
  // Preview hover on a different choice without moving the selection.
  const previewIndex = state === "Hover" ? (index + 1) % options.length : index;
  const position = useCallback(() => {
    const group = track.current!;
    const indicator = group.firstElementChild as HTMLElement;
    const current = group.querySelector<HTMLButtonElement>(
      "[aria-pressed=true], [aria-selected=true]",
    );
    if (!current) return;
    indicator.style.transform =
      "translate(" + current.offsetLeft + "px," + current.offsetTop + "px)";
    indicator.style.width = current.offsetWidth + "px";
    indicator.style.height = current.offsetHeight + "px";
    if (
      group.hasAttribute("data-line") &&
      group.scrollWidth > group.clientWidth
    ) {
      const left = current.offsetLeft;
      const right = left + current.offsetWidth;
      if (left < group.scrollLeft) group.scrollLeft = left;
      else if (right > group.scrollLeft + group.clientWidth)
        group.scrollLeft = right - group.clientWidth;
    }
  }, []);
  // Gap and inset edits can move the selection without resizing any element.
  useLayoutEffect(position);
  useLayoutEffect(() => {
    const group = track.current!;
    const resize = new ResizeObserver(position);
    resize.observe(group);
    group
      .querySelectorAll("button")
      .forEach((button) => resize.observe(button));
    return () => resize.disconnect();
  }, [position, options.length]);

  return (
    <>
      <div
        ref={track}
        className={s.tabs}
        data-line={variant === "line" || undefined}
        data-workspace={workspace || undefined}
        role={panels ? "tablist" : "group"}
        aria-label={label}
        onKeyDown={(event) => {
          const buttons = event.currentTarget.querySelectorAll("button");
          const i = Array.from(buttons).indexOf(
            event.target as HTMLButtonElement,
          );
          const count = options.length;
          let next: number;
          switch (event.key) {
            case "ArrowLeft":
              next = (i + count - 1) % count;
              break;
            case "ArrowRight":
              next = (i + 1) % count;
              break;
            case "Home":
              next = 0;
              break;
            case "End":
              next = count - 1;
              break;
            default:
              return;
          }
          event.preventDefault();
          buttons[next].focus();
          if (panels) change(options[next]);
        }}
      >
        <span aria-hidden="true" hidden={index < 0} />
        {options.map((option, i) => {
          const name = layout === "Label" ? null : icons?.[option];
          const iconOnly = !!name && layout === "Icon only";
          const icon = name && (
            <span className={s.tabGlyph} key={name}>
              {glyph(name, iconSize)}
            </span>
          );
          const content = (
            <>
              {layout !== "Trailing" && icon}
              {!iconOnly && option}
              {layout === "Trailing" && icon}
            </>
          );
          return (
            <Tooltip key={option} label={iconOnly ? option : undefined}>
              <button
                type="button"
                disabled={disabled}
                role={panels ? "tab" : undefined}
                aria-label={iconOnly ? option : undefined}
                data-icon-only={iconOnly || undefined}
                id={panels ? id + "-tab-" + i : undefined}
                aria-controls={panels ? id + "-panel" : undefined}
                aria-selected={panels ? index === i : undefined}
                aria-pressed={panels ? undefined : index === i}
                tabIndex={panels && index !== i ? -1 : 0}
                data-state={i === previewIndex ? state : undefined}
                onClick={() => change(option)}
              >
                {variant === "line" ? (
                  <span className={s.lineContent}>{content}</span>
                ) : (
                  content
                )}
              </button>
            </Tooltip>
          );
        })}
      </div>
      {panels && (
        <div role="tabpanel" id={id + "-panel"} aria-labelledby={id + "-tab-" + index} hidden={index < 0}>
          {index >= 0 && children}
        </div>
      )}
    </>
  );
}
