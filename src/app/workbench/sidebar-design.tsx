import { useState, type CSSProperties } from "react";
import { Properties, PropertyActions, PropertyGroup } from "./studio-properties";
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
import { TextChoice, ColorChoice, MetricFields } from "./component-fields";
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

const { searchGap, leadingIcon, buttonIcon, toggleIcon, avatarSize, avatarRadius, ...layoutRanges } = sidebarRanges;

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
  const values = { ...sidebarDefaults, ...changes.sidebarLayout };
  const avatarLimit = Math.min(avatarSize[1], values.height);
  function dimension(key: keyof typeof sidebarRanges, value: number) {
    const layout = { ...changes.sidebarLayout, [key]: value };
    if (key === "height" && layout.avatarSize === values.height) layout.avatarSize = value;
    if (value === sidebarDefaults[key]) delete layout[key];
    stage({ ...changes, sidebarLayout: Object.keys(layout).length ? layout : undefined });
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
    <div className={s.propertyGroups}>
      <PropertyActions>
        <Button size="sm" disabled={!customised}
          onClick={() => stage({
            ...changes, sidebarLayout: initial.sidebarLayout, sidebarText: initial.sidebarText,
            sidebar: initial.sidebar, sidebarOptions: initial.sidebarOptions,
          })}>
          Reset sidebar
        </Button>
      </PropertyActions>
      <PropertyGroup label="Layout" defaultOpen>
        <MetricFields ranges={layoutRanges} values={values} edit={dimension}
          labels={{ height: "Row height", padding: "Row padding", gap: "Icon gap", radius: "Row radius" }} />
      </PropertyGroup>
      <PropertyGroup label="Search">
        <div className={x.between}>
          Appearance
          <Tabs label="Search appearance" options={["Row", "Input"] as const}
            value={options.search ?? "Row"} change={search => update({ search })} />
        </div>
        <MetricFields ranges={{ searchGap }} values={values} edit={dimension} />
        {color("count")}
        {color("shortcutBorder")}
      </PropertyGroup>
      <PropertyGroup label="Icons">
        <MetricFields ranges={{ leadingIcon, buttonIcon, toggleIcon }} values={values} edit={dimension} />
        <div className={s.toggleIcons}>
          <IconPicker required sides={["Collapse", "Expand"] as const}
            icons={{
              Collapse: isGlyph(options.collapse) ? options.collapse : "Sidebar",
              Expand: isGlyph(options.expand) ? options.expand : "Sidebar",
            }}
            change={icons => update({ collapse: icons.Collapse ?? undefined, expand: icons.Expand ?? undefined })}
          />
        </div>
      </PropertyGroup>
      <PropertyGroup label="Avatar">
        <MetricFields ranges={{ avatarSize: [avatarSize[0], avatarLimit, avatarSize[2]], avatarRadius }}
          values={{ ...values, avatarSize: Math.min(avatarLimit, values.avatarSize) }} edit={dimension} />
        {color("avatarFill")}
        {color("avatarInk")}
      </PropertyGroup>
      <PropertyGroup label="Dividers">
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
      </PropertyGroup>
      <PropertyGroup label="Typography">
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
      </PropertyGroup>
      <PropertyGroup label="Colors">
        {(["background", "title", "label", "active", "selection", "focus"] as const).map(color)}
      </PropertyGroup>
    </div>
  );
}
