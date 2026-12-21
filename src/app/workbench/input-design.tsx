import { Properties, PropertyGroups } from "./studio-properties";
import { useState, type CSSProperties } from "react";
import { workbenchDirection } from "@/lib/design-studio";
import {
  controlSizes,
  defaultInputSize,
  inputRecipe,
  inputShadowRanges,
  inputGeometry,
  inputChecks,
  inputPartIds,
  inputParts,
  inputRole,
  inputVariants,
  modes,
  tabRanges,
  type InputEdits,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { Button } from "./button";
import { Tabs } from "./tabs";
import {
  ControlFields,
  MetricFields,
  ColorChoice,
} from "./component-fields";
import { Input, Textarea, inputStates } from "./input";
import { IconPicker, type Glyph } from "./icon-picker";
import s from "./workspace.module.css";

const sides = ["Leading", "Trailing"] as const;

export function InputEditor({ theme, multiline=false }: { theme: Theme; multiline?:boolean }) {
  const { changes, stage, pair } = theme;
  const edits = changes.input;
  const size = edits?.size ?? defaultInputSize;
  const recipe = inputRecipe(changes);
  const geometry = edits?.sizes?.[size] ?? inputGeometry(size);
  const initialSize = workbenchDirection.changes.input?.sizes?.[size];
  const update = (patch: InputEdits) =>
    stage({ ...changes, input: { ...edits, ...patch } });
  const resize = (patch: Partial<typeof geometry>) =>
    update({ sizes: { ...edits?.sizes, [size]: { ...geometry, ...patch } } });
  const [value, setValue] = useState("");
  const [placeholder, setPlaceholder] = useState("Search notes");
  const [state, setState] = useState<(typeof inputStates)[number]>("Rest");
  const [icons, setIcons] = useState<
    Record<(typeof sides)[number], Glyph | null>
  >({ Leading: "Search", Trailing: null });
  return (
    <div className={s.buttonEditor}>
      <div className={s.buttonPreview}>
        <div className={s.buttonOptions}>
          <Tabs
            label="Input variant"
            options={inputVariants}
            value={recipe.variant}
            change={(variant) => update({ variant })}
          />
          <Tabs
            label="Input size"
            options={controlSizes}
            value={size}
            change={(size) => update({ size })}
          />
        </div>
        <div className={s.buttonModes + " " + s.inputSamples}>
          {modes.map((mode) => {
            const colors = pair[mode];
            const weakest = inputChecks(colors, changes)
              .filter((c) => c.min === 4.5)
              .reduce((a, b) => (a.score < b.score ? a : b));
            return (
              <div key={mode} style={colors as CSSProperties}>
                <small>{mode}</small>
                <label className={s.inputSample}>
                  {multiline ? <Textarea changes={changes} preview={state} aria-label={mode+" textarea"}
                    value={value} onChange={e=>setValue(e.target.value)} placeholder={placeholder}
                    disabled={state==="Disabled"} readOnly={state==="Read only"}/> : <Input
                    changes={changes}
                    aria-label={mode + " input"}
                    placeholder={placeholder}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    autoComplete="off"
                    leading={icons.Leading}
                    trailing={icons.Trailing}
                    preview={state}
                    readOnly={state === "Read only"}
                    disabled={state === "Disabled"}
                  />}
                </label>
                <small title={weakest.name}>
                  {weakest.score.toFixed(2)}:1 min
                </small>
              </div>
            );
          })}
        </div>
        <Tabs
          label="Input state"
          options={inputStates}
          value={state}
          change={setState}
        />
      </div>
      <Properties>
        <PropertyGroups labels={["Size & type", ...(multiline?[]:["Icons"]), "Colors", "Active shadow", "Motion"]}>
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
                <label className={s.setting}>
                  Placeholder
                  <Input
                    changes={theme.components}
                    value={placeholder}
                    maxLength={100}
                    onChange={(e) => setPlaceholder(e.target.value)}
                  />
                </label>
              </>
            )}
            {panel === "Icons" && (
              <div className={s.tabIconChoices} data-many="">
                <IconPicker sides={sides} icons={icons} change={setIcons} />
              </div>
            )}
            <ControlFields panel={panel} theme={theme} size={size} recipe={recipe} resize={resize} />
            {panel === "Colors" &&
              inputPartIds.map((part) =>
                part === "fill" && recipe.variant !== "soft" ? null : (
                  <ColorChoice
                    key={part}
                    component="Input"
                    label={inputParts[part][0]}
                    options={inputParts[part][1]}
                    current={inputRole(part, changes)}
                    pair={pair}
                    edit={(role) =>
                      update({ roles: { ...edits?.roles, [part]: role } })
                    }
                  />
                ),
              )}
            {panel === "Active shadow" && (
              <MetricFields ranges={inputShadowRanges} values={recipe.activeShadow}
                edit={(key, value) => {
                  setState("Active");
                  update({ activeShadow: { ...edits?.activeShadow, [key]: value } });
                }} />
            )}
            {panel === "Motion" && (
              <MetricFields ranges={{ duration: tabRanges.duration }} values={recipe}
                edit={(_, duration) => update({ duration })} />
            )}
          </>}
        </PropertyGroups>
      </Properties>
    </div>
  );
}
