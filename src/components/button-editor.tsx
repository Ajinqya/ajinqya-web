import { useState, type CSSProperties } from "react";
import { Icon } from "./ui/icon";
import { buttonDefaults, type ButtonFinish } from "@/lib/tokens/study";
import { ColorValueEditor } from "./token-controls";
import styles from "./signal-study.module.css";

const states = ["Live", "Rest", "Hover", "Pressed"] as const;
export type PreviewState = typeof states[number];
const layers = {
  Gradient: ["start", "end", "angle"],
  Stroke: ["stroke", "width", "edge"],
  Inset: ["inset", "insetY", "insetBlur"],
  Shadow: ["shadow", "x", "y", "blur", "spread", "glow"],
  Interaction: ["hover", "saturation", "travel", "press"],
} as const;
const fields = {
  start: ["Start"], end: ["End"], angle: ["Angle", 0, 360, "deg"],
  stroke: ["Stroke"], width: ["Width", 0, 4, "px"], edge: ["Bottom edge", 0, 6, "px"],
  inset: ["Inset"], insetY: ["Inset Y", -6, 6, "px"], insetBlur: ["Inset blur", 0, 12, "px"],
  shadow: ["Shadow"], x: ["X", -20, 20, "px"], y: ["Y", -20, 30, "px"],
  blur: ["Blur", 0, 48, "px"], spread: ["Spread", -16, 16, "px"], glow: ["Glow", 0, 100, "%"],
  hover: ["Hover brightness", 70, 130, "%"], saturation: ["Hover saturation", 0, 180, "%"],
  travel: ["Press travel", 0, 6, "px"], press: ["Press shading", 0, 100, "%"],
} as const;

export function buttonStyle(value: ButtonFinish) {
  return Object.fromEntries(Object.entries(fields).map(([key, field]) => [
    "--btn-" + key, String(value[key as keyof ButtonFinish]) + (field[3] ?? ""),
  ])) as CSSProperties;
}

export function ButtonEditor({ value, state, preview, change }: {
  value: ButtonFinish;
  state: PreviewState;
  preview: (state: PreviewState) => void;
  change: (value: ButtonFinish) => void;
}) {
  const [layer, select] = useState<keyof typeof layers>("Gradient");
  return (
    <details className={styles.editor} onToggle={e => { if (!e.currentTarget.open) preview("Live"); }}>
      <summary>Button treatment</summary>
      <div className={styles.switches}>
        <div role="group" aria-label="Preview state">
          {states.map(name => <button key={name} aria-pressed={state === name}
            onClick={() => preview(name)}>{name}</button>)}
        </div>
        <button aria-label="Reset button treatment" title="Reset button treatment"
          onClick={() => { change(buttonDefaults); preview("Live"); }}><Icon name="reset" size="sm" /></button>
      </div>
      <div className={styles.switches} role="group" aria-label="Button layers">
        {(Object.keys(layers) as (keyof typeof layers)[]).map(name => (
          <button key={name} aria-pressed={layer === name} onClick={() => select(name)}>{name}</button>
        ))}
      </div>
      <div className={styles.fields}>
        {layers[layer].map(key => {
          const [label, min, max, unit] = fields[key];
          const current = value[key];
          return typeof current === "string" ? (
            <div key={key}>{label}
              <ColorValueEditor label={label} value={current}
                onChange={color => change({ ...value, [key]: color })} />
            </div>
          ) : (
            <label key={key}>{label} <output>{current}{unit}</output>
              <input type="range" aria-label={label} min={min} max={max} value={current}
                onChange={e => change({ ...value, [key]: e.target.valueAsNumber })} />
            </label>
          );
        })}
      </div>
    </details>
  );
}
