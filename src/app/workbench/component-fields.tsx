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
import { Button } from "./button";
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
          <select
            aria-label={label + " size"}
            value={text.size}
            onChange={(e) =>
              edit({ size: e.target.value as ComponentText["size"] })
            }
          >
            {compactSteps.map((id) => (
              <option key={id} value={id}>
                text-{id}
              </option>
            ))}
          </select>
          <select
            aria-label={label + " weight"}
            value={text.weight}
            onChange={(e) =>
              edit({ weight: e.target.value as ComponentText["weight"] })
            }
          >
            {Object.keys(weights).map((id) => (
              <option key={id}>{id}</option>
            ))}
          </select>
          <select
            aria-label={label + " line height"}
            value={text.line}
            onChange={(e) =>
              edit({ line: e.target.value as ComponentText["line"] })
            }
          >
            <option value="auto">Auto</option>
            {Object.keys(leading).map((id) => (
              <option key={id}>{id}</option>
            ))}
          </select>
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
    <label className={s.setting}>
      {label}
      <span className={s.binding}>
        {modes.map((mode) => (
          <i
            key={mode}
            title={mode}
            style={{ backgroundColor: pair[mode][`--${current}`] }}
          />
        ))}
        {options.length === 1 ? (
          <code>{current}</code>
        ) : (
          <select
            aria-label={component + " " + label}
            value={current}
            onChange={(e) => edit(e.target.value as Role)}
          >
            {options.map((role) => (
              <option key={role}>{role}</option>
            ))}
          </select>
        )}
      </span>
    </label>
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
    <label className={s.slider}>
      {name}
      <input
        type="range"
        aria-label={name}
        min={range[0]}
        max={range[1]}
        step={range[2]}
        value={value}
        onChange={(e) => edit(e.target.valueAsNumber)}
      />
      <output>
        {value}
        {unit}
      </output>
    </label>
  );
}
