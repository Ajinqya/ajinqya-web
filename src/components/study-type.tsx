import type { CSSProperties } from "react";
import { baseFont } from "@/lib/brand";
import { featureSettings, type Study } from "@/lib/tokens/study";
import styles from "./color-study.module.css";

export function typeStyle(study: Study) {
  return {
    fontFeatureSettings: featureSettings(study.features),
    "--study-heading": baseFont,
    "--study-body": baseFont,
    "--study-title-size": (study.titleSize ?? 42) / 16 + "rem",
    "--study-body-size": (study.bodySize ?? 18) / 16 + "rem",
    "--leading": study.leading ?? 1.65,
    "--tracking": (study.tracking ?? 0) / 100 + "em",
    "--measure": (study.measure ?? 62) + "ch",
    "--weight": Math.max(300, study.weight ?? 400),
  } as CSSProperties;
}

const controls = [
  ["bodySize", "Size", 13, 26, 1, 18, "px"],
  ["titleSize", "Title", 24, 68, 1, 42, "px"],
  ["leading", "Line height", 1.15, 2.1, 0.05, 1.65, ""],
  ["tracking", "Tracking", -2, 5, 0.25, 0, "%"],
  ["measure", "Measure", 36, 85, 1, 62, "ch"],
  ["weight", "Weight", 300, 900, 25, 400, ""],
] as const;

export function StudyType({ study, change }: { study: Study; change: (study: Study) => void }) {
  return (
    <details className={styles.advanced}>
      <summary>Typesetting</summary>
      <div className={styles.ranges}>
        {controls.map(([key, label, min, max, step, base, unit]) => {
          const value = Math.max(min, study[key] ?? base);
          return (
            <label key={key}>
              {label} <output>{value}{unit}</output>
              <input type="range" aria-label={label} min={min} max={max}
                step={step} value={value}
                onChange={e => change({ ...study, [key]: e.target.valueAsNumber })} />
            </label>
          );
        })}
      </div>
    </details>
  );
}
