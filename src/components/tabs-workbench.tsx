"use client";
import * as React from "react";
import type { DesignSystem } from "@/lib/design-system";
import { defaultTabsRecipe, tabsRecipeLabels, type TabsRecipe } from "@/lib/component-recipes";

const entries = [
  { label: "Overview", content: "A living archive of work, ideas and experiments." },
  { label: "Details", content: "Thoughtful decisions, shared foundations and room to grow." },
  { label: "Activity", content: "The latest changes and additions to this collection." },
];

export function TabsWorkbench({ system, onChange }: { system: DesignSystem; onChange: (next: DesignSystem) => void }) {
  const [active, setActive] = React.useState(0);
  const id = React.useId();
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const recipe = system.tabsRecipe ?? defaultTabsRecipe;
  const [outlined, setOutlined] = React.useState(false);
  const mode = outlined ? "underline" : "segmented";
  return <div className="ds-editor"><header className="ds-page-heading"><p>Design System / Components</p><h1>Content tabs</h1></header>
    <label className="ds-field">Appearance<select aria-label="Tabs appearance" value={mode} onChange={(event) => setOutlined(event.target.value === "underline")}><option value="segmented">Segmented</option><option value="underline">Underline</option></select></label>
    <div className="ds-tabs-specimen" data-appearance={mode}><div role="tablist" aria-label="Archive content" className="wb-content-tabs">{entries.map((entry, index) => <button type="button" role="tab" id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`} aria-selected={active === index} tabIndex={active === index ? 0 : -1} key={entry.label} ref={(node) => { refs.current[index] = node; }} onClick={() => setActive(index)} onKeyDown={(event) => {
      const next = event.key === "ArrowRight" ? (index + 1) % entries.length : event.key === "ArrowLeft" ? (index + entries.length - 1) % entries.length : event.key === "Home" ? 0 : event.key === "End" ? entries.length - 1 : null;
      if (next === null) return;
      event.preventDefault(); setActive(next); refs.current[next]?.focus();
    }}>{entry.label}</button>)}</div>{entries.map((entry, index) => <div role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} hidden={active !== index} tabIndex={0} key={entry.label}><h2>{entry.label}</h2><p>{entry.content}</p></div>)}</div>
    <section className="ds-tab-bindings"><h2>Component recipe</h2>{(Object.keys(recipe) as (keyof TabsRecipe)[]).filter((part) => !outlined || !["track", "idle", "selected"].includes(part)).map((part) => {
      const role = system.colors.find((entry) => entry.id === recipe[part]);
      const definition = (dark: boolean) => !role ? "transparent" : system.definitions.find((entry) => entry.id === (dark && role.mode !== "static" ? role.dark : role.light))?.name;
      return <label key={part}><span>{tabsRecipeLabels[part]}<code>tabs-{part}</code></span><select aria-label={tabsRecipeLabels[part]} value={recipe[part]} onChange={(event) => onChange({ ...system, tabsRecipe: { ...recipe, [part]: event.target.value } })}>{!["label", "selectedLabel", "border", "focus"].includes(part) && <option value="transparent">transparent</option>}{system.colors.filter((entry) => ["label", "selectedLabel"].includes(part) ? entry.name.startsWith("text-") : part === "focus" ? entry.name.startsWith("ring-") || entry.name.startsWith("border-") : part === "border" ? entry.name.startsWith("border-") : entry.name.startsWith("bg-")).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select><small>Light: {definition(false)}<br />Dark: {definition(true)}</small></label>;
    })}</section>
  </div>;
}
