import { Accordion } from "./accordion";
import { useState } from "react";
import { Slider } from "./controls";
import { Button } from "./button";
import { ColorPicker } from "./color-picker";
import { SingleSelect } from "./select";
import {
  type Direction, type Space, type Style, type Corners, rescale, scaleSettings, options,
  spaceDefaults, spaceLimits, validFace, cornerDefaults, cornerValues, sizeGroup,
} from "@/lib/design-studio";
import {
  families, minTextSize, steps, typography, leading, weights, type Step,
} from "@/lib/workbench-foundations";
import x from "./studio.module.css";

import { Input } from "./input";

export const tools = ["Typography", "Colors", "Space", "Corners"] as const;
export type Tool = (typeof tools)[number];

export function Tune({ label, value, min, max, step = 1, change, hue }: {
  label: string; value: number; min: number; max: number;
  step?: number; change: (value: number) => void; hue?: boolean;
}) {
  return (
    <div className={x.tune}>
      {label}
      <Slider aria-label={label} min={min} max={max} step={step}
        value={value} hue={hue} onChange={e => change(e.target.valueAsNumber)} />
    </div>
  );
}

type Props = {
  palette: Record<string, string>;
  draft: Direction;
  change: (direction: Direction) => void; narrow: boolean;
  tab: Exclude<Tool, "Colors">; step: Step; choose: (id: Step) => void;
};

function TypeControls({ draft, change, step, choose, palette }: Props) {
  const c = draft.changes;
  const [local, setLocal] = useState(draft.localFace ?? "");
  const type = typography(c.typography);
  const scale = scaleSettings(draft);
  const style = draft.styles?.[step] ?? {};
  const face = c.family ?? "Overused Grotesk";
  const faces = Object.keys(families) as (keyof typeof families)[];
  function setStyle(edit: Style) {
    change({ ...draft, styles: { ...draft.styles, [step]: { ...style, ...edit } } });
  }
  function setSize(n: number) {
    const sizes = { ...c.typography?.sizes, [step]: n };
    change({ ...draft, scale: { ...scale, fixed: [...new Set([...scale.fixed, step])] },
      changes: { ...c, typography: { ...c.typography, sizes } } });
  }
  const labels = { casing: "Case", align: "Alignment", color: "Text colour", wrap: "Wrapping",
    numbers: "Numerals", kerning: "Kerning", ligatures: "Ligatures", optical: "Optical sizing",
    slant: "Style", decoration: "Decoration" };
  const update = (part: typeof c.typography) => change({ ...draft,
    changes: { ...c, typography: { ...c.typography, ...part } } });
  return <>
    <Accordion defaultOpen label="Type scale">
      <div className={x.controls}>
        <div className={x.between}>{draft.localFace ? "Fallback" : "Typeface"}
          <SingleSelect label="Typeface" options={faces} value={face}
            change={family => change({ ...draft, changes: { ...c, family } })} />
        </div>
        <Accordion defaultOpen={false} label="Use an installed font">
          <div className={x.row}>
            <Input changes={c} aria-label="Installed font" value={local} maxLength={80}
              placeholder="Family name" onChange={e => setLocal(e.target.value)} />
            <Button size="sm" variant="outline" disabled={!!local.trim() && !validFace(local.trim())}
              onClick={() => change({ ...draft, localFace: local.trim() || undefined })}>Set family</Button>
          </div>
          <small>Clear the name to use the bundled font. If the browser can’t find the family, it uses {face}. No font files are copied.</small>
        </Accordion>
        <Tune label="Base" min={14} max={17} value={scale.base} change={base => change(rescale(draft, { ...scale, base }))} />
        <Tune label="Ratio" min={1.12} max={1.27} step={0.01} value={scale.ratio} change={ratio => change(rescale(draft, { ...scale, ratio }))} />
        <Tune label="Phone %" min={60} max={100} value={draft.narrow} change={narrow => change({ ...draft, narrow })} />
        <small>{scale.fixed.length === steps.length ? "All sizes are fixed. Relink a size to adjust it with the scale." :
          "Linked sizes: " + steps.filter(id => !scale.fixed.includes(id)).join(", ") + ". Fixed sizes stay put."}</small>
        <Button size="sm" variant="outline" disabled={!!draft.scale && !scale.fixed.length}
          onClick={() => change(rescale(draft, { ...scale, fixed: [] }))}>Link all sizes</Button>
      </div>
    </Accordion>
    <hr />
    <Accordion defaultOpen label="Text style">
      <div className={x.controls}>
        <div className={x.between}>
          <SingleSelect label="Type step" options={steps} value={step} change={choose} format={key => "text-" + key} />
          <Button size="sm" disabled={!scale.fixed.includes(step)}
            onClick={() => change(rescale(draft, { ...scale, fixed: scale.fixed.filter(id => id !== step) }))}>
            {scale.fixed.includes(step) ? "Relink size" : "Linked"}
          </Button>
        </div>
        <Tune label="Size" min={minTextSize} step={0.5} max={steps.indexOf(step) < 4 ? 20 : 48}
          value={type.size(step)} change={setSize} />
        <div className={x.between}>Family
          <SingleSelect label="Step family" options={["Inherit", ...faces] as const} value={style.family ?? "Inherit"}
            change={family => setStyle({ family: family === "Inherit" ? undefined : family })} />
        </div>
        <Tune label="Weight" min={300} max={900} value={style.weight ?? type.weights.regular} change={weight => setStyle({ weight })} />
        <Tune label="Line height" min={1} max={2} step={0.01} value={style.leading ?? type.leading[type.line(step)]}
          change={leading => setStyle({ leading })} />
        <Tune label="Tracking" min={-0.1} max={0.2} step={0.001} value={style.tracking ?? 0} change={tracking => setStyle({ tracking })} />
        <Tune label="Word gap" min={-0.1} max={1} step={0.01} value={style.words ?? 0} change={words => setStyle({ words })} />
        <small>Tracking and word gap use em. Line height is a multiple of type size.</small>
        {(Object.keys(labels) as (keyof typeof labels)[]).map(key =>
          <div key={key} className={x.between}>{labels[key]}
            {key === "color" ? (
              <ColorPicker label={labels.color} options={options.color} value={style.color ?? options.color[0]}
                swatch={role => palette[`--${role}`]} change={color => setStyle({ color })} />
            ) : (
              <SingleSelect<string> label={labels[key]} size="sm" options={options[key]} value={style[key] ?? options[key][0]}
                change={value => setStyle({ [key]: value })} />
            )}
          </div>)}
        <small>Optical sizing, numerals and ligatures depend on the font. Italics may be simulated.</small>
        <Button variant="outline" onClick={() => change({ ...draft, styles: { ...draft.styles, [step]: undefined } })}>Reset style</Button>
      </div>
    </Accordion>
    <hr />
    <Accordion defaultOpen label="Shared weights and leading">
      <div className={x.controls}>
        {(Object.keys(weights) as (keyof typeof weights)[]).map(id =>
          <Tune key={id} label={id} min={300} max={900} value={type.weights[id]}
            change={n => update({ weights: { ...c.typography?.weights, [id]: n } })} />)}
        {(Object.keys(leading) as (keyof typeof leading)[]).map(id =>
          <Tune key={id} label={id} min={1} max={2} step={0.01} value={type.leading[id]}
            change={n => update({ leading: { ...c.typography?.leading, [id]: n } })} />)}
      </div>
    </Accordion>
  </>;
}

function CornerControls({ draft, change }: Props) {
  const settings = draft.corners ?? cornerDefaults;
  const corners = cornerValues(settings);
  const update = (patch: Partial<Corners>) => change({ ...draft, corners: { ...settings, ...patch } });
  function linked(key: "panel" | "surface", label: string) {
    return <div>
      <Tune label={label} min={0} max={48} value={corners[key]} change={n => update({ [key]: n })} />
      {settings[key] === undefined ? <small>Follows the parent. Edit to override.</small> :
        <Button size="sm" onClick={() => update({ [key]: undefined })}>Relink {key}</Button>}
    </div>;
  }
  return <div className={x.controls}>
    <Accordion defaultOpen label="Nested surfaces">
      <div className={x.controls}>
        <Tune label="Frame" min={0} max={48} value={corners.frame} change={frame => update({ frame })} />
        <Tune label="Frame inset" min={4} max={24} value={corners.frameInset} change={frameInset => update({ frameInset })} />
        {linked("panel", "Panel")}
        <Tune label="Panel inset" min={4} max={24} value={corners.panelInset} change={panelInset => update({ panelInset })} />
        {linked("surface", "Surface")}
        <Tune label="Border" min={0} max={3} value={corners.border} change={border => update({ border })} />
      </div>
    </Accordion>
    <hr />
    <Accordion defaultOpen label="Draft controls">
      <div className={x.controls}>
        <Tune label="Controls" min={0} max={20} value={draft.changes.button?.sizes?.md?.radius ?? 0}
          change={radius => change({ ...draft, changes: sizeGroup(draft.changes, "md", { radius }) })} />
        <small>Sets medium buttons, inputs, selects and segmented tabs together.</small>
        <Tune label="Composer" min={0} max={48}
          value={corners.composer ?? (draft.space && "unit" in draft.space ? draft.space.radius : 8)}
          change={composer => update({ composer })} />
      </div>
    </Accordion>
  </div>;
}

export function StudioControls(props: Props) {
  const { draft, change, tab, narrow } = props;
  if (tab === "Typography") return <div className={x.controls}><TypeControls {...props} /></div>;
  if (tab === "Corners") return <CornerControls {...props} />;
  const space = draft.space ?? spaceDefaults;
  const reset = () => change({ ...draft, space: spaceDefaults });
  if ("unit" in space) return <div className={x.controls}>
    <p>This version uses the earlier spacing scale. Switching replaces its spacing and nested corner settings in this draft only.</p>
    <Button variant="outline" onClick={reset}>Use Workbench spacing</Button>
  </div>;

  const modified = (Object.keys(space) as (keyof Space)[]).some(key => space[key] !== spaceDefaults[key]);
  const values = space;
  function field(key: keyof Space, label: string, hint: string) {
    const [min, max, step] = spaceLimits[key];
    return <div key={key} data-guide={key}>
      <Tune label={label} min={Math.min(min, values[key])} max={max} step={step} value={values[key]}
        change={value => change({ ...draft, space: { ...values, [key]: value } })} />
      <small>{hint}</small>
    </div>;
  }
  return <div className={x.controls}>
    <Accordion defaultOpen label="Within a group">
      <div className={x.controls}>
        {field("caption", "Date to title", "Judge the gap between the letters you see. Try 2px for a tighter pair.")}
        {field("heading", "Heading", "The first row already has padding. Keep its heading close.")}
        {field("gap", "Tool gap", "Keep related actions together, even when they wrap.")}
        {field("tools", "Text to tools", "Separate writing from actions inside the composer.")}
      </div>
    </Accordion>
    <hr />
    <Accordion defaultOpen label={<>{narrow ? "Narrow" : "Wide"} layout</>}>
      <div className={x.controls}>
        {field(narrow ? "narrowStack" : "stack", "Sections", "Leave more room before a heading than below it.")}
        {field(narrow ? "narrowInset" : "inset", "Inset", "Leave at least 4px between the contents and the inside edge.")}
        {field(narrow ? "narrowGutter" : "gutter", "Gutter", "Align the list and composer. Extra space centres both.")}
      </div>
    </Accordion>
    {modified && <Button size="sm" onClick={reset}>Reset spacing</Button>}
  </div>;
}
