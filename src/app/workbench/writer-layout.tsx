import { useState, type CSSProperties } from "react";
import { roleIds } from "@/lib/workbench-foundations";
import { LabControls } from "@/components/lab-controls";
import { Button } from "./button";
import { Slider } from "./controls";
import s from "./workspace.module.css";

const gripTokens = roleIds.filter(role => role.startsWith("icon-") && role !== "icon-inverted-strong");
const settings = [
  ["page", "Page max width", 800, 480, 1600, 10],
  ["width", "Text width", 640, 360, 920, 10],
  ["margin", "Page margin", 64, 0, 64, 2],
  ["padding", "Page padding", 64, 24, 112, 2],
  ["gap", "Block spacing", 7, 0, 40, 1],
  ["heading", "Before headings", 24, 0, 64, 1],
  ["list", "List spacing", 6, 0, 24, 1],
  ["grip", "Grip size", 12, 10, 24, 1],
] as const;
const typography = [
  ["h1-size", "H1 font size", 32, 12, 64, 1],
  ["h1-height", "H1 line height", 115, 90, 220, 1],
  ["h2-size", "H2 font size", 24, 10, 56, 1],
  ["h2-height", "H2 line height", 140, 90, 220, 1],
  ["paragraph-size", "Paragraph font size", 16, 10, 32, 1],
  ["paragraph-height", "Paragraph line height", 150, 90, 220, 1],
] as const;
type Setting = typeof settings[number] | typeof typography[number];
type Layout = Partial<Record<Setting[0], number>> & { color?: string };
const key = "workbench:writer-layout";
const local = process.env.NODE_ENV === "development";

export function useWriterLayout() {
  const [values, setValues] = useState<Layout>(() => {
    if (local && typeof window !== "undefined") {
      try {
        const saved = JSON.parse(localStorage.getItem(key) || "{}");
        return saved && typeof saved === "object" ? saved : {};
      }
      catch { return {}; }
    }
    return {};
  });
  function update(next: Layout) {
    setValues(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* session only */ }
  }
  const color = values.color && /^#[0-9a-f]{6}$/i.test(values.color) ? values.color : undefined;
  const token = gripTokens.find(role => role === values.color) ?? "icon-neutral-subtle";
  const style = (local ? { "--writer-grip-color": color ?? "var(--" + token + ")" } : {}) as CSSProperties;
  function control([id, label, initial, min, max, step]: Setting) {
    const saved = values[id];
    const unit = id.endsWith("-height") ? "%" : "px";
    const value = typeof saved === "number" && saved >= min && saved <= max ? saved : initial;
    if (id in values) Object.assign(style, { ["--writer-" + id]: value + unit });
    return <div key={id}>{label}
      <Slider aria-label={label} value={value} min={min} max={max} step={step} unit={unit}
        onChange={event => update({ ...values, [id]: Number(event.target.value) })} />
    </div>;
  }
  const controls = local && (
    <LabControls title="Writing layout" startLeft={false}>
      <div className={s.writerSettings}>
        {settings.map(control)}
        <div className={s.gripColor}>
          Grip color
          <input type="color" aria-label="Grip color" value={color ?? "#808080"}
            onChange={event => update({ ...values, color: event.target.value })} />
          <div className={s.gripTokens}>
            {gripTokens.map(role => (
              <button key={role} type="button" title={role} aria-label={role}
                aria-pressed={!color && token === role} style={{ color: "var(--" + role + ")" }}
                onClick={() => update({ ...values, color: role })} />
            ))}
          </div>
        </div>
        <fieldset className={s.writerSettings}>
          <legend>Typography</legend>
          {typography.map(control)}
        </fieldset>
        <Button variant="outline" onClick={() => update({})}>Reset layout</Button>
      </div>
    </LabControls>
  );
  return { style, controls };
}
