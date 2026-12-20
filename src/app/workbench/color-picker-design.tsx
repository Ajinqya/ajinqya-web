import { useState, type CSSProperties } from "react";
import {
  colorPickerColors, colorPickerDefaults, colorPickerRanges, colorPickerSamples, modes, type Role,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { ColorPicker, ColorPickerSettings } from "./color-picker";
import { ColorChoice, MetricFields, TextChoice } from "./component-fields";
import { Properties, PropertyGroups } from "./studio-properties";
import { Tabs } from "./tabs";
import s from "./workspace.module.css";

type Sample = keyof typeof colorPickerSamples;
const { height, padding, gap, swatch, icon, shadow, blur, ...menu } = colorPickerRanges;
type Color = keyof typeof colorPickerColors;
const labels = {
  fill: "Background", ink: "Text color", heading: "Group label", border: "Border", highlight: "Highlight",
};

export function ColorPickerEditor({ theme }: { theme: Theme }) {
  const { changes, stage, pair } = theme;
  const recipe = { ...colorPickerDefaults, ...changes.colorPicker };
  const [preview, show] = useState<"Pinned" | "Live">("Pinned");
  const [sample, choose] = useState<Sample>("Text");
  const [selections, select] = useState<Partial<Record<Sample, Role>>>({});
  const options = colorPickerSamples[sample];

  function update(patch: typeof changes.colorPicker) {
    stage({ ...changes, colorPicker: { ...changes.colorPicker, ...patch } });
  }
  function editMetric(key: keyof typeof colorPickerRanges, value: number) {
    update({ [key]: value });
  }

  return <div className={s.buttonEditor}>
    <div className={s.buttonPreview}>
      <div className={s.buttonOptions}>
        <Tabs label="Recommended colors" options={Object.keys(colorPickerSamples) as Sample[]} value={sample} change={choose} />
        <Tabs label="Color Picker preview" options={["Pinned", "Live"]} value={preview} change={show} />
      </div>
      <div className={s.buttonModes + " " + s.pickerSamples}>
        {modes.map(mode => (
          <div key={mode} role="group" aria-label={mode + " preview"} style={pair[mode] as CSSProperties}>
            <small>{mode}</small>
            <ColorPickerSettings.Provider value={{ edits: changes.colorPicker, palette: pair[mode] }}>
              <ColorPicker key={preview + sample} label={sample + " color"} options={options}
                pinned={preview === "Pinned"} value={selections[sample] ?? options[0]}
                swatch={role => pair[mode][`--${role}`] ?? pair.light[`--${role}`]}
                change={role => select({ ...selections, [sample]: role })} />
            </ColorPickerSettings.Provider>
          </div>
        ))}
      </div>
    </div>
    <Properties>
      <PropertyGroups labels={["Size & type", "Menu", "Colors", "Shadow"]}>
        {panel => {
          switch (panel) {
            case "Size & type": return <>
              <MetricFields ranges={{ height, padding, gap, swatch, icon }} values={recipe} edit={editMetric}
                labels={{ height: "Trigger height", padding: "Side padding" }} />
              <TextChoice label="Text" text={recipe.text} edit={patch => update({ text: { ...recipe.text, ...patch } })} />
            </>;
            case "Menu": return <MetricFields ranges={menu} values={recipe} edit={editMetric}
              labels={{ width: "Menu width", offset: "Menu offset", inset: "Row padding" }} />;
            case "Colors": return (Object.keys(colorPickerColors) as Color[]).map(key =>
              <ColorChoice key={key} component="Color Picker" label={labels[key]} current={recipe[key]}
                options={colorPickerColors[key]} pair={pair} edit={role => update({ [key]: role })} />);
            case "Shadow": return <MetricFields ranges={{ blur, shadow }} values={recipe} edit={editMetric} labels={{ blur: "Shadow blur" }} />;
          }
        }}
      </PropertyGroups>
    </Properties>
  </div>;
}
