"use client";
import * as React from "react";
import { Button } from "@/components/ui/button";
import type { DesignSystem } from "@/lib/design-system";

export function FontComparison({ system, onChange }: { system: DesignSystem; onChange: (next: DesignSystem) => void }) {
  const [weight, setWeight] = React.useState(500);
  const [size, setSize] = React.useState(28);
  const [sample, setSample] = React.useState("A place for things worth keeping.");
  const [notice, setNotice] = React.useState("");
  return <section className="ds-font-comparison" aria-label="Font comparison"><header><h2>Compare fonts</h2><label>Weight<select aria-label="Comparison weight" value={weight} onChange={(event) => setWeight(Number(event.target.value))}>{[300, 400, 500, 600, 700].map((value) => <option key={value}>{value}</option>)}</select></label><label>Size<input type="range" aria-label="Comparison size" min={16} max={48} value={size} onChange={(event) => setSize(Number(event.target.value))} /><output>{size}px</output></label></header><label className="ds-field">Specimen<input value={sample} aria-label="Font comparison text" onChange={(event) => setSample(event.target.value)} /></label><div className="ds-font-pair">{(["Aileron", "Aspekta"] as const).map((font) => <section key={font}><h3>{font}</h3><p className="ds-font-sample" style={{ fontFamily: `var(--font-${font.toLowerCase()}), sans-serif`, fontSize: size, fontWeight: weight, letterSpacing: 0 }}>{sample || "A place for things worth keeping."}</p><p style={{ fontFamily: `var(--font-${font.toLowerCase()}), sans-serif`, fontWeight: 400 }}>An ongoing collection of work, ideas and experiments. Built with care, one decision at a time.</p><code>{font === "Aileron" && weight === 500 ? "500 requested / 400 rendered" : `${weight} rendered`}</code><Button variant="outline" onClick={() => {
      onChange({ ...system, definitions: system.definitions.map((entry) => entry.id === "font-title" || entry.id === "font-text" ? { ...entry, value: `var(--font-${font.toLowerCase()}), Arial, ui-sans-serif, system-ui, sans-serif` } : entry.id === "weight-title" || entry.id === "weight-label" ? { ...entry, value: weight } : entry) });
      setNotice(`${font} applied. Titles and labels: ${weight}. Body weight unchanged.`);
    }}>Use {font}</Button></section>)}</div><p role="status">{notice}</p></section>;
}
