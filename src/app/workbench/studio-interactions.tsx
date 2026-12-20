import { Icon } from "@/components/ui/icon";
import { compositeColor, contrastRatio } from "@/lib/color-foundations";
import {
  defaultInteractions, interactionValues, type Interactions, type Sentiment, type resolveColors,
} from "@/lib/studio-colors";
import { Button } from "./button";
import { Tune } from "./studio-controls";
import x from "./studio.module.css";

const states = [
  { name: "Rest", selected: false, hover: false, disabled: false },
  { name: "Hover", selected: false, hover: true, disabled: false },
  { name: "Selected", selected: true, hover: false, disabled: false },
  { name: "Selected + hover", selected: true, hover: true, disabled: false },
  { name: "Disabled", selected: false, hover: false, disabled: true },
  { name: "Selected + disabled", selected: true, hover: false, disabled: true },
];

export function InteractionPreview({ palette, sentiment, edit }: {
  palette: ReturnType<typeof resolveColors>; sentiment: Sentiment; edit: () => void;
}) {
  const { values, interactions } = palette;
  const layers = interactionValues(interactions);
  const surfaces = [
    { name: "bg-neutral", role: "neutral", inverse: false },
    { name: "bg-" + sentiment + "-normal", role: sentiment, inverse: false },
    { name: "bg-" + sentiment + "-inverted", role: sentiment, inverse: true },
  ];
  const warnings: string[] = [];
  const weakSelection = interactions.selected <= interactions.hover ||
    interactions.invertedSelected <= interactions.invertedHover;
  return <section className={x.block} aria-label="Interaction preview">
    <div className={x.between}>
      <h2>Interactions</h2>
      <Button size="sm" variant="outline" onClick={edit}>Edit overlays</Button>
    </div>
    <div className={x.stateRow}>
      <small>Surface</small>
      {surfaces.map(s => <small key={s.name}>{s.name}</small>)}
    </div>
    {states.map(state => <div className={x.stateRow} role="group" key={state.name} aria-label={state.name}>
      <span>{state.name}</span>
      {surfaces.map(({ name, role, inverse }) => {
        const hover = inverse ? layers["--overlay-inverted-hover"] : layers["--overlay-hover"];
        const selected = inverse ? layers["--overlay-inverted-selected"] : layers["--overlay-selected"];
        const fill = state.selected ? compositeColor(selected, values["--" + name]) : values["--" + name];
        const background = state.hover ? compositeColor(hover, fill) : fill;
        const suffix = role + (inverse ? "-inverted" : "") + "-normal";
        const color = values["--text-" + suffix];
        const icon = values["--icon-" + suffix];
        const textRatio = contrastRatio(color, background);
        const iconRatio = contrastRatio(icon, background);
        const ratios = "Text " + textRatio.toFixed(2) + ":1 · Icon " + iconRatio.toFixed(2) + ":1";
        if (!state.disabled && (textRatio < 4.5 || iconRatio < 3)) {
          warnings.push(state.name + " on " + name + " · " + ratios);
        }
        const opacity = state.disabled ? layers["--disabled-ink-opacity"] : 1;
        return <div key={name} className={x.stateSample} style={{ background, color }}
          title={name + " · " + state.name + (state.disabled ? "" : " · " + ratios)}>
          <span style={{ opacity }}>
            <span style={{ color: icon }}><Icon name="paperclip" size={16} /></span>
            Notes
          </span>
        </div>;
      })}
    </div>)}
    <div className={x.stateLegend}>
      <small>Black · Hover {interactions.hover}% · Selected {interactions.selected}%</small>
      <small>White · Hover {interactions.invertedHover}% · Selected {interactions.invertedSelected}%</small>
      <small>Disabled · {interactions.disabledInk}% text and icon opacity</small>
    </div>
    {weakSelection && <small role="status">Selection is no stronger than hover. Compare the two rows above.</small>}
    {warnings.length > 0 && <details className={x.issues}>
      <summary>Low contrast: {warnings[0]}{warnings.length > 1 && " · " + (warnings.length - 1) + " more"}</summary>
      <small>Check for 4.5:1 on text and 3:1 on icons. Disabled samples are excluded.</small>
      {warnings.slice(1).map(warning => <div key={warning}>{warning}</div>)}
    </details>}
    <small>Press keeps the same colour. Disabled items keep their selection and ignore hover. Keyboard focus adds a ring.</small>
  </section>;
}

export function InteractionControls({ settings, change }: {
  settings: Interactions; change: (settings: Interactions) => void;
}) {
  function field(label: string, key: keyof Interactions) {
    return <Tune label={label} min={0} max={100} value={settings[key]}
      change={value => change({ ...settings, [key]: value })} />;
  }
  return <>
    <div className={x.between}>
      <h2>Black on light fills</h2>
      <Button size="sm" onClick={() => change(defaultInteractions)}>Reset overlays</Button>
    </div>
    {field("Hover %", "hover")}
    {field("Selected %", "selected")}
    <hr />
    <h2>White on inverted fills</h2>
    {field("Inv. hover %", "invertedHover")}
    {field("Inv. selected %", "invertedSelected")}
    <hr />
    <h2>Text and icon opacity</h2>
    {field("Disabled %", "disabledInk")}
    <small>These settings follow the light draft into previews and exports.</small>
  </>;
}
