"use client";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { defaultPattern, patternStyle, patternCss, type BackgroundPattern } from "@/lib/background-patterns";
import type { DesignSystem } from "@/lib/design-system";

export function PatternWorkbench({ system, onChange }: { system: DesignSystem; onChange: (system: DesignSystem) => void }) {
  const pattern = system.pattern ?? defaultPattern;
  const [notice, setNotice] = React.useState("");
  const patch = (value: Partial<BackgroundPattern>) => { onChange({ ...system, pattern: { ...pattern, ...value } }); setNotice(""); };
  const css = patternCss(pattern, system.colors);
  return <div className="ds-editor"><header className="ds-page-heading"><p>Design System / Foundations</p><h1>Patterns</h1></header>
    <div className="ds-pattern-controls">
      <label>Pattern<select value={pattern.kind} onChange={(event) => patch({ kind: event.target.value as BackgroundPattern["kind"] })}>{["grid", "dots", "lines", "diagonal"].map((kind) => <option key={kind}>{kind}</option>)}</select></label>
      {([ ["spacing", "Spacing", 8, 80, 1], ["thickness", "Thickness", 0.5, 4, 0.5], ["opacity", "Opacity", 0, 1, 0.01] ] as const).map(([key, label, min, max, step]) => <label key={key}>{label}<span><input aria-label={`Pattern ${label.toLowerCase()}`} type="range" min={min} max={max} step={step} value={pattern[key]} onChange={(event) => patch({ [key]: Number(event.target.value) })} /><output>{key === "opacity" ? `${Math.round(pattern[key] * 100)}%` : `${pattern[key]}px`}</output></span></label>)}
      {(["background", "ink"] as const).map((key) => <label key={key}>{key === "ink" ? "Pattern color" : "Background color"}<select value={pattern[key]} onChange={(event) => patch({ [key]: event.target.value })}>{system.colors.filter((role) => key === "ink" || role.name.startsWith("bg-")).map((role) => <option value={role.id} key={role.id}>{role.name}</option>)}</select></label>)}
    </div>
    <div className="ds-pattern-preview" aria-label={`${pattern.kind} pattern preview`} style={patternStyle(pattern, system.colors)} />
    <div className="ds-tools"><Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(css); setNotice("CSS copied"); } catch { setNotice("Copy unavailable. CSS is shown below."); } }}><Icon name="copy" size="sm" />Copy CSS</Button><Button variant="ghost" onClick={() => onChange({ ...system, pattern: { ...defaultPattern } })}>Reset</Button><span role="status">{notice}</span></div>
    <pre className="ds-pattern-code"><code>{css}</code></pre>
  </div>;
}
