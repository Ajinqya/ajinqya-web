import { Icon } from "./ui/icon";
import { baseFamily } from "@/lib/brand";
import {
  alternates, defaultFeatures, featureSettings, toggleFeature,
  type Feature, type Study,
} from "@/lib/tokens/study";
import styles from "./type-specimens.module.css";

export function OpenType({ study, change }: { study: Study; change: (study: Study) => void }) {
  const active = study.features ?? defaultFeatures;
  return (
    <details className={styles.features}>
      <summary>OpenType · {active.length}</summary>
      <div className={styles.heading}>
        <strong>{baseFamily}</strong>
        <button title="Restore curled l and serif I" aria-label="Reset OpenType"
          onClick={() => change({ ...study, features: defaultFeatures })}><Icon name="reset" size="sm" /></button>
      </div>
      <div className={styles.proof} style={{ fontFeatureSettings: featureSettings(active) }}>
        Joan Riley * Gallery! Studio Il1 · 0123456789 · Дд
      </div>
      {["Stylistic sets", "Character variants"].map((title, i) => (
        <fieldset key={title}>
          <legend>{title}</legend>
          <div className={styles.options}>
            {(Object.keys(alternates) as Feature[]).filter(tag => tag.startsWith(i ? "cv" : "ss")).map(tag => {
              const [label, sample] = alternates[tag];
              return (
                <label key={tag}>
                  <span style={{ fontFeatureSettings: featureSettings([tag]) }}>{sample}</span>
                  <div><small>{tag}</small>{label}</div>
                  <input type="checkbox" aria-label={tag + " " + label} checked={active.includes(tag)}
                    onChange={() => change({ ...study, features: toggleFeature(active, tag) })} />
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </details>
  );
}
