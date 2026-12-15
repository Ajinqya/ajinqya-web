import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import {
  spaces,
  tabRecipe,
  workspaceTabDefaults,
  tabRole,
  textFont,
  type Changes,
  type TabEdits,
} from "@/lib/workbench-foundations";
import { glyph, isGlyph, type Glyph } from "./icon-picker";
import s from "./workspace.module.css";

export { spaces };
type Space = (typeof spaces)[number];
const defaults = {
  All: "Sidebar",
  Personal: "Home",
  Clueso: "monitor",
} as const;
export function spaceIcons(edits?: TabEdits) {
  const icons: Record<Space, Glyph | null> = { ...defaults };
  for (const space of spaces) {
    const name = edits?.icons?.[space];
    if (name === null || isGlyph(name)) icons[space] = name;
  }
  return icons;
}

export function TabRules({
  changes,
  sample = false,
}: {
  changes: Changes;
  sample?: boolean;
}) {
  const root =
    "." + s.shell + (sample ? " ." + s.tabSamples : "") + " ." + s.tabs;
  const geometry = (selector: string, v: ReturnType<typeof tabRecipe>) => `
    ${selector} {
      gap:${v.gap}px; padding:${v.inset}px; border-radius:${v.radius + (v.radius ? 1 : 0)}px;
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
      ${root} > span {background:var(--${tabRole("selection", changes)})}
      ${root} button {
        color:var(--${tabRole("label", changes)});
      }
      ${root} button:is([aria-pressed=true],[aria-selected=true],:hover,:active,[data-state=Hover],[data-state=Pressed]) {
        color:var(--${tabRole("active", changes)}); background:transparent;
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
    <Tabs
      {...props}
      options={spaces}
      workspace
      isIconOnly={(space) => layout === "Icon only" && !!icons[space]}
      renderOption={(space) => {
        const name = icons[space];
        if (!name || layout === "Label") return space;
        const icon = (
          <span className={s.tabGlyph} key={name}>
            {glyph(name)}
          </span>
        );
        if (layout === "Icon only") return icon;
        return layout === "Leading" ? (
          <>
            {icon}
            {space}
          </>
        ) : (
          <>
            {space}
            {icon}
          </>
        );
      }}
    />
  );
}

// Panels use tab semantics. Single-choice filters remain labelled button groups.
export function Tabs<T extends string>({
  label,
  options,
  value,
  change,
  children,
  state,
  workspace,
  isIconOnly,
  renderOption,
}: {
  label: string;
  options: readonly T[];
  value: T | null;
  change: (next: T) => void;
  children?: ReactNode;
  state?: string;
  workspace?: boolean;
  isIconOnly?: (option: T) => boolean;
  renderOption?: (option: T) => ReactNode;
}) {
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const panels = children != null;
  const index = value === null ? -1 : options.indexOf(value);
  useLayoutEffect(() => {
    const group = track.current!;
    const indicator = group.firstElementChild as HTMLElement;
    const buttons = group.querySelectorAll("button");
    const current = buttons[index];
    if (!current) return;
    function position() {
      indicator.style.transform =
        "translate(" + current.offsetLeft + "px," + current.offsetTop + "px)";
      indicator.style.width = current.offsetWidth + "px";
      indicator.style.height = current.offsetHeight + "px";
    }
    position();
    const resize = new ResizeObserver(position);
    resize.observe(group);
    buttons.forEach((button) => resize.observe(button));
    return () => resize.disconnect();
  }, [index, options.length]);

  return (
    <>
      <div
        ref={track}
        className={s.tabs}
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
        {options.map((option, i) => (
          <button
            key={option}
            type="button"
            role={panels ? "tab" : undefined}
            aria-label={renderOption ? option : undefined}
            data-icon-only={isIconOnly?.(option) || undefined}
            title={renderOption ? option : undefined}
            id={panels ? id + "-tab-" + i : undefined}
            aria-controls={panels ? id + "-panel-" + i : undefined}
            aria-selected={panels ? index === i : undefined}
            aria-pressed={panels ? undefined : index === i}
            tabIndex={panels && index !== i ? -1 : 0}
            data-state={i === index ? state : undefined}
            onClick={() => change(option)}
          >
            {renderOption ? renderOption(option) : option}
          </button>
        ))}
      </div>
      {panels &&
        options.map((option, i) => (
          <div
            key={option}
            role="tabpanel"
            id={id + "-panel-" + i}
            aria-labelledby={id + "-tab-" + i}
            hidden={index !== i}
          >
            {index === i && children}
          </div>
        ))}
    </>
  );
}
