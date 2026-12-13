"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Color from "colorjs.io";
import { LabControls } from "./lab-controls";
import { Icon } from "@/components/ui/icon";
import { compositeColor, sentiments, defaultSentiments, type Sentiment } from "@/lib/color-foundations";
import { colorDefinition, type DesignSystem } from "@/lib/design-system";
import { harmonise, inkRoles, optimiseFill, resolveInk, strategies, type Polarity, type Strategy } from "@/lib/context-ink";
import styles from "./context-study.module.css";

const levels = ["subtle", "normal", "strong"] as const;
const bindings: Record<Sentiment, string[]> = {
  neutral: ["", "", "surfaceInverse"],
  brand: ["bg-brand-weakest", "", "primary"],
  negative: ["bg-negative-weakest", "", "destructive"],
  positive: ["bg-positive-weakest"],
  warning: ["bg-warning-weakest"],
};

// Unmapped steps are candidates for review, not new system defaults.
const steps = { light: [50, 100, 600], dark: [950, 900, 400] } as const;

function oklch(value: string) {
  return new Color(value).to("oklch").toString({ precision: 4 });
}

function Specimen({ label, fill, ink, disabled }: {
  label: string; fill: string; ink: ReturnType<typeof resolveInk>; disabled: boolean;
}) {
  const [saved, setSaved] = useState(false);
  const limited = ink.strong.contrast - ink.normal.contrast < .25 || ink.normal.contrast - ink.subtle.contrast < .25;
  return <section aria-label={label}>
    <header className={styles.caption}><span>{label}</span><code>{oklch(fill)}</code></header>
    <article className={styles.sample} style={{
      background: fill, color: ink.strong.value, "--line": ink.line.value,
      "--copy": ink.normal.value, "--meta": ink.subtle.value,
    } as CSSProperties}>
      <div className={styles.meta}><Icon name="swatches" size="sm" /> Design notes <span>06 / 12</span></div>
      <h2 style={{ color: ink.strong.value }}>Drawing with light</h2>
      <p>A single line can separate two ideas. Its weight, color and the space around it decide which one you see first.</p>
      <footer><span>4 min read</span>
        <button type="button" disabled={disabled} aria-pressed={saved} onClick={() => setSaved(!saved)}>
          <Icon name={saved ? "check" : "bookmark"} size="sm" />{saved ? "Saved" : "Save"}
        </button>
      </footer>
    </article>
    <details className={styles.metrics}>
      <summary>Resolved colors {ink.subtle.contrast < 4.5 ? <span>Low contrast</span> : limited && <span>Limited hierarchy</span>}</summary>
      {inkRoles.map(role => <div key={role}>
        <i style={{ background: ink[role].value }} />
        <span>{role === "line" ? "Divider" : role}</span>
        <code>{oklch(ink[role].value)}</code>
        <strong>{ink[role].contrast.toFixed(2)}:1</strong>
      </div>)}
    </details>
  </section>;
}

export function ContextStudy({ system, dark }: { system: DesignSystem; dark: boolean }) {
  const [compare, setCompare] = useState(true);
  const [tint, setTint] = useState(80);
  const [target, setTarget] = useState(8);
  const [ink, setInk] = useState<Polarity>("Auto");
  const [strategy, setStrategy] = useState<Strategy>("Context");
  const [purpose, setPurpose] = useState<Sentiment>("warning");
  const [level, setLevel] = useState<typeof levels[number]>("strong");
  const [disabled, setDisabled] = useState(false);
  const mode = dark ? "dark" : "light";
  const endpoints = useMemo(() => ([0, 1000] as const).map(step =>
    String(colorDefinition(system, "grey", step).value)), [system]);
  const page = endpoints[dark ? 1 : 0];
  const background = (sentiment: Sentiment, index: number) => {
    const family = system.sentiments?.[sentiment] ?? defaultSentiments[sentiment];
    const id = bindings[sentiment][index];
    const role = system.colors.find(entry => entry.id === id);
    const bound = role && system.definitions.find(entry => entry.id === role[role.mode === "static" ? "light" : mode]);
    const step = steps[mode][index];
    const definition = bound ?? colorDefinition(system, family, step);
    return { fill: compositeColor(String(definition.value), page), label: role?.name ?? `Trial / ${definition.name}` };
  };
  const { fill, label } = background(purpose, levels.indexOf(level));
  const reference = useMemo(() => resolveInk(page, page, endpoints, strategy), [page, endpoints, strategy]);
  const sample = useMemo(() => resolveInk(fill, page, endpoints, strategy), [fill, page, endpoints, strategy]);
  const tuned = useMemo(() => optimiseFill(fill, endpoints, target, ink, tint / 100), [fill, endpoints, target, ink, tint]);
  const tinted = useMemo(() => harmonise(fill, page, endpoints, tint / 100), [fill, page, endpoints, tint]);
  const optimised = useMemo(() => harmonise(tuned, page, endpoints, tint / 100, target), [tuned, page, endpoints, tint, target]);
  return <div className={`ds-editor ${styles.study}`}>
    <header className="ds-page-heading"><p>Design System / Foundations</p><h1>Context</h1></header>
    <LabControls title="Context controls">
      <div className={styles.options}>
        <div className="ds-segmented">
          <label><input type="radio" name="strategy" checked={compare} onChange={() => { setStrategy("Context"); setCompare(true); }} /><span>Compare</span></label>
          {strategies.map(name => <label key={name}>
          <input type="radio" name="strategy" checked={!compare && strategy === name} onChange={() => { setCompare(false); setStrategy(name); }} />
          <span>{name}</span>
        </label>)}</div>
        <label className={styles.checkbox}><input type="checkbox" checked={disabled} onChange={e => setDisabled(e.target.checked)} /> Disabled</label>
      </div>
      <div className={styles.palette}>
        {sentiments.map(name => <button type="button" key={name} aria-pressed={purpose === name} onClick={() => setPurpose(name)}>
          <i style={{ background: background(name, 2).fill }} />{name}
        </button>)}
        <div className="ds-segmented" role="group" aria-label="Background emphasis">
          {levels.map(name => <label key={name}>
            <input type="radio" name="emphasis" checked={level === name} onChange={() => setLevel(name)} />
            <span>{name}</span>
          </label>)}
        </div>
      </div>
      {compare && (
        <div className={styles.adjust}>
          <label>Ink tint <span>{tint}%</span>
            <input aria-label="Ink tint" type="range" min={0} max={100} value={tint} onChange={e => setTint(+e.target.value)} />
          </label>
          <label>Fill contrast <span>{target}:1</span>
            <input aria-label="Fill contrast" type="range" min={5} max={12} step={0.5} value={target} onChange={e => setTarget(+e.target.value)} />
          </label>
          <div>Optimised ink
            <div className="ds-segmented" role="group" aria-label="Optimised ink">
              {(["Auto", "Light", "Dark"] as const).map(name => <label key={name}>
                <input type="radio" name="ink" checked={ink === name} onChange={() => setInk(name)} />
                <span>{name}</span>
              </label>)}
            </div>
          </div>
        </div>
      )}
    </LabControls>
    {compare ? <>
      <div className={styles.trials}>
        <Specimen label="Context" fill={fill} ink={sample} disabled={disabled} />
        <Specimen label="Harmonised" fill={fill} ink={tinted} disabled={disabled} />
        <Specimen label="Optimised" fill={tuned} ink={optimised} disabled={disabled} />
      </div>
      <p className={styles.source}>Source: {label}</p>
    </> : <div className={styles.comparison}>
      <Specimen label="Page" fill={page} ink={reference} disabled={disabled} />
      <Specimen label={label} fill={fill} ink={sample} disabled={disabled} />
    </div>}
  </div>;
}
