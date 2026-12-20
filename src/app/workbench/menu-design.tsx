import { Properties, PropertyGroups } from "./studio-properties";
import { useState, type CSSProperties } from "react";
import {
  controlSizes,
  controlRanges,
  defaultMenuSize,
  inputGeometry,
  noticeVariables,
  menuChecks,
  menuParts,
  menuPartIds,
  menuRecipe,
  menuRole,
  menuRanges,
  modes,
  type MenuEdits,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { Button } from "./button";
import { Tabs } from "./tabs";
import {
  ColorChoice,
  Range,
  SharedHeight,
  TextChoice,
} from "./component-fields";
import { IconPicker, type Glyph } from "./icon-picker";
import { Menu, menuStates } from "./menu";
import s from "./workspace.module.css";

const fields = {
  padding: "Horizontal padding",
  radius: "Item radius",
  icon: "Icon size",
  gap: "Icon gap",
};
const surfaceFields = {
  inset: "Menu inset",
  radius: "Menu radius",
  offset: "Distance from trigger",
  duration: "Transition",
};
const labels = ["Make a copy", "Export JSON", "Export CSS"] as const;
export function MenuEditor({ theme }: { theme: Theme }) {
  const { changes, pair, stage } = theme;
  const edits = changes.menu;
  const size = edits?.size ?? defaultMenuSize;
  const r = menuRecipe(changes);
  const geometry = edits?.sizes?.[size] ?? inputGeometry(size);
  const update = (patch: MenuEdits) =>
    stage({ ...changes, menu: { ...edits, ...patch } });
  const resize = (patch: Partial<typeof geometry>) =>
    update({ sizes: { ...edits?.sizes, [size]: { ...geometry, ...patch } } });
  const [state, setState] = useState<(typeof menuStates)[number]>("Open");
  const [sample, setSample] = useState("");
  const [icons, setIcons] = useState<
    Record<(typeof labels)[number], Glyph | null>
  >({ "Make a copy": "copy", "Export JSON": "code", "Export CSS": "download" });
  return (
    <div className={s.buttonEditor}>
      <div className={s.buttonPreview}>
        <div className={s.buttonOptions}>
          <Tabs
            label="Menu state"
            options={menuStates}
            value={state}
            change={setState}
          />
          <Tabs
            label="Menu size"
            options={controlSizes}
            value={size}
            change={(size) => update({ size })}
          />
        </div>
        <div className={s.buttonModes + " " + s.menuSamples}>
          {modes.map((mode) => {
            const colors = pair[mode];
            const weakest = menuChecks(colors, changes)
              .filter((c) => c.min === 4.5)
              .reduce((a, b) => (a.score < b.score ? a : b));
            return (
              <div key={mode} style={colors as CSSProperties}>
                <small>{mode}</small>
                <Menu
                  changes={changes}
                  style={{ ...theme.style, ...colors, ...noticeVariables(changes, colors, mode) }}
                  label={mode + " theme actions"}
                  preview={state}
                  actions={labels.map((label, i) => ({
                    label,
                    icon: icons[label],
                    shortcut: i === 0 ? "⌘ D" : undefined,
                    separate: i === 1,
                    run: () => setSample(label),
                  }))}
                />
                <small title={weakest.name}>
                  {weakest.score.toFixed(2)}:1 min
                </small>
              </div>
            );
          })}
        </div>
        <output className={s.menuResult}>
          {sample && "Preview: " + sample}
        </output>
      </div>
      <Properties>
        <PropertyGroups labels={["Size & type", "Surface", "Icons", "Colors", "Motion"]} onOpen={next => {
          if (next === "Motion") setState("Live");
          else if (state === "Live") setState("Open");
        }}>
          {panel => <>
            <div className={s.buttonOptions}>
              {panel === "Size & type" && (
                <Button
                  size="sm"
                  disabled={!edits?.sizes?.[size]}
                  onClick={() =>
                    update({ sizes: { ...edits?.sizes, [size]: undefined } })
                  }
                >
                  Reset size
                </Button>
              )}
            </div>
            {panel === "Size & type" && (
              <>
                <TextChoice
                  label="Label"
                  text={r.text}
                  edit={(patch) => resize({ text: { ...r.text, ...patch } })}
                />
                <SharedHeight theme={theme} size={size} />
              </>
            )}
            {panel === "Icons" && (
              <>
                <div className={s.setting}>
                  Item icons
                  <Tabs
                    label="Item icons"
                    options={["Show", "Hide"]}
                    value={r.icons ? "Show" : "Hide"}
                    change={(value) => update({ icons: value === "Show" })}
                  />
                </div>
                {r.icons && (
                  <div className={s.tabIconChoices} data-many="">
                    <IconPicker sides={labels} icons={icons} change={setIcons} />
                  </div>
                )}
              </>
            )}
            {(panel === "Icons" && r.icons
              ? (["icon", "gap"] as const)
              : panel === "Size & type"
                ? (["padding", "radius"] as const)
                : []
            ).map((key) => (
              <Range
                key={key}
                name={fields[key]}
                range={controlRanges[key]}
                value={r[key]}
                edit={(n) => resize({ [key]: n })}
              />
            ))}
            {(panel === "Surface"
              ? (["inset", "radius", "offset"] as const)
              : panel === "Motion"
                ? (["duration"] as const)
                : []
            ).map((key) => (
              <Range
                key={key}
                name={surfaceFields[key]}
                range={menuRanges[key]}
                value={r.surface[key]}
                unit={key === "duration" ? "ms" : "px"}
                edit={(n) => update({ surface: { ...edits?.surface, [key]: n } })}
              />
            ))}
            {panel === "Colors" &&
              menuPartIds.map((part) =>
                part === "icon" && !r.icons ? null : (
                  <ColorChoice
                    key={part}
                    component="Menu"
                    label={menuParts[part][0]}
                    options={menuParts[part][1]}
                    current={menuRole(part, changes)}
                    pair={pair}
                    edit={(role) =>
                      update({ roles: { ...edits?.roles, [part]: role } })
                    }
                  />
                ),
              )}
          </>}
        </PropertyGroups>
      </Properties>
    </div>
  );
}
