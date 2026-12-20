import { Properties, PropertyGroups } from "./studio-properties";
import { useState, type CSSProperties } from "react";
import { workbenchDirection } from "@/lib/design-studio";
import {
  modes,
  lineTabRecipe,
  componentTabs,
  lineTabDefaults,
  lineTabRanges,
  lineTabChecks,
  lineTabPartIds,
  lineTabParts,
  lineTabRole,
  type LineTabEdits,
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
import {
  spaces,
  TabRules,
  Tabs,
  SpaceTabs,
  spaceIcons,
  ComponentTabs,
  lineIcons,
} from "./tabs";
import { IconPicker, type Glyph } from "./icon-picker";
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
  thickness: "Line thickness",
  lineGap: "Extra line gap",
};

type Placement = (typeof tabLayouts)[number];
function TabIconFields<T extends string>({
  name,
  options,
  icons,
  layout,
  recipe,
  update,
  resize,
}: {
  name: string;
  options: readonly T[];
  icons: Record<T, Glyph | null>;
  layout: Placement;
  recipe: { icon: number; iconGap: number };
  update: (patch: {
    layout: Placement;
    icons?: Record<T, Glyph | null>;
  }) => void;
  resize: (patch: { icon?: number; iconGap?: number }) => void;
}) {
  return (
    <>
      <div className={s.setting}>
        {name}
        <Tabs
          label="Icon placement"
          options={tabLayouts}
          value={layout}
          change={(layout) => update({ layout })}
        />
      </div>
      <div
        className={s.tabIconChoices}
        data-many={options.length > 3 || undefined}
      >
        <IconPicker
          sides={options}
          icons={icons}
          change={(icons) =>
            update({ icons, layout: layout === "Label" ? "Leading" : layout })
          }
        />
      </div>
      {(["icon", "iconGap"] as const).map((key) => (
        <Range
          key={key}
          name={fields[key]}
          value={recipe[key]}
          range={tabRanges[key]}
          edit={(n) => resize({ [key]: n })}
        />
      ))}
    </>
  );
}

export function LineTabsEditor({ theme }: { theme: Theme }) {
  const { changes, pair, stage } = theme;
  const edits = changes.lineTabs;
  const size = edits?.size ?? lineTabDefaults.size;
  const recipe = lineTabRecipe(changes);
  const update = (patch: LineTabEdits) =>
    stage({ ...changes, lineTabs: { ...edits, ...patch } });
  const { text, gap, padding, icon, iconGap, lineGap, layout } = recipe;
  const geometry = { text, gap, padding, icon, iconGap, lineGap };
  const resize = (patch: Partial<typeof geometry>) =>
    update({
      sizes: { ...edits?.sizes, [size]: { ...geometry, ...patch } },
    });
  const [state, setState] = useState("Rest");
  const [value, setValue] = useState<(typeof componentTabs)[number]>("Tabs");
  return (
    <div className={s.buttonEditor}>
      <TabRules changes={changes} sample />
      <div className={s.buttonPreview}>
        <div className={s.buttonOptions}>
          <Tabs
            label="Line tabs state"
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
        <div className={[s.buttonModes, s.tabSamples, s.lineSamples].join(" ")}>
          {modes.map((mode) => {
            const colors = pair[mode];
            const weakest = lineTabChecks(colors, changes)
              .filter((c) => c.min === 4.5)
              .reduce((a, b) => (a.score < b.score ? a : b));
            return (
              <div key={mode} style={colors as CSSProperties}>
                <small>{mode}</small>
                <ComponentTabs
                  edits={edits}
                  label={mode + " line tabs"}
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
      <Properties>
        <PropertyGroups labels={["Size & type", "Icons", "Colors", "Motion"]}>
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
                  text={text}
                  edit={(patch) => resize({ text: { ...text, ...patch } })}
                />
                <SharedHeight theme={theme} size={size} />
                {(["padding", "gap", "lineGap"] as const).map((key) => (
                  <Range
                    key={key}
                    name={key === "gap" ? "Tab gap" : fields[key]}
                    range={lineTabRanges[key]}
                    value={recipe[key]}
                    edit={(n) => resize({ [key]: n })}
                  />
                ))}
                <Range
                  name={fields.thickness}
                  range={lineTabRanges.thickness}
                  value={recipe.thickness}
                  edit={(thickness) => update({ thickness })}
                />
              </>
            )}
            {panel === "Icons" && (
              <TabIconFields
                name="Component tabs"
                options={componentTabs}
                icons={lineIcons(edits)}
                layout={layout}
                recipe={recipe}
                update={update}
                resize={resize}
              />
            )}
            {panel === "Motion" && (
              <Range
                name={fields.duration}
                range={lineTabRanges.duration}
                value={recipe.duration}
                unit="ms"
                edit={(duration) => update({ duration })}
              />
            )}
            {panel === "Colors" &&
              lineTabPartIds.map((part) => (
                <ColorChoice
                  key={part}
                  component="Line tabs"
                  label={lineTabParts[part][0]}
                  options={lineTabParts[part][1]}
                  current={lineTabRole(part, changes)}
                  pair={pair}
                  edit={(role) =>
                    update({ roles: { ...edits?.roles, [part]: role } })
                  }
                />
              ))}
          </>}
        </PropertyGroups>
      </Properties>
    </div>
  );
}

export function TabsEditor({ theme }: { theme: Theme }) {
  const { changes, pair, stage } = theme;
  const edits = changes.tabs;
  const size = edits?.size ?? workspaceTabDefaults.size;
  const recipe = tabRecipe(changes, size);
  const initial = workbenchDirection.changes.tabs;
  const initialRecipe = tabRecipe(workbenchDirection.changes, size);
  const sizeChanged = (Object.keys(tabDefaults) as (keyof typeof tabDefaults)[]).some(
    key => key !== "duration" && JSON.stringify(recipe[key]) !== JSON.stringify(initialRecipe[key]),
  );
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
      return update({ sizes: { ...edits?.sizes, [size]: initial?.sizes?.[size] } });
    const { sizes, roles, duration, icons, layout } = edits ?? {};
    stage({
      ...changes,
      tabs: { ...initial, sizes, roles, duration, icons, layout, size },
    });
  };
  const [value, setValue] = useState<(typeof spaces)[number]>("Personal");
  const [state, setState] = useState("Rest");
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
      <Properties>
        <PropertyGroups labels={["Size & type", "Icons", "Colors", "Motion"]}>
          {panel => <>
            <div className={s.buttonOptions}>
              {panel === "Size & type" && (
                <Button
                  size="sm"
                  onClick={reset}
                  disabled={!sizeChanged}
                >
                  Reset size
                </Button>
              )}
            </div>
            {panel === "Icons" ? (
              <TabIconFields
                name="Workspace tabs"
                options={spaces}
                icons={spaceIcons(edits)}
                layout={layout}
                recipe={recipe}
                update={update}
                resize={resize}
              />
            ) : panel === "Colors" ? (
              tabPartIds.map((part) => (
                <ColorChoice
                  key={part}
                  component="Tabs"
                  label={tabParts[part][0]}
                  pair={pair}
                  current={part === "selection" ? edits?.roles?.selection ?? "overlay-selected" : tabRole(part, changes)}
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
          </>}
        </PropertyGroups>
      </Properties>
    </div>
  );
}
