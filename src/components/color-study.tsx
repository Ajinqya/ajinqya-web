import { ReadingStudy } from "./reading-study";
import { useState, type CSSProperties } from "react";
import {
  initialStudy,
  accents,
  studyLc,
  studyFills,
  studyRoles,
  type Study,
} from "@/lib/tokens/study";
import { contrastRatio } from "@/lib/color-foundations";
import styles from "./color-study.module.css";
import { bundled, StudyType, typeStyle } from "./study-type";

const screens = ["Journal", "Settings", "Workspace"];
const roles = ["strong", "normal", "subtle"] as const;
type Interaction = {
  enabled: boolean;
  selected: number;
  role: (typeof roles)[number];
  toggle: () => void;
  choose: (index: number) => void;
};

function Sample({
  study,
  dark,
  screen,
  face,
  index,
  next,
  enabled,
  selected,
  toggle,
  choose,
  role,
}: Interaction & {
  study: Study;
  dark: boolean;
  screen: number;
  face: string;
  index: number;
  next: () => void;
}) {
  const fills = studyFills(dark, study);
  const rows = ["Rising Design System", "Motion studies", "Field notes"];
  const colorsFor = (fill: string) =>
    studyRoles(
      fill,
      study.divider,
      study.matched ? (study.target ?? 1.5) : undefined,
    );
  function paint(fill: string, colors = colorsFor(fill)) {
    return {
      backgroundColor: fill,
      "--paper": fill,
      "--accent": fills.brand,
      color: colors.strong,
      "--line": colors.line,
      "--copy": colors.normal,
      "--meta": colors.subtle,
    } as CSSProperties;
  }
  return (
    <section
      className={styles.sample}
      aria-label={dark ? "Dark study" : "Light study"}
      style={paint(fills.subtle)}
    >
      {screen === 0 ? (
        <div style={paint(fills.normal)}>
          <ReadingStudy study={study} face={face} index={index} next={next} />
        </div>
      ) : (
        <>
          <div className={styles.caption}>
            {dark ? "02 / Dark" : "01 / Light"}
            <span className={styles.chips}>
              {[fills.subtle, fills.normal, fills.brand].map((color, index) => (
                <i key={index} title={color} style={{ background: color }} />
              ))}
            </span>
          </div>
          <div className={styles.content} style={paint(fills.normal)}>
            <h2>
              {study.specimen ||
                ["Ajinkya Gajbhiye", "Preferences", "Project files"][screen]}
            </h2>
            {screen === 1 ? (
              <>
                <p>Choose how often you hear about new projects and writing.</p>
                <button
                  className={styles.row}
                  role="switch"
                  aria-checked={enabled}
                  onClick={toggle}
                >
                  Weekly digest <span>{enabled ? "On" : "Off"}</span>
                </button>
              </>
            ) : (
              rows.map((row, index) => (
                <button
                  className={styles.row}
                  key={row}
                  aria-pressed={selected === index}
                  onClick={() => choose(index)}
                >
                  {row}
                  <span>{selected === index ? "Selected" : "Open"}</span>
                </button>
              ))
            )}
          </div>
          <div className={styles.art} style={paint(fills.brand)}>
            <svg
              viewBox="0 0 440 100"
              aria-hidden="true"
              preserveAspectRatio="none"
            >
              {Array.from({ length: 12 }, (_, i) => (
                <path
                  key={i}
                  d={`M${12 + i * 32} 100 Q${135 + i * 25} -98 ${290 + i * 13} 100`}
                  fill="none"
                  stroke="currentColor"
                />
              ))}
            </svg>
            <div className={styles.caption}>
              {screen === 0
                ? "Selected work"
                : screen === 1
                  ? "Weekly digest"
                  : "Selected file"}
              <span>
                {screen === 1
                  ? enabled
                    ? "On"
                    : "Off"
                  : rows[screen === 2 ? selected : 0]}
              </span>
            </div>
          </div>
        </>
      )}
      <div className={styles.metrics}>
        <div>
          <span>Surface</span>
          <span>Text · Lc</span>
          <span>WCAG</span>
          <span>Divider</span>
        </div>
        {Object.entries(fills).map(([name, fill]) => {
          const colors = colorsFor(fill);
          const text = colors[role];
          const ratio = contrastRatio(text, fill);
          return (
            <div key={name} style={paint(fill, colors)}>
              <span>{name}</span>
              <span>
                <b style={{ color: text }}>Aa</b>{" "}
                {studyLc(text, fill).toFixed(0)}
              </span>
              <span>
                {ratio.toFixed(2)}:1{ratio < 4.5 && <small>Below 4.5</small>}
              </span>
              <span>
                {contrastRatio(colors.line, fill).toFixed(2)}:1
                <small>{colors.opacity.toFixed(1)}%</small>
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function ColorStudy({
  dark,
  study = initialStudy,
  change,
}: {
  dark: boolean;
  study?: Study;
  change: (study: Study) => void;
}) {
  const [hover, preview] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [extra, setExtra] = useState<string[]>([]);
  const stored = study.font ?? study.bodyFont ?? "Aspekta";
  const face = hover ?? (bundled.includes(stored) || extra.includes(stored) ? stored : "Aspekta");
  const [screen, setScreen] = useState(0);
  const [enabled, setEnabled] = useState(true);
  const [selected, choose] = useState(0);
  const [role, setRole] = useState<Interaction["role"]>("strong");
  return (
    <div className={`ds-editor ${styles.study}`}>
      <div className={styles.tools}>
        <div>
          {screens.map((name, i) => (
            <button
              key={name}
              aria-pressed={screen === i}
              onClick={() => setScreen(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <div>
          {Object.entries(accents).map(([name, accent]) => (
            <button
              key={name}
              title={name}
              aria-label={name}
              aria-pressed={study.accent === accent}
              onClick={() => change({ ...study, accent })}
            >
              <i style={{ background: accent }} />
            </button>
          ))}
        </div>
        <label>
          Brand tint {study.tint ?? 50}%
          <input
            type="range"
            min="0"
            max="100"
            value={study.tint ?? 50}
            onChange={(e) => change({ ...study, tint: e.target.valueAsNumber })}
          />
        </label>
        <button onClick={() => change(initialStudy)}>Reset study</button>
      </div>
      <div className={styles.bar}>
        <StudyType
          study={study}
          change={change}
          preview={preview}
          extra={extra}
          addFont={(name) => setExtra((prev) => Array.from(new Set([...prev, name])))}
        />
        {screen === 0 && (
          <div className={styles.layouts}>
            {(["Essay", "Drafting", "Index"] as const).map((layout) => (
              <button
                key={layout}
                aria-pressed={(study.layout ?? "Drafting") === layout}
                onClick={() => change({ ...study, layout })}
              >
                {layout}
              </button>
            ))}
          </div>
        )}
      </div>
      <details className={styles.advanced}>
        <summary>Custom text & contrast</summary>
        <textarea
          aria-label="Custom passage"
          placeholder="Paste a reading sample"
          value={study.passage ?? ""}
          onChange={(e) => change({ ...study, passage: e.target.value })}
        />
        <input
          aria-label="Custom headline"
          placeholder="Custom headline"
          value={study.specimen ?? ""}
          onChange={(e) => change({ ...study, specimen: e.target.value })}
        />
        <div className={styles.tools}>
          <label>
            Surface difference {study.separation}
            <input
              type="range"
              min="1"
              max="12"
              value={study.separation}
              onChange={(e) =>
                change({ ...study, separation: e.target.valueAsNumber })
              }
            />
          </label>
          <label>
            Light · L {study.lightness ?? 98}%
            <input
              type="range"
              min="88"
              max="100"
              value={study.lightness ?? 98}
              onChange={(e) =>
                change({ ...study, lightness: e.target.valueAsNumber })
              }
            />
          </label>
          <label>
            Dark · L {study.darkness ?? 31}%
            <input
              type="range"
              min="14"
              max="40"
              value={study.darkness ?? 31}
              onChange={(e) =>
                change({ ...study, darkness: e.target.valueAsNumber })
              }
            />
          </label>
          <div>
            {["Fixed opacity", "Match contrast"].map((name, i) => (
              <button
                key={name}
                aria-pressed={Boolean(study.matched) === Boolean(i)}
                onClick={() => change({ ...study, matched: Boolean(i) })}
              >
                {name}
              </button>
            ))}
          </div>
          {study.matched ? (
            <label>
              Divider {(study.target ?? 1.5).toFixed(2)}:1
              <input
                type="range"
                min="1.1"
                max="3"
                step="0.05"
                value={study.target ?? 1.5}
                onChange={(e) =>
                  change({ ...study, target: e.target.valueAsNumber })
                }
              />
            </label>
          ) : (
            <label>
              Divider {study.divider}%
              <input
                type="range"
                min="5"
                max="50"
                value={study.divider}
                onChange={(e) =>
                  change({ ...study, divider: e.target.valueAsNumber })
                }
              />
            </label>
          )}
          <label>
            Text sample
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Interaction["role"])}
            >
              {roles.map((name) => (
                <option key={name} value={name}>
                  text-neutral-{name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </details>
      <div className={styles.pair} style={typeStyle(study, face)}>
        <Sample
          face={face}
          index={index}
          next={() => setIndex(1 - index)}
          study={study}
          dark={dark}
          screen={screen}
          enabled={enabled}
          selected={selected}
          choose={choose}
          toggle={() => setEnabled(!enabled)}
          role={role}
        />
      </div>
      <p className={styles.note}>
        Study only · Saved with local directions and JSON. Live site and CSS
        export unchanged.
      </p>
    </div>
  );
}
