import { Properties, PropertyGroups } from "./studio-properties";
import { useState, type CSSProperties } from "react";
import { workbenchDirection } from "@/lib/design-studio";
import {
  selectDefaults, selectIconRange,
  composerRole,
  controlSizes,
  defaultSelectSize,
  triggerGapRange,
  destinations,
  modes,
  selectChecks,
  selectPartIds,
  selectParts,
  selectRecipe,
  selectRole,
  selectVariants,
  type SelectEdits,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { Button } from "./button";
import {
  ColorChoice,
  ControlFields,
  MetricFields,
  MenuFields,
} from "./component-fields";
import { IconPicker } from "./icon-picker";
import { destinationIcons, WorkspaceSelect } from "./select";
import { Tabs } from "./tabs";
import s from "./workspace.module.css";


export function SelectEditor({ theme }: { theme: Theme }) {
  const { changes, pair, stage } = theme;
  const edits = changes.select;
  const size = edits?.size ?? defaultSelectSize;
  const recipe = selectRecipe(changes);
  const update = (patch: SelectEdits) =>
    stage({ ...changes, select: { ...edits, ...patch } });
  const geometry = edits?.sizes?.[size] ?? selectDefaults[size];
  const initialSize = workbenchDirection.changes.select?.sizes?.[size];
  const resize = (patch: Partial<typeof geometry> & { triggerGap?: number }) =>
    update({
      sizes: {
        ...edits?.sizes,
        [size]: { ...geometry, triggerGap: recipe.triggerGap, ...patch },
      },
    });
  const [value, setValue] = useState<(typeof destinations)[number]>("Personal");
  const [state, setState] = useState("Rest");
  return (
    <div className={s.buttonEditor}>
      <div className={s.buttonPreview}>
        <div className={s.buttonOptions}>
          <Tabs
            label="Select state"
            options={["Rest", "Open", "Hover", "Pressed", "Focus", "Disabled"]}
            value={state}
            change={setState}
          />
          <Tabs
            label="Select size"
            options={controlSizes}
            value={size}
            change={(size) => update({ size })}
          />
        </div>
        <div className={s.buttonModes + " " + s.selectSamples}>
          {modes.map((mode) => {
            const colors = pair[mode];
            const weakest = selectChecks(colors, changes)
              .filter((c) => c.min === 4.5)
              .reduce((a, b) => (a.score < b.score ? a : b));
            return (
              <div
                key={mode}
                style={
                  {
                    ...colors,
                    backgroundColor:
                      colors[`--${composerRole("background", changes)}`],
                  } as CSSProperties
                }
              >
                <small>{mode}</small>
                <WorkspaceSelect
                  label={mode + " workspace"}
                  value={value}
                  change={setValue}
                  changes={changes}
                  preview={state}
                  disabled={state === "Disabled"}
                />
                <small title={weakest.name}>
                  {weakest.score.toFixed(2)}:1 min
                </small>
              </div>
            );
          })}
        </div>
      </div>
      <Properties>
        <PropertyGroups labels={["Size & type", "Surface", "Icons", "Colors", "Motion"]} onOpen={next => { if (next === "Surface" || next === "Motion") setState("Open"); }}>
          {panel => <>
            {panel === "Size & type" && (
              <div className={s.buttonOptions}>
                <Button
                  size="sm"
                  disabled={JSON.stringify(edits?.sizes?.[size]) === JSON.stringify(initialSize)}
                  onClick={() =>
                    update({ sizes: { ...edits?.sizes, [size]: initialSize } })
                  }
                >
                  Reset size
                </Button>
              </div>
            )}
            {panel === "Size & type" && (
              <>
                <div className={s.setting}>
                  Trigger
                  <Tabs
                    label="Trigger variant"
                    options={selectVariants}
                    value={recipe.variant}
                    change={(variant) => update({ variant })}
                  />
                </div>
              </>
            )}
            {panel === "Icons" && (
              <IconPicker
                sides={destinations}
                icons={destinationIcons(changes)}
                change={(icons) => update({ icons })}
              />
            )}
            <ControlFields iconRange={selectIconRange} panel={panel} theme={theme} size={size} recipe={recipe} resize={resize} />
            {panel === "Icons" && <MetricFields ranges={{ triggerGap: triggerGapRange }} values={recipe}
              edit={(_, triggerGap) => resize({ triggerGap })} />}
            <MenuFields panel={panel} values={recipe.menu}
              edit={(key, value) => update({ menu: { ...edits?.menu, [key]: value } })} />
            {panel === "Colors" &&
              selectPartIds.map((part) =>
                part === "fill" && recipe.variant !== "soft" ? null : (
                  <ColorChoice
                    key={part}
                    component="Select"
                    label={selectParts[part][0]}
                    pair={pair}
                    current={part === "selection" ? changes.select?.roles?.selection ?? "overlay-selected" : selectRole(part, changes)}
                    options={selectParts[part][1]}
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
