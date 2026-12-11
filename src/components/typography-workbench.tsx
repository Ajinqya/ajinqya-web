"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { FontComparison } from "@/components/font-comparison";
import { TokenName } from "@/components/token-controls";
import { applyTypeScale, type DesignSystem, type TypeScale, type TypeRecipe, type Definition, type TypeSize } from "@/lib/design-system";

function ScaleControls({ system, onChange }: { system: DesignSystem; onChange: (next: DesignSystem) => void }) {
  const [expanded, setExpanded] = React.useState(false);
  const scaleId = React.useId();
  const source = JSON.stringify(system.typeScale);
  const [draft, setDraft] = React.useState({ source, value: system.typeScale! });
  const scale = draft.source === source ? draft.value : system.typeScale!;
  const setScale = (value: TypeScale) => setDraft({ source, value });
  const [notice, setNotice] = React.useState("");
  const valid = Object.values(scale).every((entry) => Number.isFinite(entry.base) && entry.base >= 10 && entry.base <= 32 && Number.isFinite(entry.ratio) && entry.ratio >= 1.05 && entry.ratio <= 1.6);
  return <section className="ds-scale-editor" aria-label="Responsive type scale"><header><div><h2>Responsive scale</h2><code>base × ratioⁿ</code></div><div className="ds-tools"><Button variant="outline" size="icon" className="ds-scale-toggle" aria-label="Edit responsive scale" title="Edit responsive scale" aria-expanded={expanded} aria-controls={scaleId} onClick={() => setExpanded(!expanded)}><Icon name="settings" size="sm" /></Button><Button size="sm" disabled={!valid} onClick={() => { onChange(applyTypeScale(system, scale)); setNotice("Responsive type scale applied"); }}><Icon name="check" size="sm" />Apply scale</Button></div></header><div className="ds-scale-tiers" id={scaleId} data-expanded={expanded}>{(["mobile", "tablet", "desktop"] as const).map((tier) => <fieldset key={tier}><legend>{tier}<span>{tier === "mobile" ? "< 640 px" : tier === "tablet" ? "640–1023 px" : "≥ 1024 px"}</span></legend><label>Base / px<input type="number" aria-label={`${tier} type base`} value={Number.isNaN(scale[tier].base) ? "" : scale[tier].base} min={10} max={32} step={0.5} onChange={(event) => setScale({ ...scale, [tier]: { ...scale[tier], base: event.currentTarget.valueAsNumber } })} /></label><label>Ratio<input type="number" aria-label={`${tier} type ratio`} value={Number.isNaN(scale[tier].ratio) ? "" : scale[tier].ratio} min={1.05} max={1.6} step={0.01} onChange={(event) => setScale({ ...scale, [tier]: { ...scale[tier], ratio: event.currentTarget.valueAsNumber } })} /></label></fieldset>)}</div>{!valid && <p className="ds-error" role="alert">Base: 10–32 px. Ratio: 1.05–1.6.</p>}<p className="ds-change-status" role="status">{notice}</p></section>;
}

const properties = ["family", "size", "weight", "lineHeight", "letterSpacing"] as const;
const propertyLabels = { family: "Family", size: "Size", weight: "Weight", lineHeight: "Leading", letterSpacing: "Tracking" };

export function TypographyWorkbench({ system, onChange }: { system: DesignSystem; onChange: (next: DesignSystem) => void }) {
  const [role, setRole] = React.useState<"title" | "text">("title");
  const [selected, setSelected] = React.useState("title-xl");
  const [sample, setSample] = React.useState("A place for things worth keeping.");
  const [weight, setWeight] = React.useState<"light" | "regular" | "semibold" | "bold" | "">("");
  const [leading, setLeading] = React.useState<"tight" | "normal" | "relaxed" | "">("");
  const [tab, setTab] = React.useState<"Specimens" | "Definitions" | "Compare">("Compare");
  const [newKind, setNewKind] = React.useState<Definition["kind"]>("size");
  const recipe = system.typography.find((entry) => entry.id === selected)!;
  const patchRecipe = (patch: Partial<TypeRecipe>) => onChange({ ...system, typography: system.typography.map((entry) => entry.id === selected ? { ...entry, ...patch } : entry) });
  const patchDefinition = (id: string, patch: Partial<Definition>) => onChange({ ...system, definitions: system.definitions.map((entry) => entry.id === id ? { ...entry, ...patch } : entry) });
  return <div className="ds-editor ds-typography-page"><header className="ds-page-heading"><p>Design System / Foundations</p><h1>Typography</h1></header><ScaleControls system={system} onChange={onChange} />
    <div className="ds-type-toolbar"><fieldset className="ds-segmented"><legend className="sr-only">Typography role</legend>{(["title", "text"] as const).map((name) => <label key={name}><input type="radio" name="type-role" checked={role === name} onChange={() => { setRole(name); setSelected(`${name}-${recipe.id.split("-")[1]}`); }} /><span>{name === "title" ? "Titles" : "Text"}</span></label>)}</fieldset><div className="ds-tools" role="tablist" aria-label="Typography workspace">{(["Compare", "Specimens", "Definitions"] as const).map((name) => <button type="button" key={name} role="tab" aria-selected={tab === name} onClick={() => setTab(name)}>{name}</button>)}</div></div>
    {tab === "Compare" ? <FontComparison system={system} onChange={onChange} /> :
    tab === "Definitions" ? <section className="ds-definition-list"><div className="ds-section-heading"><h2>Raw definitions</h2><div className="ds-tools"><select aria-label="New typography definition property" value={newKind} onChange={(event) => setNewKind(event.target.value as Definition["kind"])}>{properties.map((property) => <option key={property} value={property}>{propertyLabels[property]}</option>)}</select><Button variant="outline" size="icon" aria-label="Add typography definition" title="Add typography definition" onClick={() => { const id = `custom-type-${crypto.randomUUID().slice(0, 8)}`; onChange({ ...system, definitions: [...system.definitions, { id, name: id, kind: newKind, value: newKind === "family" ? "Arial, sans-serif" : newKind === "weight" ? 300 : newKind === "lineHeight" ? 1.5 : newKind === "letterSpacing" ? 0 : 16 }] }); }}><Icon name="plus" size="sm" /></Button></div></div>{system.definitions.filter((entry) => ["family", "size", "weight", "lineHeight", "letterSpacing"].includes(entry.kind)).map((entry) => <div className="ds-type-definition" key={entry.id}><TokenName name={entry.name} id={entry.id} system={system} onChange={(name) => patchDefinition(entry.id, { name })} /><span>{entry.kind}</span><DefinitionValue definition={entry} onChange={(value) => patchDefinition(entry.id, { value })} /></div>)}</section> : <>
      <div className="ds-type-sample-controls"><Input aria-label="Type specimen text" value={sample} placeholder="Specimen text" onChange={(event) => setSample(event.target.value)} /><label>Weight modifier<select aria-label="Specimen weight modifier" value={weight} onChange={(event) => setWeight(event.target.value as typeof weight)}><option value="">Recipe default</option>{["light", "regular", "semibold", "bold"].map((name) => <option key={name}>{name}</option>)}</select></label><label>Leading modifier<select aria-label="Specimen leading modifier" value={leading} onChange={(event) => setLeading(event.target.value as typeof leading)}><option value="">Recipe default</option>{["tight", "normal", "relaxed"].map((name) => <option key={name}>{name}</option>)}</select></label></div>
      <div className="ds-type-workspace"><div className="ds-type-specimens"><div className="ds-type-scale-legend"><span>Semantic styles</span><span>Mobile / Tablet / Desktop · px</span></div>{system.typography.filter((entry) => entry.role === role).toReversed().map((entry) => {
        const size = system.definitions.find((definition) => definition.id === entry.size)!;
        return <button type="button" className="ds-type-specimen" key={entry.id} aria-pressed={selected === entry.id} onClick={() => setSelected(entry.id)}><span className="ds-type-specimen-meta"><code>{entry.name}</code><small>{size.responsive?.mobile ?? size.value} / {size.responsive?.tablet ?? size.value} / {size.value} px</small><Icon name="arrow-right" size="sm" /></span><Text role={entry.role} size={entry.id.split("-")[1] as TypeSize} weight={weight || undefined} leading={leading || undefined}>{sample || "A place for things worth keeping."}</Text></button>;
      })}</div><section className="ds-type-inspector" aria-label="Typography recipe"><header><h2>{recipe.name}</h2><span>Semantic recipe</span></header><label className="ds-field"><span>Token name</span><TokenName id={recipe.id} name={recipe.name} system={system} onChange={(name) => patchRecipe({ name })} /></label>{properties.map((property) => {
        const definition = system.definitions.find((entry) => entry.id === recipe[property])!;
        return <fieldset className="ds-recipe-property" key={property}><legend>{propertyLabels[property]}</legend><select aria-label={`${recipe.name} ${property} definition`} value={definition.id} onChange={(event) => patchRecipe({ [property]: event.target.value })}>{system.definitions.filter((entry) => entry.kind === property).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select><DefinitionValue definition={definition} onChange={(value) => patchDefinition(definition.id, { value })} />{property === "size" && <div className="ds-tier-overrides">{(["mobile", "tablet"] as const).map((tier) => <label key={tier}>{tier}<input type="number" min={1} max={240} step={0.25} aria-label={`${definition.name} ${tier} value`} value={definition.responsive?.[tier] ?? Number(definition.value)} onChange={(event) => { const value = event.currentTarget.valueAsNumber; if (Number.isFinite(value) && value > 0 && value <= 240) patchDefinition(definition.id, { responsive: { mobile: Number(definition.value), tablet: Number(definition.value), ...definition.responsive, [tier]: value } }); }} /></label>)}</div>}</fieldset>;
      })}<label className="ds-field"><span>Preferred color</span><select aria-label={`${recipe.name} preferred color`} value={recipe.color} onChange={(event) => patchRecipe({ color: event.target.value })}>{system.colors.filter((entry) => entry.name.startsWith("text-") || entry.id.startsWith("text-") || entry.id.endsWith("Foreground") || ["foreground", "mutedForeground", "textInverse"].includes(entry.id)).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label></section></div>
    </>}
  </div>;
}

function DefinitionValue({ definition, onChange }: { definition: Definition; onChange: (value: number | string) => void }) {
  const limits = definition.kind === "weight" ? [100, 900, 100] : definition.kind === "lineHeight" ? [0.8, 3, 0.05] : definition.kind === "letterSpacing" ? [0, 0.3, 0.01] : [1, 240, 0.25];
  return typeof definition.value === "string" ? <Input aria-label={`Value ${definition.name}`} value={definition.value} onChange={(event) => onChange(event.target.value)} /> : <input type="number" aria-label={`Value ${definition.name}`} min={limits[0]} max={limits[1]} step={limits[2]} value={definition.value} onChange={(event) => { const value = event.currentTarget.valueAsNumber; if (Number.isFinite(value) && value >= limits[0] && value <= limits[1]) onChange(value); }} />;
}
