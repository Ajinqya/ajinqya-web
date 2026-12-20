import { Properties, PropertyGroups } from "./studio-properties";
import { useState, type CSSProperties, type ReactNode } from "react";
import {
  modes,
  sliderChecks,
  sliderDefaults,
  sliderPartIds,
  sliderParts,
  sliderRanges,
  sliderRole,
  tooltipChecks,
  tooltipRecipe,
  tooltipRanges,
  type TooltipEdits,
  type SliderEdits,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { ColorChoice, Range, TextChoice } from "./component-fields";
import { Slider, sliderStates, Tooltip, tooltipStyle } from "./controls";
import { Input } from "./input";
import { Button } from "./button";
import { Tabs } from "./tabs";
import { glyph } from "./icon-picker";
import s from "./workspace.module.css";

function Samples({
  theme,
  kind,
  children,
}: {
  theme: Theme;
  kind: "Tooltip" | "Slider";
  children: (mode: (typeof modes)[number]) => ReactNode;
}) {
  return (
    <div className={s.buttonModes + " " + s.controlSamples}>
      {modes.map((mode) => {
        const colors = theme.pair[mode];
        const checks =
          kind === "Tooltip"
            ? tooltipChecks(colors, theme.changes)
            : sliderChecks(colors, theme.changes);
        const weakest = checks.reduce((a, b) => (a.score < b.score ? a : b));
        return (
          <div key={mode} style={colors as CSSProperties}>
            <small>{mode}</small>
            {children(mode)}
            <small title={weakest.name}>{weakest.score.toFixed(2)}:1 min</small>
          </div>
        );
      })}
    </div>
  );
}

const tooltipLabels = {
  padding: "Horizontal padding",
  vertical: "Vertical padding",
  radius: "Corner radius",
  offset: "Offset",
  delay: "Show delay",
  duration: "Transition",
};
export function TooltipEditor({ theme }: { theme: Theme }) {
  const { changes, stage } = theme;
  const r = tooltipRecipe(changes);
  const update = (patch: TooltipEdits) =>
    stage({ ...changes, tooltip: { ...changes.tooltip, ...patch } });
  const [label, setLabel] = useState("Add to queue");
  const [state, setState] = useState("Pinned");
  const [side, setSide] = useState<"top" | "bottom">("top");
  const pinned = state === "Pinned";
  const sample = label.trim() || "Add to queue";
  return (
    <div className={s.buttonEditor}>
      <div className={s.buttonPreview}>
        <div className={s.buttonOptions}>
          <Tabs
            label="Tooltip variant"
            options={["Inverted", "Neutral"] as const}
            value={r.variant}
            change={(variant) => update({ variant })}
          />
          <Tabs
            label="Tooltip placement"
            options={["top", "bottom"] as const}
            value={side}
            change={setSide}
          />
        </div>
        <Samples theme={theme} kind="Tooltip">
          {(mode) => (
            <div
              className={s.tipSample}
              data-side={side}
              style={{ gap: r.offset }}
            >
              <span
                aria-hidden="true"
                className={s.tooltip}
                style={{
                  ...tooltipStyle(changes),
                  visibility: pinned ? "visible" : "hidden",
                }}
              >
                {sample}
              </span>
              <Tooltip
                label={pinned ? undefined : sample}
                side={side}
                preview={{
                  changes,
                  style: { ...theme.style, ...theme.pair[mode] },
                }}
              >
                <Button
                  size="lg"
                  aria-label={sample}
                  variant="soft"
                  leading={glyph("Queue")}
                  onClick={() => setState(pinned ? "Live" : "Pinned")}
                />
              </Tooltip>
            </div>
          )}
        </Samples>
        <Tabs
          label="Tooltip preview"
          options={["Pinned", "Live"]}
          value={state}
          change={setState}
        />
      </div>
      <Properties>
        <PropertyGroups labels={["Size & type", "Motion"]}>
          {panel => <>
            {panel === "Size & type" && (
              <>
                <label className={s.setting}>
                  Sample label
                  <Input
                    changes={theme.components}
                    value={label}
                    maxLength={60}
                    onChange={(e) => setLabel(e.target.value)}
                  />
                </label>
                <TextChoice
                  label="Text"
                  text={r.text}
                  edit={(patch) => update({ text: { ...r.text, ...patch } })}
                />
              </>
            )}
            {(panel === "Motion"
              ? (["delay", "duration"] as const)
              : (["padding", "vertical", "radius", "offset"] as const)
            ).map((key) => (
              <Range
                key={key}
                name={tooltipLabels[key]}
                value={r[key]}
                range={tooltipRanges[key]}
                unit={panel === "Motion" ? "ms" : "px"}
                edit={(v) => update({ [key]: v })}
              />
            ))}
          </>}
        </PropertyGroups>
      </Properties>
    </div>
  );
}

const sliderLabels = {
  track: "Track height",
  thumb: "Thumb size",
  radius: "Corner radius",
  growth: "Hover growth",
  duration: "Transition",
};
export function SliderEditor({ theme }: { theme: Theme }) {
  const { changes, stage } = theme;
  const r = { ...sliderDefaults, ...changes.slider };
  const update = (patch: SliderEdits) =>
    stage({ ...changes, slider: { ...changes.slider, ...patch } });
  const [values, setValues] = useState<Record<string, number>>({
    Standard: 60,
    Hue: 220,
  });
  const [state, setState] = useState<(typeof sliderStates)[number]>("Rest");
  const [sample, setSample] = useState("Standard");
  const value = values[sample];
  const hue = sample === "Hue";
  return (
    <div className={s.buttonEditor}>
      <div className={s.buttonPreview}>
        <div className={s.buttonOptions}>
          <Tabs
            label="Slider example"
            value={sample}
            options={["Standard", "Hue"]}
            change={setSample}
          />
        </div>
        <Samples theme={theme} kind="Slider">
          {(mode) => (
            <Slider
              aria-label={mode + " slider"}
              unit={hue ? "°" : "%"}
              preview={state}
              changes={changes}
              disabled={state === "Disabled"}
              value={value}
              max={hue ? 360 : 100}
              hue={hue}
              onChange={(e) =>
                setValues({ ...values, [sample]: e.target.valueAsNumber })
              }
            />
          )}
        </Samples>
        <Tabs
          label="Slider state"
          options={sliderStates}
          value={state}
          change={setState}
        />
      </div>
      <Properties>
        <PropertyGroups labels={["Size", "Colors", "Motion"]}>
          {panel => <>
            {panel === "Colors"
              ? sliderPartIds.map((part) => (
                  <ColorChoice
                    key={part}
                    component="Slider"
                    label={sliderParts[part][0]}
                    options={sliderParts[part][1]}
                    current={sliderRole(part, changes)}
                    pair={theme.pair}
                    edit={(role) => update({ roles: { ...r.roles, [part]: role } })}
                  />
                ))
              : (panel === "Motion"
                  ? (["growth", "duration"] as const)
                  : (["track", "thumb", "radius"] as const)
                ).map((key) => (
                  <Range
                    key={key}
                    name={sliderLabels[key]}
                    value={r[key]}
                    range={sliderRanges[key]}
                    unit={key === "duration" ? "ms" : "px"}
                    edit={(v) => update({ [key]: v })}
                  />
                ))}
          </>}
        </PropertyGroups>
      </Properties>
    </div>
  );
}
