import { Properties, PropertyGroups } from "./studio-properties";
import { useState, type CSSProperties } from "react";
import { workbenchDirection } from "@/lib/design-studio";
import { IconPicker, glyph, type Glyph } from "./icon-picker";
import {
  buttonChecks,
  buttonMotion,
  buttonParts,
  buttonPartIds,
  buttonRole,
  buttonVariants,
  buttonDefaults,
  controlSizes,
  controlRanges,
  modes,
  type ButtonEdits,
  type ControlSize,
  type ButtonVariant,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { Button, ButtonRules } from "./button";
import { Input } from "./input";
import { Tabs } from "./tabs";
import {
  TextChoice,
  ColorChoice,
  Range,
  SharedHeight,
} from "./component-fields";
import s from "./workspace.module.css";

const dimensions = {
  padding: "Horizontal padding",
  gap: "Icon gap",
  radius: "Corner radius",
  icon: "Icon size",
};
const states = ["Rest", "Hover", "Pressed", "Focus", "Disabled"] as const;
const panels = ["Size & type", "Colors", "Motion"] as const;
const sides = ["Leading", "Trailing"] as const;
type Side = (typeof sides)[number];
type Icons = Record<Side, Glyph | null>;
export function ButtonEditor({ theme }: { theme: Theme }) {
  const { changes, pair, stage } = theme;
  const edits = changes.button;
  const [size, setSize] = useState<ControlSize>("md");
  const [variant, setVariant] = useState<ButtonVariant>("solid");
  const [label, setLabel] = useState("Save changes");
  const [icons, setIcons] = useState<Icons>({
    Leading: "check",
    Trailing: null,
  });
  const sample =
    label.trim() || (icons.Leading || icons.Trailing ? "" : "Save changes");
  const [state, setState] = useState<(typeof states)[number]>("Rest");
  const [loading, setLoading] = useState(false);
  const recipe = edits?.sizes?.[size] ?? buttonDefaults[size];
  const initialSize = workbenchDirection.changes.button?.sizes?.[size];
  const motion = edits?.motion ?? buttonMotion;
  const update = (patch: ButtonEdits) =>
    stage({ ...changes, button: { ...edits, ...patch } });
  const resize = (patch: Partial<typeof recipe>) =>
    update({ sizes: { ...edits?.sizes, [size]: { ...recipe, ...patch } } });
  return (
    <div className={s.buttonEditor}>
      <ButtonRules changes={changes} sample />
      <div className={s.buttonPreview}>
        <div className={s.buttonOptions}>
          <Tabs
            label="Button variant"
            value={variant}
            options={buttonVariants}
            change={setVariant}
          />
          <Tabs
            label="Button size"
            value={size}
            options={controlSizes}
            change={setSize}
          />
        </div>
        <div className={s.buttonModes}>
          {modes.map((mode) => {
            const colors = pair[mode];
            const checks = buttonChecks(colors, changes).filter(
              (c) => c.variant === variant,
            );
            const current = loading ? "rest" : state.toLowerCase();
            const check = checks.find((c) => c.state === current) ?? checks[0];
            return (
              <div key={mode} style={colors as CSSProperties}>
                <small>{mode}</small>
                <Button
                  size={size}
                  variant={variant}
                  title={sample || "Button preview"}
                  aria-label={sample || "Button preview"}
                  data-state={loading ? "Loading" : state}
                  loading={loading}
                  disabled={state === "Disabled"}
                  leading={icons.Leading && glyph(icons.Leading)}
                  trailing={icons.Trailing && glyph(icons.Trailing)}
                >
                  {sample}
                </Button>
                <small
                  title={
                    loading
                      ? "Spinner contrast"
                      : "Label contrast for the selected state"
                  }
                >
                  {check.score.toFixed(2)}:1
                </small>
              </div>
            );
          })}
        </div>
        <div className={s.stateRow}>
          <Tabs
            label="Button state"
            value={loading ? null : state}
            options={states}
            change={(next) => {
              setLoading(false);
              setState(next);
            }}
          />
          <label className={s.loadingSwitch}>
            <input
              type="checkbox"
              role="switch"
              checked={loading}
              onChange={(event) => setLoading(event.target.checked)}
            />
            Loading
          </label>
        </div>
      </div>
      <Properties>
        <div className={s.sampleContent}>
          <Input
            changes={theme.components}
            aria-label="Sample label"
            placeholder="Sample label"
            maxLength={120}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <IconPicker sides={sides} icons={icons} change={setIcons} />
        </div>
        <div className={s.buttonOptions}>
          <Button size="sm" onClick={() => setLabel("Save changes")}>Short label</Button>
          <Button size="sm" onClick={() => setLabel("Save this version and return to the workspace")}>Long label</Button>
          <Button size="sm" onClick={() => setLabel("बदल जतन करा")}>Marathi</Button>
          <Button size="sm" onClick={() => { setIcons({ Leading: "check", Trailing: null }); setLabel(""); }}>Icon only</Button>
          <Button size="sm" onClick={() => setSize(size === "lg" ? "sm" : "lg")}>Replay resize</Button>
        </div>
        <PropertyGroups labels={panels}>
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
            {panel === "Size & type" ? (
              <>
                <TextChoice
                  label="Label"
                  text={recipe.text}
                  edit={(patch) => resize({ text: { ...recipe.text, ...patch } })}
                />
                <SharedHeight theme={theme} size={size} />
                {(Object.keys(controlRanges) as (keyof typeof controlRanges)[]).map(
                  (key) => (
                    <Range
                      key={key}
                      range={controlRanges[key]}
                      name={dimensions[key]}
                      value={recipe[key]}
                      edit={(value) => resize({ [key]: value })}
                    />
                  ),
                )}
              </>
            ) : panel === "Colors" ? (
              <>
                <ColorChoice
                  component="Button"
                  label="Solid fill"
                  pair={pair}
                  current="bg-inverted"
                  options={["bg-inverted"]}
                  edit={() => {}}
                />
                <ColorChoice
                  component="Button"
                  label="Solid label"
                  pair={pair}
                  current="text-inverted"
                  options={["text-inverted"]}
                  edit={() => {}}
                />
                {buttonPartIds.map((part) => (
                  <ColorChoice
                    key={part}
                    component="Button"
                    label={buttonParts[part][0]}
                    pair={pair}
                    current={buttonRole(part, edits)}
                    options={buttonParts[part][1]}
                    edit={(role) => {
                      setVariant(
                        part === "fill"
                          ? "soft"
                          : part === "border"
                            ? "outline"
                            : part,
                      );
                      update({ roles: { ...edits?.roles, [part]: role } });
                    }}
                  />
                ))}
              </>
            ) : (
              <>
                <Range
                  name="Transition"
                  unit="ms"
                  range={[0, 300, 10]}
                  value={motion.duration}
                  edit={(duration) => update({ motion: { ...motion, duration } })}
                />
                <Range
                  name="Pressed scale"
                  unit="%"
                  range={[94, 100, 1]}
                  value={motion.press}
                  edit={(press) => update({ motion: { ...motion, press } })}
                />
              </>
            )}
          </>}
        </PropertyGroups>
      </Properties>
    </div>
  );
}
