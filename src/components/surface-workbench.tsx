"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { TokenName } from "@/components/token-controls";
import { colorSource, surfaceContracts, availableColors, type DesignSystem } from "@/lib/design-system";

export function SurfaceWorkbench({ system, onChange }: { system: DesignSystem; onChange: (next: DesignSystem) => void }) {
  const [menu, setMenu] = React.useState(false);
  const [active, setActive] = React.useState("Archive");
  const menuId = React.useId();
  const menuRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const tokenName = (id: string) => colorSource(system, id)?.name ?? id;
  React.useEffect(() => {
    if (!menu) return;
    const outside = (event: PointerEvent) => { if (!menuRef.current?.contains(event.target as Node)) setMenu(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setMenu(false); triggerRef.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [menu]);
  return <div className="ds-editor ds-surface-page">
    <header className="ds-page-heading"><p>Design System / Foundations</p><h1>Surfaces & usage</h1></header>
    <section className="ds-plane-samples" aria-label="Surface comparison">
      {([
        ["muted", "Subtle", "--muted", "--foreground"],
        ["background", "Normal", "--background", "--foreground"],
        ["surfaceInverse", "Strong", "--surface-inverse", "--text-inverse"],
      ] as const).map(([id, label, fill, ink]) => (
        <div key={id} style={{ background: `var(${fill})`, color: `var(${ink})` }}>
          <span>{label}</span><strong>Aa</strong><code style={{ color: "inherit" }}>{tokenName(id)}</code>
        </div>
      ))}
    </section>
    <section className="ds-control-demo" aria-label="Neutral control states">
      <header><h2>Neutral controls</h2></header>
      <div className="ds-control-states">
        {[
          ["Rest", "secondary"], ["Hover", "bg-control-hover"], ["Pressed", "bg-control-pressed"],
          ["Selected", "bg-neutral-selected"], ["Focus", "ring"], ["Disabled", "secondary"],
        ].map(([label, id]) => (
          <div key={label}>
            <span>{label}</span>
            <span className="ds-state-example" data-control-state={label}>
              Archive{label === "Selected" && <Icon name="check" size="sm" />}
            </span>
            <code>{tokenName(id)}{label === "Disabled" && " / 50%"}</code>
          </div>
        ))}
      </div>
    </section>
    <div className="ds-context-sample" aria-label="Surface context specimen">
      <aside><span className="ds-specimen-wordmark"><Icon name="swatches" />Workbench</span><span className="ds-sample-caption">Library</span>{["Archive", "Notes", "References"].map((name) => <button key={name} type="button" aria-pressed={active === name} onClick={() => setActive(name)}>{name}<Icon name={active === name ? "check" : "arrow-right"} size="sm" /></button>)}<code>{tokenName("bg-shell")}</code></aside>
      <div className="ds-context-content"><header><span>{active}</span><div className="ds-context-menu" ref={menuRef} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setMenu(false); }}><Button ref={triggerRef} variant="secondary" aria-expanded={menu} aria-controls={menuId} onClick={() => setMenu(!menu)}>Workspace <Icon name="settings" size="sm" /></Button>{menu && <div id={menuId} className="ds-workspace-menu" role="region" aria-label="Workspace details"><span>Personal workspace</span><button type="button" autoFocus onClick={() => { setMenu(false); triggerRef.current?.focus(); }}>Done <Icon name="check" size="sm" /></button><code>{tokenName("popover")}</code></div>}</div></header>
        <div className="ds-context-article"><span className="ds-sample-caption">From the notebook</span><Text as="h2" role="title" size="2xl">Designing for continuity.</Text><Text as="p" tone="secondary">A collection of ideas, experiments and things worth keeping. An ongoing practice, with room to grow.</Text><div className="ds-note"><span className="ds-sample-caption">Entry / 001</span><code>Good systems leave room for change.</code><small>{tokenName("bg-sunken")}</small></div><div className="ds-context-footer"><code>{tokenName("card")}</code><Button variant="secondary" onClick={() => setActive(active === "Archive" ? "Notes" : "Archive")}>Open {active === "Archive" ? "notes" : "archive"}<Icon name="arrow-right" size="sm" /></Button></div></div>
      </div>
    </div>
    <section className="ds-section ds-surface-contracts"><div className="ds-section-heading"><h2>Surface contracts</h2><span className="ds-sample-caption">Role / context / mode</span></div>{surfaceContracts.map((contract) => {
      const role = system.colors.find((entry) => entry.id === contract.id || entry.name === contract.id);
      if (!role) return null;
      return <div className="ds-contract-row" key={contract.id}><div><h3>{contract.title}</h3><p>{contract.usage}</p></div><div className="ds-contract-bindings"><label className="ds-field"><span>Semantic token</span><TokenName name={role.name} id={role.id} system={system} onChange={(name) => onChange({ ...system, colors: system.colors.map((entry) => entry.id === role.id ? { ...entry, name } : entry) })} /></label>{(["light", "dark"] as const).map((mode) => <label className="ds-field" key={mode}><span>{mode} definition</span><select aria-label={`${contract.title} ${mode} definition`} value={role[mode]} onChange={(event) => onChange({ ...system, colors: system.colors.map((entry) => entry.id === role.id ? { ...entry, [mode]: event.target.value } : entry) })}>{availableColors(system).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>)}</div></div>;
    })}</section>
  </div>;
}
