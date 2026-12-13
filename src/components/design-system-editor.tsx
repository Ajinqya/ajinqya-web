"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon, iconNames, PlusIcon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { StatusMessage } from "@/components/ui/status-message";
import { TokenName } from "@/components/token-controls";
import { ColorWorkbench } from "@/components/color-workbench";
import { ContextStudy } from "@/components/context-study";
import { ColorStudy } from "@/components/color-study";
import { SurfaceWorkbench } from "@/components/surface-workbench";
import { TypographyWorkbench } from "@/components/typography-workbench";
import { PatternWorkbench } from "@/components/pattern-workbench";
import { TabsWorkbench } from "@/components/tabs-workbench";
import { colorContracts } from "@/lib/color-nomenclature";
import { typeSizes, type DesignSystem, type Definition, type DefinitionKind } from "@/lib/design-system";

export type FoundationSection = "color study" | "context" | "surfaces" | "colors" | "typography" | "spacing" | "icons" | "patterns" | "nomenclature" | "styles";
export type ComponentSection = "Buttons" | "Tabs" | "Inputs" | "Typography" | "Icons" | "Feedback";
const sections: FoundationSection[] = ["color study", "context", "surfaces", "colors", "nomenclature", "typography", "spacing", "icons", "patterns", "styles"];
export function FoundationNav({ section, onChange, component, onComponentChange }: { section?: FoundationSection; onChange: (section: FoundationSection) => void; component?: ComponentSection; onComponentChange: (component: ComponentSection) => void }) {
  const [open, setOpen] = React.useState(false);
  const id = React.useId();
  const groups: { name: string; items: ComponentSection[] }[] = [{ name: "Actions", items: ["Buttons"] }, { name: "Navigation", items: ["Tabs"] }, { name: "Form", items: ["Inputs"] }, { name: "Displaying data", items: ["Typography", "Icons"] }, { name: "Feedback", items: ["Feedback"] }];
  return <nav className="ds-sidebar" aria-label="Design system navigation"><button type="button" className="ds-mobile-navigation" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}><span>{component ?? (section === "surfaces" ? "Surfaces & usage" : section === "styles" ? "Radii & layout" : section)}</span><Icon name="arrow-right" size="sm" /></button><div className="ds-sidebar-content" id={id} data-open={open}><h2>Foundations</h2>{sections.map((name) => <button type="button" aria-current={section === name ? "page" : undefined} onClick={() => { onChange(name); setOpen(false); }} key={name}>{name === "styles" ? "Radii & layout" : name === "surfaces" ? "Surfaces & usage" : name}</button>)}<h2 className="ds-components-heading">Components</h2>{groups.map((group) => <div className="ds-component-group" key={group.name}><h3>{group.name}</h3>{group.items.map((name) => <button type="button" aria-current={component === name ? "page" : undefined} key={name} onClick={() => { onComponentChange(name); setOpen(false); }}>{name === "Feedback" ? "Alerts" : name}</button>)}</div>)}</div></nav>;
}

function Reference({ label, value, definitions, kind, onChange }: { label: string; value: string; definitions: Definition[]; kind: DefinitionKind | DefinitionKind[]; onChange: (value: string) => void }) {
  const kinds = Array.isArray(kind) ? kind : [kind];
  return <label className="ds-field"><span>{label}</span><select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>{definitions.filter((definition) => kinds.includes(definition.kind)).map((definition) => <option value={definition.id} key={definition.id}>{definition.name}</option>)}</select></label>;
}

function NumberValue({ label, value, kind, onChange }: { label: string; value: number; kind: DefinitionKind; onChange: (value: number) => void }) {
  const limits = kind === "weight" ? [100, 900, 1] : kind === "lineHeight" ? [0.8, 3, 0.05] : kind === "letterSpacing" ? [0, 0.3, 0.01] : [0, 2400, 0.25];
  return <input aria-label={label} type="number" value={value} min={limits[0]} max={limits[1]} step={limits[2]} onChange={(event) => { if (event.target.value === "") return; const number = Number(event.target.value); if (Number.isFinite(number) && number >= limits[0] && number <= limits[1]) onChange(number); }} />;
}

function ScaleGenerator({ system, onChange, spacing = false }: { system: DesignSystem; onChange: (system: DesignSystem) => void; spacing?: boolean }) {
  const initialBase = Number(system.definitions.find((definition) => definition.id === (spacing ? "space-4" : "size-md"))?.value ?? (spacing ? 4 : 16));
  const [base, setBase] = React.useState(initialBase);
  const [ratio, setRatio] = React.useState(1.25);
  return <div className="ds-tools ds-scale"><label>Base (px)<input type="number" aria-label={spacing ? "Spacing base" : "Type base"} value={base} min={spacing ? 1 : 10} max={spacing ? 12 : 32} step="0.5" onChange={(event) => { const value = Number(event.target.value); if (value >= (spacing ? 1 : 10) && value <= (spacing ? 12 : 32)) setBase(value); }} /></label>{!spacing && <label>Ratio<input type="number" aria-label="Type ratio" min="1.05" max="1.6" step="0.01" value={ratio} onChange={(event) => { const value = Number(event.target.value); if (value >= 1.05 && value <= 1.6) setRatio(value); }} /></label>}<Button variant="outline" size="sm" onClick={() => onChange({ ...system, definitions: system.definitions.map((definition) => {
    const index = typeSizes.findIndex((size) => definition.id === `size-${size}`);
    if (!spacing && index >= 0) return { ...definition, value: Number((base * ratio ** (index - 2)).toFixed(2)) };
    if (spacing && /^space-\d+$/.test(definition.id)) return { ...definition, value: Number(definition.id.slice(6)) / 4 * base };
    return definition;
  }) })}>Apply scale</Button></div>;
}

export function DesignSystemEditor({ system, section, onChange, dark }: { dark: boolean; system: DesignSystem; section: FoundationSection; onChange: (system: DesignSystem) => void }) {
  const [query, setQuery] = React.useState("");
  const [iconSize, setIconSize] = React.useState<"sm" | "md" | "lg">("lg");
  const [component, setComponent] = React.useState<"default" | "secondary">("default");
  const [notice, setNotice] = React.useState("");
  const [newKind, setNewKind] = React.useState<DefinitionKind>("size");
  const allowedKinds: DefinitionKind[] = section === "typography" ? ["family", "size", "weight", "lineHeight", "letterSpacing"] : section === "styles" ? ["radius", "layout"] : section === "spacing" ? ["spacing"] : ["color"];
  const selectedKind = allowedKinds.includes(newKind) ? newKind : allowedKinds[0];
  const patchDefinition = (id: string, patch: Partial<Definition>) => onChange({ ...system, definitions: system.definitions.map((definition) => definition.id === id ? { ...definition, ...patch } : definition) });
  const changeRaw = (definition: Definition, value: string | number) => patchDefinition(definition.id, { value });
  const definitions = system.definitions.filter((definition) => section === "typography" ? ["family", "size", "weight", "lineHeight", "letterSpacing"].includes(definition.kind) : section === "spacing" ? definition.kind === "spacing" : ["radius", "layout"].includes(definition.kind));
  if (section === "color study") return <ColorStudy dark={dark} study={system.study} change={(study) => onChange({ ...system, study })} />;
  if (section === "context") return <ContextStudy system={system} dark={dark} />;
  if (section === "surfaces") return <SurfaceWorkbench system={system} onChange={onChange} />;
  if (section === "patterns") return <PatternWorkbench system={system} onChange={onChange} />;
  if (section === "nomenclature") return <div className="ds-editor"><header className="ds-page-heading"><p>Design System / Foundations</p><h1>Color nomenclature</h1></header><div className="ds-color-contracts">{colorContracts.map(([name, usage]) => <div key={name}><code>{name}</code><p>{usage}</p></div>)}</div></div>;
  if (section === "typography") return <TypographyWorkbench system={system} onChange={onChange} />;
  if (section === "colors") return <div className="ds-editor"><header className="ds-page-heading"><p>Design System / Foundations</p><h1>Colors</h1></header><ColorWorkbench system={system} onChange={onChange} /></div>;
  return <div className="ds-editor">
    <header className="ds-page-heading"><p>Design System / Foundations</p><h1>{section === "styles" ? "Radii & layout" : section}</h1></header>
    {section === "icons" ? <>
      <div className="ds-tools"><Input aria-label="Search icons" placeholder="Search icons" value={query} onChange={(event) => setQuery(event.target.value)} /><label>Size<select aria-label="Icon size" value={iconSize} onChange={(event) => setIconSize(event.target.value as typeof iconSize)}>{["sm", "md", "lg"].map((size) => <option key={size}>{size}</option>)}</select></label></div>
      <div className="ds-icons">{iconNames.filter((name) => name.includes(query.toLowerCase().trim())).map((name) => <button type="button" title={`Copy ${name}`} key={name} onClick={async () => { try { await navigator.clipboard.writeText(name); setNotice(`Copied ${name}`); } catch { setNotice(`Icon: ${name}`); } }}><Icon name={name} size={iconSize} /><span>{name}</span></button>)}</div>
      {!iconNames.some((name) => name.includes(query.toLowerCase().trim())) && <p>No matching icons.</p>}<p role="status">{notice}</p>
    </> : <>
      {section === "spacing" && <ScaleGenerator key={section} system={system} onChange={onChange} spacing />}
      <section className="ds-section"><div className="ds-section-heading"><h2>Definition tokens</h2><div className="ds-tools">{allowedKinds.length > 1 && <select aria-label="New definition property" value={selectedKind} onChange={(event) => setNewKind(event.target.value as DefinitionKind)}>{allowedKinds.map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select>}<Button variant="ghost" size="icon" aria-label={`Add ${section} definition`} title="Add definition" onClick={() => {
        const id = `custom-${section}-${crypto.randomUUID().slice(0, 8)}`;
        onChange({ ...system, definitions: [...system.definitions, { id, name: id, kind: selectedKind, value: selectedKind === "color" ? "#18161e" : selectedKind === "family" ? "Arial, sans-serif" : selectedKind === "lineHeight" ? 1.5 : selectedKind === "weight" ? 300 : selectedKind === "letterSpacing" ? 0 : 16 }] });
      }}><PlusIcon /></Button></div></div>
      <div className="ds-table-scroll"><table><thead><tr><th>Definition name</th><th>Property</th><th>Raw value</th></tr></thead><tbody>{definitions.map((definition) => <tr key={definition.id}><td><TokenName id={definition.id} name={definition.name} system={system} onChange={(name) => patchDefinition(definition.id, { name })} /></td><td>{definition.kind === "family" ? "Font family" : definition.kind === "size" ? "Font size (px)" : definition.kind === "letterSpacing" ? "Letter spacing (em)" : definition.kind === "lineHeight" ? "Line height" : definition.kind}</td><td>{typeof definition.value === "number" ? <NumberValue label={`Value ${definition.name}`} value={definition.value} kind={definition.kind} onChange={(value) => changeRaw(definition, value)} /> : <Input aria-label={`Value ${definition.name}`} value={definition.value} onChange={(event) => changeRaw(definition, event.target.value)} />}</td></tr>)}</tbody></table></div></section>
      {(section === "spacing" || section === "styles") && <section className="ds-section"><h2>Semantic tokens</h2>{system.spacing.filter((role) => { const kind = system.definitions.find((entry) => entry.id === role.definition)!.kind; return section === "spacing" ? kind === "spacing" : kind !== "spacing"; }).map((role) => <div className="ds-space-row" key={role.id}><TokenName name={role.name} id={role.id} system={system} onChange={(name) => onChange({ ...system, spacing: system.spacing.map((entry) => entry.id === role.id ? { ...entry, name } : entry) })} /><Reference label={`${role.name} definition`} kind={section === "spacing" ? "spacing" : ["layout", "radius"]} definitions={system.definitions} value={role.definition} onChange={(definition) => onChange({ ...system, spacing: system.spacing.map((entry) => entry.id === role.id ? { ...entry, definition } : entry) })} /><div className="ds-space-sample" style={{ width: `min(100%, var(--${role.name}))` }} /></div>)}</section>}
      <section className="ds-section ds-mini-preview"><h2>Live specimen</h2><Text as="h2" role="title" size="xl">A place for things worth keeping.</Text><Text as="p" role="text" size="md">Work, ideas, experiments and notes from an ongoing practice.</Text><div className="ds-tools"><Button onClick={() => setComponent(component === "default" ? "secondary" : "default")} variant={component}>Explore the archive</Button><Input aria-label="Specimen input" placeholder="Search the archive" /></div></section>
    </>}
  </div>;
}

export function ComponentWorkbench({ tab, system, onChange }: { tab: ComponentSection; system: DesignSystem; onChange: (next: DesignSystem) => void }) {
  const [disabled, setDisabled] = React.useState(false);
  const [count, setCount] = React.useState(0);
  if (tab === "Tabs") return <TabsWorkbench system={system} onChange={onChange} />;
  return <div className="ds-editor"><header className="ds-page-heading"><p>Design System / Components</p><h1>{tab === "Feedback" ? "Alerts" : tab}</h1></header><section className="ds-section">
    {tab === "Buttons" ? <><label><input type="checkbox" checked={disabled} onChange={(event) => setDisabled(event.target.checked)} /> Disabled</label><div className="ds-component-grid">{(["default", "secondary", "outline", "ghost", "destructive", "link"] as const).map((variant) => <div key={variant}><Text size="sm">{({ default: "Solid / brand", secondary: "Solid / neutral", outline: "Outlined / neutral", ghost: "Transparent / neutral", destructive: "Solid / negative", link: "Text link / brand" })[variant]}</Text><Button variant={variant} disabled={disabled} onClick={() => setCount((value) => value + 1)}>Explore <Icon name="arrow-right" size="sm" /></Button></div>)}</div><p role="status">{count ? `${count} interaction${count === 1 ? "" : "s"}` : ""}</p></> : tab === "Inputs" ? <div className="ds-component-grid"><label>Normal<Input placeholder="Search the archive" /></label><label>Disabled<Input disabled placeholder="Unavailable" /></label><label>Invalid<Input aria-invalid="true" placeholder="Required" /></label></div> : tab === "Typography" ? <><Text as="h2" role="title" size="xl">An ongoing practice.</Text><Text as="p" role="text">A living archive of work, thoughts and experiments.</Text></> : tab === "Feedback" ? <div className="ds-alert-specimens"><StatusMessage sentiment="positive">Your changes have been saved.</StatusMessage><StatusMessage sentiment="negative">We could not save your changes.</StatusMessage><StatusMessage sentiment="warning">You have unsaved changes.</StatusMessage><StatusMessage sentiment="brand">A new entry is ready to explore.</StatusMessage><StatusMessage sentiment="neutral">Last saved a moment ago.</StatusMessage></div> : <div className="ds-icons">{iconNames.map((name) => <div key={name}><Icon name={name} /><span>{name}</span></div>)}</div>}
  </section></div>;
}
