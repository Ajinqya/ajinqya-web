import { useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import { cornerValues, sizeGroup, type Direction } from "@/lib/design-studio";
import { tabRecipe, type Changes } from "@/lib/workbench-foundations";
import { Button, ButtonRules } from "./button";
import { ComposerRules } from "./composer-design";
import { Input } from "./input";
import { ComposerSample } from "./studio-specimen";
import { Tabs, TabRules } from "./tabs";
import s from "./workspace.module.css";
import x from "./studio.module.css";

function ControlSample({ changes, radius }: { changes: Changes; radius?: number }) {
  const [value, write] = useState("New idea");
  const [variant, select] = useState<"Outline" | "Solid">("Outline");
  const scope = radius === undefined ? "corner-draft" : `corner-${radius}` as const;
  const c = radius === undefined ? changes : sizeGroup(changes, "md", { radius });
  const tab = tabRecipe(c);
  const name = radius === undefined ? "Draft" : radius + "px";
  return (
    <div className={x.cornerSample} data-study={scope}>
      <ButtonRules scope={scope} changes={c} />
      <TabRules scope={scope} changes={c} />
      <div className={x.between}>
        <strong>{name}</strong>
        <small>Track {tab.trackRadius}px</small>
      </div>
      <Tabs label={name + " button style"} options={["Outline", "Solid"] as const} value={variant} change={select} />
      <Input changes={{ ...c, input: { ...c.input, size: "md" } }} aria-label={name + " example"}
        value={value} placeholder="Type here" onChange={event => write(event.target.value)} />
      <Button variant={variant === "Solid" ? "solid" : "outline"} size="md"
        onClick={() => write(value ? "" : "New idea")}>{value ? "Clear" : "Restore"}</Button>
    </div>
  );
}

export function CornerSpecimen({ draft, vars }: { draft: Direction; vars: Record<string, string> }) {
  const c = cornerValues(draft.corners);
  const rule = (key: "panel" | "surface", parent: number, inset: number) =>
    draft.corners?.[key] !== undefined ? "Manual" : `${parent} − ${inset} − ${c.border}${parent < inset + c.border ? " (min 0)" : ""}`;
  const edge = { border: c.border + "px solid var(--border-neutral-normal)" };
  return <div className={x.corners} style={vars as CSSProperties}>
    <section className={x.cornerStudy}>
      <div className={x.cornerFrame} style={{ ...edge, borderRadius: c.frame, padding: c.frameInset }}>
        <div className={x.cornerPanel} style={{ ...edge, borderRadius: c.panel, padding: c.panelInset }}>
          <div className={x.cornerSurface} style={{ ...edge, borderRadius: c.surface }}>
            <Icon name="paperclip" size={20} />
            Voice notes.m4a
          </div>
        </div>
      </div>
      <div>
        <h2>Nested surfaces</h2>
        <dl className={x.cornerList}>
          <div><dt>Frame</dt><dd>{c.frame}px</dd></div>
          <div><dt>Panel</dt><dd><small>{rule("panel", c.frame, c.frameInset)}</small> {c.panel}px</dd></div>
          <div><dt>Surface</dt><dd><small>{rule("surface", c.panel, c.panelInset)}</small> {c.surface}px</dd></div>
        </dl>
        <small>Each linked radius subtracts the parent’s padding and border. Adjust either level in Tune.</small>
      </div>
    </section>
    <section className={x.block}>
      <h2>Medium controls</h2>
      <div className={x.cornerControls}>
        <ControlSample changes={draft.changes} />
        {[0, 4, 8].map(radius => <ControlSample key={radius} changes={draft.changes} radius={radius} />)}
      </div>
    </section>
    <section className={x.block}>
      <div className={x.between}><h2>Composer</h2><small>Independent corners</small></div>
      <div className={s.spaceFrame} data-study="candidate" inert>
        <ButtonRules scope="candidate" changes={draft.changes} />
        <TabRules scope="candidate" changes={draft.changes} />
        <ComposerRules scope="candidate" changes={draft.changes} />
        <ComposerSample />
      </div>
    </section>
  </div>;
}
