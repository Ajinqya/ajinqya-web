"use client";
import * as React from "react";
import Color from "colorjs.io";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/ui/icon";
import { TokenName, ColorValueEditor } from "@/components/token-controls";
import { physicalFamilies, sentiments, defaultSentiments, compositeColor, contrastRatio, type PhysicalFamily, type Sentiment } from "@/lib/color-foundations";
import { isActiveGrey } from "@/lib/grey-naming";
import { colorSource, availableColors, assignSentiment, colorDefinition, colorPurpose, recommendedColorPair, type DesignSystem, type ColorRole, type Definition } from "@/lib/design-system";

const roleUsage: Record<string, { title: string; usage: string[] }> = {
  primaryHover: { title: "Brand action hover", usage: ["Brand filled button hover", "Navbar Save hover"] },
  primaryPressed: { title: "Brand action pressed", usage: ["Brand filled button pressed", "Navbar Save pressed"] },
  destructiveHover: { title: "Destructive action hover", usage: ["Destructive Button hover"] },
  destructivePressed: { title: "Destructive action pressed", usage: ["Destructive Button pressed"] },
  "bg-shell": { title: "Custom navigation", usage: ["Design Lab outer canvas", "Surface specimen navigation", "Workspace chrome"] },
  "bg-sunken": { title: "Grouped content", usage: ["Surface specimen code well"] },
  "bg-neutral-selected": { title: "Persistent choice", usage: ["Current tab", "Active sidebar item", "Selected navigation"] },
  "bg-control-hover": { title: "Neutral control hover", usage: ["Neutral, outline and ghost buttons", "Unselected tabs and navigation"] },
  "bg-control-pressed": { title: "Neutral control pressed", usage: ["Neutral buttons", "Unselected tabs", "Navigation while held"] },
  background: { title: "Normal", usage: ["Pages", "Cards", "Menus"] },
  foreground: { title: "Normal text", usage: ["Default title and text recipes", "Body content", "Input text", "Navbar brand and tools"] },
  surfaceInverse: { title: "Strong", usage: ["Contrasting callouts", "High-emphasis regions"] },
  textInverse: { title: "On strong", usage: ["Text on high-emphasis neutral fills"] },
  primary: { title: "Brand action", usage: ["Brand filled button", "Navbar Save action", "Selected controls"] },
  primaryForeground: { title: "On brand action", usage: ["Brand filled button label", "Save label and icon"] },
  secondary: { title: "Neutral control", usage: ["Neutral filled button", "Neutral control state specimens", "Workspace and Open notes buttons"] },
  secondaryForeground: { title: "On neutral action", usage: ["Neutral filled button label"] },
  card: { title: "Content surface", usage: ["Normal navbar background", "Design Lab content frame", "Surface specimen content"] }, cardForeground: { title: "Content surface text", usage: ["Text inside content panels"] },
  popover: { title: "Overlay", usage: ["Floating controls", "Menus and tool panels"] }, popoverForeground: { title: "Overlay text", usage: ["Text inside floating surfaces"] },
  muted: { title: "Subtle", usage: ["Navigation", "Grouped data", "Tab tracks"] }, mutedForeground: { title: "Supporting text", usage: ["Descriptions", "Metadata", "Input placeholders"] },
  border: { title: "Component boundary", usage: ["Component outlines", "Framed tools"] }, rule: { title: "Structural divider", usage: ["Section rules", "Editorial dividers"] }, input: { title: "Input boundary", usage: ["Input border", "Outline Button border"] },
  ring: { title: "Keyboard focus", usage: ["Button focus outline", "Input focus outline"] }, accent: { title: "Interactive accent", usage: ["Brand highlights"] }, accentForeground: { title: "On interactive accent", usage: ["Text on brand highlights"] },
  destructive: { title: "Destructive action", usage: ["Destructive Button"] }, destructiveForeground: { title: "On destructive action", usage: ["Destructive Button label"] },
};
function hex(value: string | number) { return new Color(String(value)).to("srgb").toString({ format: "hex" }); }
function FlowArrow() { return <span className="ds-flow-arrow" aria-hidden="true"><span /><Icon name="arrow-right" size="sm" /></span>; }

function UsageSample({ system, role, dark }: { system: DesignSystem; role: ColorRole; dark: boolean }) {
  const value = (id: string) => {
    const entry = colorSource(system, id)!;
    return String(system.definitions.find((definition) => definition.id === (dark && entry.mode !== "static" ? entry.dark : entry.light))!.value);
  };
  const selected = value(role.id);
  const surface = compositeColor(value("card"), value("background"));
  const foreground = value("foreground");
  const isText = role.name.startsWith("text-") || role.id.startsWith("text-") || role.id.endsWith("Foreground") || ["foreground", "mutedForeground", "textInverse"].includes(role.id);
  const isBorder = role.name.startsWith("border-") || role.id.startsWith("border-") || ["border", "input", "rule", "ring"].includes(role.id);
  const isIcon = role.name.startsWith("icon-") || role.id.startsWith("icon-");
  const fillLabels: Record<string, string> = { primary: "primaryForeground", destructive: "destructiveForeground", secondary: "secondaryForeground", accent: "accentForeground", surfaceInverse: "textInverse", card: "cardForeground", popover: "popoverForeground", muted: "mutedForeground", background: "foreground" };
  const labelFills = Object.fromEntries(Object.entries(fillLabels).map(([fill, label]) => [label, fill]));
  const sentimentSurface = system.colors.find((entry) => entry.id === `bg-${colorPurpose(role)}-weakest`);
  const sentimentText = system.colors.find((entry) => entry.id === `text-${colorPurpose(role)}-strong` || entry.id === "foreground" && colorPurpose(role) === "neutral");
  const text = isText ? selected : fillLabels[role.id] ? value(fillLabels[role.id]) : role.id.startsWith("bg-") && sentimentText ? value(sentimentText.id) : foreground;
  const bg = isText ? labelFills[role.id] ? value(labelFills[role.id]) : sentimentSurface && role.id.startsWith("text-") ? value(sentimentSurface.id) : surface : isBorder || isIcon ? surface : selected;
  const ratio = contrastRatio(isBorder || isIcon ? foreground : text, bg, surface);
  return <div className="ds-usage-sample" style={{ background: surface, color: foreground }}><div style={{ background: bg, color: isBorder || isIcon ? foreground : text, border: `1px solid ${isBorder ? selected : value("border")}` }}>
    {isIcon ? <Icon name="check" style={{ color: selected }} /> : isText ? <span>Work, ideas & experiments</span> : isBorder ? <span>Search the archive</span> : <span>Explore the archive</span>}
  </div><small>{isBorder || isIcon ? "Boundary / icon preview" : `${ratio.toFixed(2)}:1 text contrast${ratio < 4.5 ? " · Review contrast" : ""}`}</small></div>;
}

function MappingEditor({ system, role, onChange }: { system: DesignSystem; role: ColorRole; onChange: (system: DesignSystem) => void }) {
  const [draft, setDraft] = React.useState(role);
  const dirty = draft.light !== role.light || draft.dark !== role.dark || draft.name !== role.name || draft.mode !== role.mode;
  const colorDefinitions = availableColors(system);
  const usage = roleUsage[role.id] ?? { title: role.name, usage: role.id.startsWith("bg-") || role.id.startsWith("text-") || role.id.startsWith("border-") || role.id.startsWith("icon-") ? ["Sentiment specimen", "Available to component recipes"] : ["Custom token; no registered component consumer"] };
  const recipes = system.typography.filter((recipe) => recipe.color === role.id).map((recipe) => recipe.name);
  const preview = { ...system, colors: system.colors.map((entry) => entry.id === role.id ? draft : entry) };
  return <section className="ds-mapping-editor" aria-label="Selected semantic mapping"><header><div><h2>{usage.title}</h2><code>{role.name}</code></div><span className="ds-purpose-label">{colorPurpose(role)}</span></header>
    <div className="ds-usage-list">{[...usage.usage, ...recipes.map((name) => `${name} recipe`)].map((name) => <span key={name}>{name}</span>)}</div><label className="ds-field ds-mode-behavior"><span>Mode behavior</span><select aria-label="Color mode behavior" value={draft.mode ?? "adaptive"} onChange={(event) => setDraft({ ...draft, mode: event.target.value as "adaptive" | "static", ...(event.target.value === "static" ? { dark: draft.light } : {}) })}><option value="adaptive">Adaptive · separate light and dark</option><option value="static">Static · same color in both modes</option></select></label>
    <div className="ds-flow-heading"><span>Raw value</span><span /><span>Definition token</span><span /><span>Semantic token</span></div>
    {(["light", "dark"] as const).map((mode) => {
      const definition = system.definitions.find((entry) => entry.id === (draft.mode === "static" ? draft.light : draft[mode]))!;
      return <div className="ds-theme-flow" key={mode}><h3>{mode === "light" ? "Light mode" : "Dark mode"}</h3><div className="ds-flow-row"><div className="ds-flow-node"><span className="ds-swatch" style={{ background: String(definition.value) }} /><code>{hex(definition.value)}</code></div><FlowArrow /><label className="ds-flow-node"><select aria-label={`${role.name} ${mode} definition`} value={draft.mode === "static" ? draft.light : draft[mode]} onChange={(event) => setDraft({ ...draft, ...(draft.mode === "static" ? { light: event.target.value, dark: event.target.value } : { [mode]: event.target.value }) })}>{colorDefinitions.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label><FlowArrow /><div className="ds-flow-node ds-semantic-node"><span className="ds-swatch" style={{ background: String(definition.value) }} /><code>{draft.name}</code></div></div><UsageSample system={preview} role={draft} dark={mode === "dark"} /></div>;
    })}
    <div className="ds-mapping-actions"><label>Semantic name<TokenName name={draft.name} id={draft.id} system={system} onChange={(name) => setDraft({ ...draft, name })} /></label><div className="ds-tools"><Button variant="outline" size="sm" onClick={() => setDraft({ ...draft, ...recommendedColorPair(system, draft) })}>Recommended pair</Button><Button variant="ghost" size="sm" disabled={!dirty} onClick={() => setDraft(role)}>Cancel</Button><Button size="sm" disabled={!dirty} onClick={() => onChange({ ...system, colors: system.colors.map((entry) => entry.id === role.id ? draft : entry) })}>Apply mapping</Button></div></div><p className="ds-change-status" role="status">{dirty ? "Unapplied mapping changes" : "Mapping applied"}</p>
  </section>;
}

function PhysicalRamps({ system, onChange }: { system: DesignSystem; onChange: (system: DesignSystem) => void }) {
  const [selected, setSelected] = React.useState(() => system.appearanceVersion === 1 ? colorDefinition(system, "grey", 1000).id : colorDefinition(system, "purple", 600).id);
  const [alpha, setAlpha] = React.useState(false);
  const definition = system.definitions.find((entry) => entry.id === selected)!;
  const patch = (changes: Partial<Definition>) => onChange({ ...system, definitions: system.definitions.map((entry) => entry.id === selected ? { ...entry, ...changes } : entry) });
  return <><div className="ds-physical-ramps">{physicalFamilies.map((family) => {
    const neutral = family === "grey" && system.appearanceVersion === 1;
    const entries = system.definitions.filter((entry) => neutral ? alpha ? entry.neutralScale?.alpha : isActiveGrey(entry) : entry.family === family).sort((left, right) => neutral ? alpha ? left.name.localeCompare(right.name) : new Color(String(right.value)).to("oklch").coords[0]! - new Color(String(left.value)).to("oklch").coords[0]! : (left.step ?? 0) - (right.step ?? 0));
    return <section className="ds-physical-ramp" key={family}><header><h2>{neutral && alpha ? "Neutral alpha" : family}</h2><span>{neutral ? "neutral" : Object.entries(system.sentiments ?? defaultSentiments).filter(([, value]) => value === family).map(([purpose]) => purpose).join(" · ") || "Unassigned"}</span>{neutral && <label><input type="checkbox" aria-label="Alpha neutral ramp" checked={alpha} onChange={(event) => setAlpha(event.target.checked)} /> Alpha</label>}</header><div className="ds-physical-stops">{entries.map((entry) => <button type="button" aria-label={`Edit ${entry.name}`} aria-pressed={selected === entry.id} key={entry.id} onClick={() => setSelected(entry.id)}><span style={{ background: String(entry.value) }} /><strong>{entry.name}</strong><small>{hex(entry.value)}</small></button>)}</div></section>;
  })}</div><section className="ds-raw-inspector" aria-label="Selected raw color"><h2>{definition.name}</h2><label className="ds-field">Definition<select aria-label="Selected color definition" value={selected} onChange={(event) => setSelected(event.target.value)}>{availableColors(system).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label><Button variant="outline" size="sm" onClick={() => { const id = `custom-color-${crypto.randomUUID().slice(0, 8)}`; onChange({ ...system, definitions: [...system.definitions, { id, name: id, kind: "color", value: "#18161e" }] }); setSelected(id); }}>Add definition</Button><TokenName name={definition.name} id={definition.id} system={system} onChange={(name) => patch({ name })} /><ColorValueEditor label={definition.name} value={String(definition.value)} onChange={(value) => patch({ value })} /><p>{system.colors.filter((role) => role.light === definition.id || role.dark === definition.id).length} semantic bindings</p></section></>;
}

export function ColorWorkbench({ system, onChange }: { system: DesignSystem; onChange: (system: DesignSystem) => void }) {
  const [tab, setTab] = React.useState("Ramps");
  const [purpose, setPurpose] = React.useState<Sentiment>("brand");
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState("primary");
  const [familyDraft, setFamilyDraft] = React.useState<PhysicalFamily | null>(null);
  const [notice, setNotice] = React.useState("");
  const roles = system.colors.filter((role) => colorPurpose(role) === purpose && `${role.name} ${roleUsage[role.id]?.title ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  if (purpose === "neutral") {
    const order = ["muted", "background", "surfaceInverse"];
    const rank = (role: ColorRole) => order.includes(role.id) ? order.indexOf(role.id) : order.length;
    roles.sort((a, b) => rank(a) - rank(b));
  }
  const role = roles.find((entry) => entry.id === selected) ?? roles[0];
  const family = system.sentiments?.[purpose] ?? defaultSentiments[purpose];
  return <div className="ds-color-workbench"><div className="ds-tools" role="tablist" aria-label="Color workspace">{["Ramps", "Mappings"].map((name) => <button type="button" role="tab" aria-selected={tab === name} key={name} onClick={() => setTab(name)}>{name}</button>)}</div>
    {tab === "Ramps" ? <PhysicalRamps system={system} onChange={onChange} /> : <>
      <div className="ds-purpose-tabs" role="tablist" aria-label="Color purpose">{sentiments.map((name) => <button type="button" role="tab" aria-selected={purpose === name} key={name} onClick={() => { setPurpose(name); setFamilyDraft(null); }}>{name}</button>)}</div>
      <div className="ds-family-binding"><label>{purpose} family<select aria-label={`${purpose} family`} value={familyDraft ?? family} onChange={(event) => setFamilyDraft(event.target.value as PhysicalFamily)}>{physicalFamilies.map((name) => <option key={name}>{name}</option>)}</select></label><FlowArrow /><strong>{purpose}</strong><Button size="sm" variant="outline" disabled={!familyDraft || familyDraft === family} onClick={() => { onChange(assignSentiment(system, purpose, familyDraft!)); setFamilyDraft(null); setNotice(`${purpose} family applied`); }}>Apply family</Button></div>
      <div className="ds-mapping-workspace"><div className="ds-role-list"><Button variant="outline" size="sm" onClick={() => { const id = `color-${crypto.randomUUID().slice(0, 8)}`; onChange({ ...system, colors: [...system.colors, { id, name: id, purpose, light: colorDefinition(system, family, 600).id, dark: colorDefinition(system, family, 400).id }] }); setQuery(""); setSelected(id); }}>Add semantic token</Button><Input aria-label="Search semantic usage" placeholder="Search usage or token" value={query} onChange={(event) => setQuery(event.target.value)} />{roles.map((entry) => <button type="button" key={entry.id} aria-pressed={role?.id === entry.id} onClick={() => setSelected(entry.id)}><span>{roleUsage[entry.id]?.title ?? entry.name}</span><code>{entry.name}</code></button>)}{!roles.length && <p>No matching roles.</p>}</div>{role && <MappingEditor key={`${role.id}-${role.name}-${role.light}-${role.dark}`} system={system} role={role} onChange={(next) => { onChange(next); setNotice(`${role.name} mapping applied`); }} />}</div><p role="status">{notice}</p>
    </>}
  </div>;
}
