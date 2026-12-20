import {
  compactSteps,
  controlHeight,
  controlHeights,
  heightRange,
  type ControlSize,
  weights,
  leading,
  modes,
  type ComponentText,
  type Role,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { ColorPicker } from "./color-picker";
import { Button } from "./button";
import { SingleSelect } from "./select";
import { Slider, SliderRow } from "./controls";
import s from "./workspace.module.css";

export function TextChoice({
  label,
  text,
  legacy,
  edit,
}: {
  label: string;
  text: ComponentText;
  legacy?: boolean;
  edit: (patch: Partial<ComponentText>) => void;
}) {
  return (
    <div className={s.setting}>
      {label}
      {legacy ? (
        <Button size="sm" onClick={() => edit({})}>
          Use shared scale
        </Button>
      ) : (
        <div className={s.textChoices}>
          <SingleSelect
            label={label + " size"}
            value={text.size}
            options={compactSteps}
            format={(id) => "text-" + id}
            change={(size) => edit({ size })}
          />
          <SingleSelect
            label={label + " weight"}
            value={text.weight}
            options={Object.keys(weights) as ComponentText["weight"][]}
            change={(weight) => edit({ weight })}
          />
          <SingleSelect
            label={label + " line height"}
            value={text.line}
            options={
              ["auto", ...Object.keys(leading)] as ComponentText["line"][]
            }
            format={(line) => (line === "auto" ? "Auto" : line)}
            change={(line) => edit({ line })}
          />
        </div>
      )}
    </div>
  );
}

export function ColorChoice({
  component,
  label,
  options,
  current,
  pair,
  edit,
}: {
  component: string;
  label: string;
  options: readonly Role[];
  current: Role;
  pair: Theme["pair"];
  edit: (role: Role) => void;
}) {
  return (
    <div className={s.setting}>
      {label}
      <div className={s.binding}>
        {options.length === 1 && modes.map((mode) => (
          <i
            key={mode}
            title={mode}
            style={{ backgroundColor: pair[mode][`--${current}`] ?? pair.light[`--${current}`] }}
          />
        ))}
        {options.length === 1 ? (
          <code>{current}</code>
        ) : (
          <ColorPicker
            label={component + " " + label}
            value={current}
            options={options}
            swatch={role => pair.light[`--${role}`]}
            change={edit}
          />
        )}
      </div>
    </div>
  );
}

export function SharedHeight({
  theme,
  size,
}: {
  theme: Theme;
  size: ControlSize;
}) {
  const { changes, stage } = theme;
  return (
    <Range
      name="Shared height"
      range={heightRange}
      value={controlHeight(changes, size)}
      edit={(height) => {
        const heights = { ...changes.heights, [size]: height };
        if (height === controlHeights[size]) delete heights[size];
        stage({ ...changes, heights });
      }}
    />
  );
}

export function Range({
  name,
  value,
  range,
  unit = "px",
  edit,
}: {
  name: string;
  value: number;
  range: readonly [number, number, number];
  unit?: string;
  edit: (value: number) => void;
}) {
  return (
    <SliderRow>
      {name}
      <Slider
        aria-label={name}
        unit={unit}
        min={range[0]}
        max={range[1]}
        step={range[2]}
        value={value}
        onChange={(e) => edit(e.target.valueAsNumber)}
      />
    </SliderRow>
  );
}
