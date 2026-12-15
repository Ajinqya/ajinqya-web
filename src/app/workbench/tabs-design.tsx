import { useState, type CSSProperties } from "react";
import {
  modes,
  tabChecks,
  tabRecipe,
  workspaceTabDefaults,
  controlSizes,
  tabDefaults,
  tabLayouts,
  tabParts,
  tabPartIds,
  tabRanges,
  tabRole,
  type TabEdits,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import {
  ColorChoice,
  Range,
  SharedHeight,
  TextChoice,
} from "./component-fields";
import { spaces, TabRules, Tabs, SpaceTabs, spaceIcons } from "./tabs";
import { IconPicker } from "./icon-picker";
import { Button } from "./button";
import s from "./workspace.module.css";

const fields = {
  padding: "Horizontal padding",
  icon: "Icon size",
  iconGap: "Icon gap",
  inset: "Track inset",
  gap: "Gap",
  radius: "Corner radius",
  duration: "Transition",
};

export function TabsEditor({ theme }: { theme: Theme }) {
  const { changes, pair, stage } = theme;
  const edits = changes.tabs;
  const size = edits?.size ?? workspaceTabDefaults.size;
  const recipe = tabRecipe(changes, size);
  const layout = edits?.layout ?? workspaceTabDefaults.layout;
  const update = (patch: TabEdits) =>
    stage({ ...changes, tabs: { ...changes.tabs, ...patch } });
  const resize = (patch: Partial<typeof tabDefaults>) =>
    size === "md"
      ? update(patch)
      : update({
          sizes: {
            ...edits?.sizes,
            [size]: { ...edits?.sizes?.[size], ...patch },
          },
        });
  const reset = () => {
    if (size !== "md")
      return update({ sizes: { ...edits?.sizes, [size]: undefined } });
    const { sizes, roles, duration, icons, layout } = edits ?? {};
    stage({
      ...changes,
      tabs: { sizes, roles, duration, icons, layout, size },
    });
  };
  const [value, setValue] = useState<(typeof spaces)[number]>("Personal");
  const [state, setState] = useState("Rest");
  const [panel, setPanel] = useState("Size & type");
  return (
    <div className={s.buttonEditor}>
      <TabRules changes={changes} sample />
      <div className={s.buttonPreview}>
        <div className={s.buttonOptions}>
          <Tabs
            label="Tabs state"
            options={["Rest", "Hover", "Pressed", "Focus"]}
            value={state}
            change={setState}
          />
          <Tabs
            label="Tab size"
            options={controlSizes}
            value={size}
            change={(size) => update({ size })}
          />
        </div>
        <div className={s.buttonModes + " " + s.tabSamples}>
          {modes.map((mode) => {
            const colors = pair[mode];
            const labels = tabChecks(colors, changes).filter(
              (c) => c.min === 4.5,
            );
            const weakest = labels.reduce((a, b) =>
              a.score < b.score ? a : b,
            );
            return (
              <div key={mode} style={colors as CSSProperties}>
                <small>{mode}</small>
                <SpaceTabs
                  label={mode + " workspace"}
                  edits={edits}
                  value={value}
                  change={setValue}
                  state={state}
                />
                <small title={weakest.name}>
                  {weakest.score.toFixed(2)}:1 min
                </small>
              </div>
            );
          })}
        </div>
      </div>
      <div className={s.buttonOptions}>
        <Tabs
          label="Tabs settings"
          options={["Size & type", "Icons", "Colors", "Motion"]}
          value={panel}
          change={setPanel}
        />
        {panel === "Size & type" && (
          <Button
            size="sm"
            onClick={reset}
            disabled={
              size === "md"
                ? !Object.keys(tabDefaults).some(
                    (key) =>
                      key !== "duration" && Object.hasOwn(edits ?? {}, key),
                  )
                : !edits?.sizes?.[size]
            }
          >
            Reset size
          </Button>
        )}
      </div>
      {panel === "Icons" ? (
        <>
          <div className={s.setting}>
            Workspace tabs
            <Tabs
              label="Icon placement"
              options={tabLayouts}
              value={layout}
              change={(layout) => update({ layout })}
            />
          </div>
          <div className={s.tabIconChoices}>
            <IconPicker
              sides={spaces}
              icons={spaceIcons(edits)}
              change={(icons) =>
                update({
                  icons,
                  layout: layout === "Label" ? "Leading" : layout,
                })
              }
            />
          </div>
          {(["icon", "iconGap"] as const).map((key) => (
            <Range
              key={key}
              name={fields[key]}
              value={recipe[key]}
              range={tabRanges[key]}
              edit={(value) => resize({ [key]: value })}
            />
          ))}
        </>
      ) : panel === "Colors" ? (
        tabPartIds.map((part) => (
          <ColorChoice
            key={part}
            component="Tabs"
            label={tabParts[part][0]}
            pair={pair}
            current={tabRole(part, changes)}
            options={tabParts[part][1]}
            edit={(role) =>
              update({ roles: { ...edits?.roles, [part]: role } })
            }
          />
        ))
      ) : (
        <>
          {panel === "Size & type" && (
            <TextChoice
              label="Label"
              text={recipe.text}
              edit={(patch) => resize({ text: { ...recipe.text, ...patch } })}
            />
          )}
          {panel === "Size & type" && (
            <SharedHeight theme={theme} size={size} />
          )}
          {(Object.keys(tabRanges) as (keyof typeof tabRanges)[]).map(
            (key) =>
              key !== "icon" &&
              key !== "iconGap" &&
              (key === "duration") === (panel === "Motion") && (
                <Range
                  key={key}
                  name={fields[key]}
                  value={recipe[key]}
                  range={tabRanges[key]}
                  unit={key === "duration" ? "ms" : "px"}
                  edit={(value) =>
                    key === "duration"
                      ? update({ duration: value })
                      : resize({ [key]: value })
                  }
                />
              ),
          )}
        </>
      )}
    </div>
  );
}
