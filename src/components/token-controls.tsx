"use client";
import * as React from "react";
import Color from "colorjs.io";
import { Input } from "@/components/ui/input";
import { colorValueWithAlpha } from "@/lib/color-foundations";
import { tokenNameAvailable, type DesignSystem } from "@/lib/design-system";

export function TokenName({ name, id, system, onChange }: { name: string; id: string; system: DesignSystem; onChange: (value: string) => void }) {
  const [edit, setEdit] = React.useState({ source: name, value: name });
  const draft = edit.source === name ? edit.value : name;
  const [error, setError] = React.useState("");
  function commit() {
    if (!tokenNameAvailable(system, id, name, draft)) { setError("Use a unique lowercase name with hyphens."); return; }
    setError(""); onChange(draft);
  }
  return <div><Input aria-label={`Name ${name}`} value={draft} aria-invalid={!!error} onChange={(event) => setEdit({ source: name, value: event.target.value })} onBlur={commit} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />{error && <span role="alert" className="ds-error">{error}</span>}</div>;
}

export function ColorValueEditor({ value, label, onChange }: { value: string; label: string; onChange: (value: string) => void }) {
  const [edit, setEdit] = React.useState({ source: value, value });
  const draft = edit.source === value ? edit.value : value;
  const [error, setError] = React.useState("");
  const parsed = new Color(value);
  const coords = [...parsed.to("oklch").coords.map((coordinate) => Number.isFinite(coordinate) ? coordinate ?? 0 : 0), parsed.alpha];
  const serialize = (next: number[]) => colorValueWithAlpha(next[0], next[1], next[2], next[3]);
  return <div className="ds-color-value"><span className="ds-swatch" style={{ background: value }} /><div><Input aria-label={`Raw ${label}`} value={draft} aria-invalid={!!error} onChange={(event) => setEdit({ source: value, value: event.target.value })} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} onBlur={() => {
    if (draft === value) { setError(""); return; }
    try { const color = new Color(draft); const next = color.to("oklch").coords.map((coordinate) => Number.isFinite(coordinate) ? coordinate ?? 0 : 0); onChange(serialize([...next, color.alpha])); setError(""); } catch { setError("Enter a valid CSS color."); }
  }} />{error && <span className="ds-error" role="alert">{error}</span>}<div className="ds-oklch">{["L", "C", "H", "A"].map((axis, index) => <label key={axis}>{axis}<input aria-label={`${label} ${axis}`} type="range" min="0" max={index === 1 ? 0.4 : index === 2 ? 360 : 1} step={index === 2 ? 1 : 0.001} value={coords[index]} onChange={(event) => { const next = [...coords]; next[index] = Number(event.target.value); onChange(serialize(next)); }} /></label>)}</div></div></div>;
}
