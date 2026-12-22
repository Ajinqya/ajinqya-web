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
  ColorChoice,
  ControlFields,
  MetricFields,
} from "./component-fields";
import s from "./workspace.module.css";

const states = ["Rest", "Hover", "Pressed", "Focus", "Disabled"] as const;
const panels = ["Size & type", "Icons", "Colors", "Motion"] as const;
const sides = ["Leading", "Trailing"] as const;
type Side = (typeof sides)[number];
type Icons = Record<Side, Glyph | null>;
export function ButtonEditor({ theme, specimen }: { theme: Theme; specimen?: React.ReactNode }) {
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
        {specimen}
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
                  leading={icons.Leading && glyph(icons.Leading, recipe.icon)}
                  trailing={icons.Trailing && glyph(icons.Trailing, recipe.icon)}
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
        <PropertyGroups labels={panels}>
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
            {panel === "Size & type" && <>
              <div className={s.sampleContent}>
                <Input
                  changes={theme.components}
                  aria-label="Sample label"
                  placeholder="Sample label"
                  maxLength={120}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                />
              </div>
              <div className={s.buttonOptions}>
                <Button size="sm" onClick={() => setLabel("Save changes")}>Short label</Button>
                <Button size="sm" onClick={() => setLabel("Save this version and return to the workspace")}>Long label</Button>
                <Button size="sm" onClick={() => setLabel("बदल जतन करा")}>Marathi</Button>
                <Button size="sm" onClick={() => { setIcons({ Leading: "check", Trailing: null }); setLabel(""); }}>Icon only</Button>
                <Button size="sm" onClick={() => setSize(size === "lg" ? "sm" : "lg")}>Replay resize</Button>
              </div>
            </>}
            {panel === "Icons" && <IconPicker sides={sides} icons={icons} change={setIcons} />}
            <ControlFields panel={panel} theme={theme} size={size} recipe={recipe} resize={resize} />
            {panel === "Colors" && (
              <>
                <ColorChoice
                  component="Button"
                  label="Solid fill"
                  pair={pair}
                  current="bg-inverted-strong"
                  options={["bg-inverted-strong"]}
                  edit={() => {}}
                />
                <ColorChoice
                  component="Button"
                  label="Solid label"
                  pair={pair}
                  current="text-inverted-strong"
                  options={["text-inverted-strong"]}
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
            )}
            {panel === "Motion" && (
              <MetricFields ranges={{ duration: [0, 300, 10], press: [94, 100, 1] }} values={motion}
                edit={(key, value) => update({ motion: { ...motion, [key]: value } })} />
            )}
          </>}
        </PropertyGroups>
      </Properties>
    </div>
  );
}
