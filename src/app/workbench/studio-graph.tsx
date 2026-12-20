import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { contrastRatio } from "@/lib/color-foundations";
import type { Changes } from "@/lib/workbench-foundations";
import { Input } from "./input";
import { Properties, useProperties } from "./studio-properties";
import {
  applications, defaultColors, emphases, oklch, sentiments, tokenName, toneFor, tones,
  addHue, removeHue, parseBase, alphaBorder, white, staticColors, baseFor,
  curveRange, curvesFor, defaultCurves, overrideCurve,
  inkRoles, inkKeys, inkAlpha, defaultInverted, type InkRole,
  type Application, type Base, type Colors, type Emphasis, type Hue, type Sentiment, type resolveColors,
} from "@/lib/studio-colors";
import { Button } from "./button";
import { ColorPicker } from "./color-picker";
import { Tabs } from "./tabs";
import { Tune } from "./studio-controls";
import { InteractionPreview, InteractionControls } from "./studio-interactions";
import x from "./studio.module.css";

const title = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);
const labels = { bg: "Background", text: "Text", border: "Border", icon: "Icon" };

type Palette = ReturnType<typeof resolveColors>;
type InkCell = [InkRole, Emphasis];

function ColorPreview({ sentiment, resolved, inverted }: {
  sentiment: Sentiment;
  resolved: Palette;
  inverted: boolean;
}) {
  const { tokens, values } = resolved;
  const [method, setMethod] = useState<"Solid" | "Alpha">("Solid");
  const [emphasis, setEmphasis] = useState<Record<InkRole, Emphasis>>({
    text: "normal", icon: "normal", border: "strong",
  });
  const [mix, setMix] = useState(false);
  const ink = (role: InkRole, level: Emphasis) => inverted
    ? values["--" + inkKeys(role, sentiment, level).local]
    : tokens[tokenName(role, sentiment, level)];
  const inverse = "bg-" + sentiment + "-inverted";
  const surfaces: [string, string][] = inverted
    ? [["bg-inverted", values["--bg-inverted"]], [inverse, values["--" + inverse]]]
    : [["bg-neutral · grey-0", white], ...emphases.map((level): [string, string] => {
      const name = tokenName("bg", sentiment, level);
      return [name, tokens[name]];
    })];

  function sample(fill: string, level?: Emphasis) {
    const text = ink("text", level ?? emphasis.text);
    const icon = ink("icon", level ?? emphasis.icon);
    const solid = ink("border", level ?? emphasis.border);
    const border = !inverted && method === "Alpha" ? alphaBorder(solid) : solid;
    const textRatio = contrastRatio(text, fill);
    const iconRatio = contrastRatio(icon, fill);
    const borderRatio = contrastRatio(border, fill);
    const weak = [textRatio < 4.5 && "text", iconRatio < 3 && "icon", borderRatio < 1.01 && "border"].filter(Boolean);
    return <div className={x.comparison} key={level} aria-label={level && title(level)} role="group">
      {level && <small className={x.level}>{title(level)}</small>}
      <div>
        <div className={x.attachment} style={{ backgroundColor: fill, borderColor: border, color: text }}>
          <span style={{ color: icon }}><Icon name="paperclip" size={16} /></span>
          <span>Voice notes.m4a</span>
        </div>
        <small>Text {textRatio.toFixed(2)}:1 · Icon {iconRatio.toFixed(2)}:1 · Border {borderRatio.toFixed(2)}:1</small>
        {weak.length > 0 && <div><small className={x.warning}>Low contrast: {weak.join(", ")}</small></div>}
      </div>
    </div>;
  }

  return (
    <section aria-label="Colour preview" className={x.context}>
      <div className={x.between}>
        <h2>{title(sentiment)} {inverted ? "on dark fills" : "on light surfaces"}</h2>
        {!inverted && <Tabs label="Border treatment" options={["Solid", "Alpha"] as const} value={method} change={setMethod} />}
      </div>
      <div className={x.comparisonHeading} aria-hidden="true">
        <small>Background</small>
        {emphases.map(level => <span key={level}>{title(level)}</span>)}
      </div>
      {surfaces.map(([background, fill]) => (
        <div key={background} className={x.surface} role="group" aria-label={background}>
          <small>{background}</small>
          {emphases.map(level => sample(fill, level))}
        </div>
      ))}
      {!inverted && method === "Alpha" &&
        <small>Alpha matches the solid border on white. Some colours need full opacity to match.</small>}
      <details className={x.mix} onToggle={event => setMix(event.currentTarget.open)}>
        <summary>Mix text, icon and border levels</summary>
        {mix && <>
          <div className={x.row}>
            {inkRoles.map(role => (
              <ColorPicker key={role} label={"Preview " + role} options={emphases}
                inverted={inverted} swatch={level => ink(role, level)}
                value={emphasis[role]} format={v => title(v) + " " + role}
                change={v => setEmphasis(current => ({ ...current, [role]: v }))} />
            ))}
          </div>
          <div className={x.mixedSurfaces}>
            {surfaces.map(([background, fill]) => (
              <div key={background}>
                <small>{background}</small>
                {sample(fill)}
              </div>
            ))}
          </div>
        </>}
      </details>
      {inverted && <div className={x.hierarchy} style={{
        backgroundColor: values["--" + inverse], borderColor: ink("border", "normal"),
      }}>
        <div className={x.between}>
          <span style={{ color: ink("text", "strong") }}>Voice notes.m4a</span>
          <span style={{ color: ink("icon", "normal") }}><Icon name="paperclip" size={16} /></span>
        </div>
        <span style={{ color: ink("text", "normal") }}>Try a quieter waveform for softer speech.</span>
        <span style={{ color: ink("text", "subtle") }}>Today, 9:41 am</span>
      </div>}
    </section>
  );
}

type InvertedProps = {
  colors: Colors;
  resolved: Palette;
  sentiment: Sentiment;
  change: (next: Colors) => void;
};

function InvertedMatrix({ colors, resolved, sentiment, change, edit }: InvertedProps & {
  edit: (cell: InkCell) => void;
}) {
  const { inverted, values } = resolved;
  const id = "bg-" + sentiment + "-inverted";
  const fill = values["--" + id];
  const ramp = colors.ramps[sentiment];
  const warnings: string[] = [];
  for (const role of inkRoles) {
    const strengths = emphases.map(level => inkAlpha(inverted, role, sentiment, level));
    if (strengths[0] >= strengths[1] || strengths[1] >= strengths[2])
      warnings.push(labels[role] + " opacity should increase from subtle to strong.");
    const weak = emphases.filter(level => {
      const ink = values["--" + inkKeys(role, sentiment, level).local];
      return contrastRatio(ink, fill) < (role === "text" ? 4.5 : role === "icon" ? 3 : 1.01);
    });
    if (weak.length) warnings.push(labels[role] + " has low contrast: " + weak.join(", ") + ".");
  }
  return <>
    <div className={x.inverseFill}>
      <code>{id}</code>
      <ColorPicker label={id} options={tones} value={inverted.backgrounds[sentiment]}
        format={tone => ramp + "-" + tone} swatch={tone => resolved.ramps[ramp][tone]}
        change={tone => change({ ...colors, inverted: { ...inverted,
          backgrounds: { ...inverted.backgrounds, [sentiment]: tone } } })} />
    </div>
    <table>
      <thead><tr><th scope="col">White</th>{emphases.map(e => <th key={e} scope="col">{title(e)}</th>)}</tr></thead>
      <tbody>{inkRoles.map(role => <tr key={role}>
        <th scope="row">{labels[role]}</th>
        {emphases.map(level => {
          const { shared, local } = inkKeys(role, sentiment, level);
          const custom = inverted.overrides[local] !== undefined;
          const percent = inkAlpha(inverted, role, sentiment, level);
          const ink = values["--" + local];
          return <td key={level}>
            <button type="button" className={x.inkCell} aria-label={"Edit " + local + ", " + percent + "%"}
              title={custom ? local : local + " → " + shared}
              onClick={() => edit([role, level])}>
              <span style={{ background: fill, color: ink }}>
                {role === "text" ? "Aa" : role === "icon" ? <Icon name="paperclip" size={16} /> : <i />}
              </span>
              {percent}%{custom && " •"}
            </button>
          </td>;
        })}
      </tr>)}</tbody>
    </table>
    <small>Choose a percentage to tune it. A dot marks an override for {title(sentiment)}.</small>
    {warnings.length > 0 && <div role="status">{warnings.map(message => <p key={message}>{message}</p>)}</div>}
  </>;
}

function InkControls({ colors, resolved, sentiment, change, cell, select }: InvertedProps & {
  cell: InkCell; select: (cell: InkCell) => void;
}) {
  const [role, level] = cell;
  const { inverted } = resolved;
  const { shared, local } = inkKeys(role, sentiment, level);
  const custom = inverted.overrides[local] !== undefined;
  const percent = inkAlpha(inverted, role, sentiment, level);
  const fill = resolved.values["--bg-" + sentiment + "-inverted"];
  const ink = resolved.values["--" + local];
  function override(value?: number) {
    const overrides = { ...inverted.overrides };
    if (value === undefined) delete overrides[local];
    else overrides[local] = value;
    change({ ...colors, inverted: { ...inverted, overrides } });
  }
  function setAlpha(value: number) {
    if (custom) return override(value);
    change({ ...colors, inverted: { ...inverted, alpha: { ...inverted.alpha, [shared]: value } } });
  }
  return <>
    <div className={x.row}>
      <ColorPicker<InkRole> label="Inverted role" options={inkRoles} value={role} format={title}
        inverted swatch={r => resolved.values["--" + inkKeys(r, sentiment, level).local]}
        change={next => select([next, level])} />
      <ColorPicker<Emphasis> label="Inverted emphasis" options={emphases} value={level} format={title}
        inverted swatch={e => resolved.values["--" + inkKeys(role, sentiment, e).local]}
        change={next => select([role, next])} />
    </div>
    <code>{custom ? local : shared}</code>
    <div className={x.attachment} style={{ backgroundColor: fill, borderColor: role === "border" ? ink : "transparent" }}>
      <span style={{ color: role === "icon" ? ink : white }}><Icon name="paperclip" size={16} /></span>
      <span style={{ color: role === "text" ? ink : white }}>Voice notes.m4a</span>
    </div>
    <small>{contrastRatio(ink, fill).toFixed(2)}:1 on bg-{sentiment}-inverted</small>
    <div className={x.between}>
      <span>{custom ? title(sentiment) + " only" : "Shared across sentiments"}</span>
      <Button variant="outline" size="sm" onClick={() => override(custom ? undefined : percent)}>
        {custom ? "Use shared " + inverted.alpha[shared] + "%" : "Override for " + title(sentiment)}
      </Button>
    </div>
    <Tune label="White %" min={0} max={100} value={percent} change={setAlpha} />
    {!custom && <Button size="sm" disabled={percent === defaultInverted.alpha[shared]}
      onClick={() => setAlpha(defaultInverted.alpha[shared])}>Reset shared value</Button>}
  </>;
}

function RemoveHue({ colors, resolved, hue, remove }: {
  colors: Colors; resolved: Palette; hue: Hue; remove: (next: Colors, selected: Hue) => void;
}) {
  const others = Object.keys(colors.bases).filter(id => id !== hue);
  const affected = sentiments.filter(id => colors.ramps[id] === hue);
  const [selection, setSelection] = useState("");
  const replacement = others.includes(selection) ? selection : others[0];
  if (!others.length) return <small>Add another hue before removing this one.</small>;
  return <details>
    <summary>Remove hue</summary>
    <div className={x.controls}>
      {affected.length > 0 && <div className={x.between}>
        <span>Move {affected.map(title).join(", ")} to</span>
        <ColorPicker label="Replacement ramp" options={others} value={replacement} format={title}
          swatch={key => resolved.ramps[key]["60"]} change={setSelection} />
      </div>}
      <Button variant="outline" onClick={() => remove(removeHue(colors, hue, replacement), replacement)}>
        Remove {title(hue)}
      </Button>
    </div>
  </details>;
}

export function ColorEditor({ colors, resolved, change, changes }: {
  changes: Changes;
  colors: Colors;
  resolved: ReturnType<typeof resolveColors>;
  change: (next: Colors) => void;
}) {
  const { id: panel, show: openPanel } = useProperties();
  const hues = Object.keys(colors.bases);
  const [selected, choose] = useState<Hue>("grey");
  const hue = hues.includes(selected) ? selected : hues[0];
  const [input, setInput] = useState<string | null>(null);
  const parsed = input ? parseBase(input) : null;
  const [scope, setScope] = useState<"Global" | "Per hue" | "Opacity" | "States">("Global");
  const [polarity, setPolarity] = useState<"Standard" | "Inverted">("Standard");
  const inverted = polarity === "Inverted";
  const [inkCell, chooseInk] = useState<InkCell>(["text", "normal"]);
  const global = colors.curves ?? defaultCurves;
  const perHue = scope === "Per hue";
  const curves = perHue ? curvesFor(colors, hue) : global;
  const [sentiment, select] = useState<Sentiment>("neutral");
  const [cell, inspect] = useState<[Application, Emphasis]>(["bg","subtle"]);
  const base = colors.bases[hue];
  const grey = hue === "grey";
  const linked = grey && colors.greyTint === "brand";
  const effective = baseFor(colors, hue);
  const ramp = colors.ramps[sentiment];
  const swatches = resolved.ramps[ramp];
  const name = tokenName(cell[0], sentiment, cell[1]);
  const tone = toneFor(colors, cell[0], sentiment, cell[1]);

  function update(patch: Partial<Base>) {
    change({ ...colors, ...(grey && patch.h !== undefined && { greyTint: undefined }),
      bases: { ...colors.bases, [hue]: { ...base, ...patch } } });
  }
  return <>
    <section className={x.hues} aria-label="Base colours">
      <div className={x.between}>
        <h2>Base colours</h2>
        <div className={x.row}>
          {colors.bases.grey && <Button size="sm" variant="outline"
            onClick={() => { choose("grey"); setScope("Per hue"); openPanel(); }}>Tint greys</Button>}
          <Button size="sm" variant="outline" aria-expanded={input !== null}
            onClick={() => setInput(input === null ? "" : null)}>{input === null ? "Add hue" : "Cancel"}</Button>
        </div>
      </div>
      {input !== null && <form className={x.addHue} onSubmit={event => {
        event.preventDefault();
        if (!parsed) return;
        const next = addHue(colors, parsed);
        change(next.colors);
        choose(next.id);
        setInput(null);
      }}>
        <Input changes={changes} aria-label="New base colour" autoFocus value={input} maxLength={120}
          placeholder="#008b82 or oklch(0.6 0.1 180)" onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Escape") setInput(null); }} />
        <i style={{ background: parsed ? oklch(parsed) : "transparent" }} />
        <Button type="submit" size="md" variant="solid" disabled={!parsed}>Add</Button>
        {input && !parsed && <small role="status">Enter a solid colour, for example #008b82.</small>}
      </form>}
      <div className={x.ruler} aria-hidden="true">
        <span />
        {tones.map(n => <small key={n}>{n === "60" ? "60 · Base" : n}</small>)}
      </div>
      {hues.map(id => (
        <button key={id} type="button" className={x.strip} aria-label={"Edit " + id + " base"}
          aria-controls={panel} onClick={() => { choose(id); setScope("Per hue"); openPanel(); }}>
          <span title={oklch(baseFor(colors, id))}>{title(id)}{colors.overrides?.[id] &&
            <small title="Custom curve"> •</small>}</span>
          {tones.map(n => <i key={n} style={{ background: resolved.ramps[id][n] }}
            title={id + "-" + n + " · " + resolved.ramps[id][n]} />)}
        </button>
      ))}
      <div className={x.constants} aria-label="Static colours" role="group">
        <small>Fixed across themes</small>
        {Object.entries(staticColors).map(([key, value]) => <small key={key} className={x.trace}>
          <i style={{ background: value }} /><code>{key} · {value.toUpperCase()}</code>
        </small>)}
        {colors.bases.grey && <small>Grey tint · {colors.bases.grey.c === 0 ? "Off" :
          (colors.greyTint ? "Brand " : "") + baseFor(colors, "grey").h + "° · " + colors.bases.grey.c + " chroma"}</small>}
      </div>
    </section>
    <div className={x.mapping}>
      <section aria-label="Sentiment assignments">
        <h2>Sentiments</h2>
        {sentiments.map(id => (
          <div className={x.assignment} key={id}>
            <Button aria-pressed={sentiment === id} onClick={() => select(id)}>{title(id)}</Button>
            <ColorPicker label={title(id) + " ramp"} options={hues} value={colors.ramps[id]}
              format={title} swatch={key => resolved.ramps[key]["60"]}
              change={next => {
                select(id);
                change({ ...colors, ramps: { ...colors.ramps, [id]: next } });
              }} />
          </div>
        ))}
      </section>
      <section className={x.matrix} aria-label="Semantic tokens">
        <div className={x.between}>
          <h2>{title(sentiment)} tokens</h2>
          <Tabs label="Polarity" options={["Standard", "Inverted"] as const} value={polarity}
            change={value => { setPolarity(value); setScope(value === "Inverted" ? "Opacity" : "Global"); }} />
        </div>
        {inverted ? <InvertedMatrix colors={colors} resolved={resolved} sentiment={sentiment}
          change={change} edit={target => { chooseInk(target); setScope("Opacity"); openPanel(); }} /> : <>
        <table>
          <thead><tr><th scope="col">Use</th>{emphases.map(e => <th key={e} scope="col">{title(e)}</th>)}</tr></thead>
          <tbody>{applications.map(app => (
            <tr key={app}>
              <th scope="row">{labels[app]}</th>
              {emphases.map(e => {
                const token = tokenName(app, sentiment, e);
                return <td key={e} title={token} onFocus={() => inspect([app, e])} onPointerEnter={() => inspect([app,e])}>
                  <ColorPicker label={token} compact format={n => ramp + "-" + n} options={tones} value={toneFor(colors, app, sentiment, e)}
                    swatch={n => swatches[n]} change={n => {
                      inspect([app, e]);
                      change({ ...colors, shades: { ...colors.shades, [token]: n } });
                    }} />
                </td>;
              })}
            </tr>
          ))}</tbody>
        </table>
        <div className={x.trace}>
          <i style={{ background: swatches[tone] }} />
          <code>{name} → {ramp}-{tone} · {swatches[tone]}</code>
        </div>
        </>}
      </section>
    </div>
    <ColorPreview sentiment={sentiment} resolved={resolved} inverted={inverted} />
    <InteractionPreview palette={resolved} sentiment={sentiment}
      edit={() => { setScope("States"); openPanel(); }} />
    <Properties>
      <div className={x.controls}>
        <Tabs label="Colour controls" options={inverted ? ["Global", "Per hue", "Opacity", "States"] as const : ["Global", "Per hue", "States"] as const} value={scope} change={setScope} />
        {scope === "States" ? <InteractionControls settings={resolved.interactions}
          change={interactions => change({ ...colors, interactions })} />
        : scope === "Opacity" ? <InkControls colors={colors} resolved={resolved} sentiment={sentiment}
          change={change} cell={inkCell} select={chooseInk} /> : <>
        {perHue && <>
        <div className={x.between}>
          <ColorPicker label="Base colour" options={hues} value={hue} format={title} change={choose}
            swatch={key => resolved.ramps[key]["60"]} />
          {defaultColors.bases[hue] && <Button size="sm" onClick={() => update(defaultColors.bases[hue])}>Reset base</Button>}
        </div>
        <div className={x.paint} style={{ background: resolved.ramps[hue]["60"] }} />
        <code>{oklch(effective)}</code>
        <Tune label="Lightness" min={0} max={1} step={0.00001} value={base.l} change={l => update({ l })} />
        {grey && <div className={x.between}>Tint hue
          <Tabs label="Tint source" options={["Custom", "Brand"] as const} value={linked ? "Brand" : "Custom"}
            change={next => change({ ...colors, greyTint: next === "Brand" ? "brand" : undefined })} />
        </div>}
        {!linked && <Tune label="Hue" min={0} max={360} step={0.01} hue value={base.h} change={h => update({ h })} />}
        <Tune label={grey ? "Tint strength" : "Chroma"} min={0} max={0.4} step={0.00001} value={base.c} change={c => update({ c })} />
        {grey && <small>{linked && (colors.ramps.brand === "grey" ? "Brand uses this grey. " :
          "Follows " + title(colors.ramps.brand) + " at " + effective.h + "°. ")}
          {base.c === 0 ? "Raise tint strength to see the hue." : "Tint fades towards both ends."} Grey-0 stays white.</small>}
        <hr />
        </>}
        <div className={x.between}>
          <h2>{perHue ? title(hue) : "Global"} curves</h2>
          {!perHue && <Button size="sm" onClick={() => change({ ...colors, curves: defaultCurves })}>Reset curves</Button>}
        </div>
        {(["tints", "shades"] as const).map(key => (
          <div key={key}>
            <Tune label={title(key)} {...curveRange} value={curves[key]} change={value =>
              change(perHue ? overrideCurve(colors, hue, key, value)
                : { ...colors, curves: { ...global, [key]: value } })} />
            {perHue && <div className={x.between} style={{ minHeight: 24 }}>
              {colors.overrides?.[hue]?.[key] === undefined ? <small>Follows global</small> : <>
                <small>Custom · Global {global[key]}</small>
                <Button size="sm" aria-label={"Use global " + key}
                  onClick={() => change(overrideCurve(colors, hue, key))}>Use global</Button>
              </>}
            </div>}
          </div>
        ))}
        <small>Higher values make tints lighter and shades darker. The base stays at 60.</small>
        {perHue && <RemoveHue key={hue} colors={colors} resolved={resolved} hue={hue}
          remove={(next, selected) => { choose(selected); change(next); }} />}
        </>}
      </div>
    </Properties>
  </>;
}
