import { useState, type CSSProperties } from "react";
import { Properties, PropertyActions } from "./studio-properties";
import { Icon } from "@/components/ui/icon";
import { workbenchDirection } from "@/lib/design-studio";
import {
  assignment,
  controlHeight,
  modes,
  sidebar,
  sidebarBoundaries,
  sidebarChecks,
  sidebarDefaults,
  sidebarDividers,
  sidebarRanges,
  sidebarText,
  sidebarVariables,
  noticeVariables,
  type Changes,
  type ComponentText,
  type Part,
  type SidebarBoundary,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { Button, ButtonRules } from "./button";
import { TextChoice, ColorChoice, Range } from "./component-fields";
import { Controls } from "./controls";
import { IconPicker, isGlyph } from "./icon-picker";
import { Sidebar, type View } from "./sidebar";
import { Tabs } from "./tabs";
import s from "./workspace.module.css";
import x from "./studio.module.css";

const sampleCollections = ["Design inspiration", "Product ideas", "Notes on typography and spacing"];
const boundaries = {
  ...sidebarBoundaries,
  ...Object.fromEntries(sampleCollections.map((_, i) => ["collection-" + (i + 1), "Collection " + (i + 1)])),
} as Record<SidebarBoundary, string>;

const layoutLabels = {
  width: "Width", height: "Row height", collection: "Collection height",
  padding: "Row padding", gap: "Icon gap", spacing: "Row gap", radius: "Row radius",
  searchGap: "Gap after Search", leadingIcon: "Leading icons", buttonIcon: "Button icons",
  toggleIcon: "Toggle icon size", avatarSize: "Avatar size", avatarRadius: "Avatar radius",
};

export function SidebarEditor({ theme }: { theme: Theme }) {
  const { changes, pair } = theme;
  const [state, setState] = useState("Live");
  const [collapsed, collapse] = useState(false);
  const [current, select] = useState<{ view: View; collection?: string; tool?: boolean }>({ view: "Home" });
  return (
    <>
      <div className={s.buttonOptions}>
        <Tabs
          label="Sidebar state"
          options={["Live", "Hover", "Pressed", "Focus"]}
          value={state}
          change={setState}
        />
        <small>{state === "Live" ? "Choose a destination or collapse the sidebar." : "Previewing " + state.toLowerCase() + " on Stream."}</small>
      </div>
      <div className={s.sidebarSamples} data-study="candidate">
        <ButtonRules scope="candidate" changes={changes} />
        {modes.map((mode) => {
          const style = {
            ...pair[mode], ...sidebarVariables(changes), ...noticeVariables(changes, pair[mode], mode),
            "--control-height-md": controlHeight(changes, "md") + "px",
          } as CSSProperties;
          const checks = sidebarChecks(pair[mode], changes).filter(
            (c) => c.min === 4.5,
          );
          const weakest = checks.reduce((a, b) => (a.score < b.score ? a : b));
          return (
            <div key={mode}>
              <small title={weakest.name}>
                {mode} · {weakest.score.toFixed(2)}:1 min
              </small>
              <div style={style}>
                <Controls changes={changes} style={style}>
                  <Sidebar
                    theme={{ ...theme, style }}
                    view={current.view}
                    hash={current.tool ? "#design-system" : ""}
                    collection={current.collection ?? ""}
                    collections={sampleCollections}
                    collapsed={collapsed}
                    toggle={() => collapse(value => !value)}
                    go={(view, collection) => select({ view, collection })}
                    preview={{
                      mode,
                      state: state.toLowerCase(),
                      openDesign: () => select({ view: "Home", tool: true }),
                    }}
                  />
                </Controls>
              </div>
            </div>
          );
        })}
      </div>
      <Properties>
        <SidebarControls theme={theme} />
      </Properties>
    </>
  );
}

function SidebarControls({ theme }: { theme: Theme }) {
  const { changes, pair, stage } = theme;
  const initial = workbenchDirection.changes;
  const customised = (["sidebarLayout", "sidebarOptions", "sidebar", "sidebarText"] as const)
    .some(key => JSON.stringify(changes[key]) !== JSON.stringify(initial[key]));
  const options = changes.sidebarOptions ?? {};
  const dividers = sidebarDividers(changes);
  const update = (patch: Changes["sidebarOptions"]) =>
    stage({ ...changes, sidebarOptions: { ...options, ...patch } });
  function dimension(key: keyof typeof layoutLabels) {
    const [min, max, step] = sidebarRanges[key];
    const height = changes.sidebarLayout?.height ?? sidebarDefaults.height;
    const limit = key === "avatarSize" ? Math.min(max, height) : max;
    return (
      <Range key={key} name={layoutLabels[key]} range={[min, limit, step]}
        value={Math.min(limit, changes.sidebarLayout?.[key] ?? sidebarDefaults[key])}
        edit={value => {
          const layout = { ...changes.sidebarLayout, [key]: value };
          if (key === "height" && layout.avatarSize === height) layout.avatarSize = value;
          if (value === sidebarDefaults[key]) delete layout[key];
          stage({ ...changes, sidebarLayout: Object.keys(layout).length ? layout : undefined });
        }}
      />
    );
  }
  function color(part: Part) {
    const [label, choices] = sidebar[part];
    const current = part === "selection" ? changes.sidebar?.selection ?? "overlay-selected" : assignment(part, changes);
    return (
      <ColorChoice key={part} component="Sidebar" label={label} options={choices} current={current}
        pair={pair} edit={role => stage({ ...changes, sidebar: { ...changes.sidebar, [part]: role } })} />
    );
  }
  return (
    <div className={s.componentControls + " " + x.controls}>
      <PropertyActions>
        <Button size="sm" disabled={!customised}
          onClick={() => stage({
            ...changes, sidebarLayout: initial.sidebarLayout, sidebarText: initial.sidebarText,
            sidebar: initial.sidebar, sidebarOptions: initial.sidebarOptions,
          })}>
          Reset sidebar
        </Button>
      </PropertyActions>
      <details open>
        <summary>Layout</summary>
        {(["width", "height", "collection", "padding", "gap", "spacing", "radius"] as const).map(dimension)}
      </details>
      <details>
        <summary>Search</summary>
        <div className={x.between}>
          Appearance
          <Tabs label="Search appearance" options={["Row", "Input"] as const}
            value={options.search ?? "Row"} change={search => update({ search })} />
        </div>
        {dimension("searchGap")}
        {color("count")}
        {color("shortcutBorder")}
      </details>
      <details>
        <summary>Icons</summary>
        {dimension("leadingIcon")}
        {dimension("buttonIcon")}
        {dimension("toggleIcon")}
        <div className={s.toggleIcons}>
          <IconPicker required sides={["Collapse", "Expand"] as const}
            icons={{
              Collapse: isGlyph(options.collapse) ? options.collapse : "Sidebar",
              Expand: isGlyph(options.expand) ? options.expand : "Sidebar",
            }}
            change={icons => update({ collapse: icons.Collapse ?? undefined, expand: icons.Expand ?? undefined })}
          />
        </div>
      </details>
      <details>
        <summary>Avatar</summary>
        {dimension("avatarSize")}
        {dimension("avatarRadius")}
        {color("avatarFill")}
        {color("avatarInk")}
      </details>
      <details>
        <summary>Dividers</summary>
        {color("divider")}
        <div className={s.dividerChoices}>
          <small>Show a divider before</small>
          {(Object.keys(boundaries) as SidebarBoundary[]).map(slot => {
            if (slot.startsWith("collection-") && slot !== "collection-1" && dividers.includes("between")) return null;
            const on = dividers.includes(slot);
            return (
              <Button key={slot} aria-label={"Divider before " + boundaries[slot]} aria-pressed={on} trailing={on && <Icon name="check" />}
                onClick={() => update({ dividers: on ? dividers.filter(id => id !== slot) : [...dividers, slot] })}>
                {boundaries[slot]}
              </Button>
            );
          })}
        </div>
      </details>
      <details>
        <summary>Typography</summary>
        {(["title", "rows"] as const).map((part) => {
          const text = changes.sidebarText?.[part] ?? sidebarText[part];
          const label = part === "title" ? "Title" : "Rows";
          const edit = (patch: Partial<ComponentText>) =>
            stage({
              ...changes,
              sidebarText: {
                ...changes.sidebarText,
                [part]: { ...text, ...patch },
              },
            });
          const legacy =
            part === "rows" && changes.type?.nav && !changes.sidebarText?.rows;
          return (
            <TextChoice
              key={part}
              label={label}
              text={text}
              legacy={!!legacy}
              edit={edit}
            />
          );
        })}
      </details>
      <details>
        <summary>Colors</summary>
        {(["background", "title", "label", "active", "selection", "focus"] as const).map(color)}
      </details>
    </div>
  );
}
