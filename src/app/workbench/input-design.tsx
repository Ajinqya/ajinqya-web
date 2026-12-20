import { Properties, PropertyGroups } from "./studio-properties";
import { useState, type CSSProperties } from "react";
import { workbenchDirection } from "@/lib/design-studio";
import {
  controlRanges,
  controlSizes,
  defaultInputSize,
  inputRecipe,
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
  Range,
  TextChoice,
  SharedHeight,
  ColorChoice,
} from "./component-fields";
import { Input, inputStates } from "./input";
import { IconPicker, type Glyph } from "./icon-picker";
import s from "./workspace.module.css";

const fields = {
  padding: "Horizontal padding",
  radius: "Corner radius",
  icon: "Icon size",
  gap: "Icon gap",
};
const sides = ["Leading", "Trailing"] as const;

export function InputEditor({ theme }: { theme: Theme }) {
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
                  <Input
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
                  />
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
        <PropertyGroups labels={["Size & type", "Icons", "Colors", "Motion"]}>
          {panel => <>
            <div className={s.buttonOptions}>
              {panel === "Size & type" && (
                <Button
                  size="sm"
                  disabled={JSON.stringify(edits?.sizes?.[size]) === JSON.stringify(initialSize)}
                  onClick={() =>
                    update({ sizes: { ...edits?.sizes, [size]: initialSize } })
                  }
                >
                  Reset size
                </Button>
              )}
            </div>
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
                <TextChoice
                  label="Text"
                  text={recipe.text}
                  edit={(patch) => resize({ text: { ...recipe.text, ...patch } })}
                />
                <SharedHeight theme={theme} size={size} />
              </>
            )}
            {panel === "Icons" && (
              <div className={s.tabIconChoices} data-many="">
                <IconPicker sides={sides} icons={icons} change={setIcons} />
              </div>
            )}
            {(panel === "Icons"
              ? (["icon", "gap"] as const)
              : panel === "Size & type"
                ? (["padding", "radius"] as const)
                : []
            ).map((key) => (
              <Range
                key={key}
                name={fields[key]}
                range={controlRanges[key]}
                value={recipe[key]}
                edit={(value) => resize({ [key]: value })}
              />
            ))}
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
            {panel === "Motion" && (
              <Range
                name="Transition"
                unit="ms"
                value={recipe.duration}
                range={tabRanges.duration}
                edit={(duration) => update({ duration })}
              />
            )}
          </>}
        </PropertyGroups>
      </Properties>
    </div>
  );
}
