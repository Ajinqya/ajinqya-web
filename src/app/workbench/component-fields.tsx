import {
  compactSteps,
  controlRanges,
  menuRanges,
  controlHeight,
  controlHeights,
  heightRange,
  type ControlSize,
  weights,
  leading,
  modes,
  type ComponentText,
  type Role,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { ColorPicker } from "./color-picker";
import { Button } from "./button";
import { SingleSelect } from "./select";
import { Slider, SliderRow } from "./controls";
import s from "./workspace.module.css";

export function TextChoice({
  label,
  text,
  legacy,
  edit,
}: {
  label: string;
  text: ComponentText;
  legacy?: boolean;
  edit: (patch: Partial<ComponentText>) => void;
}) {
  return (
    <div className={s.setting}>
      {label}
      {legacy ? (
        <Button size="sm" onClick={() => edit({})}>
          Use shared scale
        </Button>
      ) : (
        <div className={s.textChoices}>
          <SingleSelect
            label={label + " size"}
            value={text.size}
            options={compactSteps}
            format={(id) => "text-" + id}
            change={(size) => edit({ size })}
          />
          <SingleSelect
            label={label + " weight"}
            value={text.weight}
            options={Object.keys(weights) as ComponentText["weight"][]}
            change={(weight) => edit({ weight })}
          />
          <SingleSelect
            label={label + " line height"}
            value={text.line}
            options={
              ["auto", ...Object.keys(leading)] as ComponentText["line"][]
            }
            format={(line) => (line === "auto" ? "Auto" : line)}
            change={(line) => edit({ line })}
          />
        </div>
      )}
    </div>
  );
}

export function ColorChoice({
  component,
  label,
  options,
  current,
  pair,
  edit,
}: {
  component: string;
  label: string;
  options: readonly Role[];
  current: Role;
  pair: Theme["pair"];
  edit: (role: Role) => void;
}) {
  return (
    <div className={s.setting}>
      {label}
      <div className={s.binding}>
        {options.length === 1 && modes.map((mode) => (
          <i
            key={mode}
            title={mode}
            style={{ backgroundColor: pair[mode][`--${current}`] ?? pair.light[`--${current}`] }}
          />
        ))}
        {options.length === 1 ? (
          <code>{current}</code>
        ) : (
          <ColorPicker
            label={component + " " + label}
            value={current}
            options={options}
            swatch={role => pair.light[`--${role}`]}
            change={edit}
          />
        )}
      </div>
    </div>
  );
}

export function SharedHeight({
  theme,
  size,
}: {
  theme: Theme;
  size: ControlSize;
}) {
  const { changes, stage } = theme;
  return (
    <Range
      name="Shared height"
      range={heightRange}
      value={controlHeight(changes, size)}
      edit={(height) => {
        const heights = { ...changes.heights, [size]: height };
        if (height === controlHeights[size]) delete heights[size];
        stage({ ...changes, heights });
      }}
    />
  );
}

export function Range({
  name,
  value,
  range,
  unit = "px",
  edit,
}: {
  name: string;
  value: number;
  range: readonly [number, number, number];
  unit?: string;
  edit: (value: number) => void;
}) {
  return (
    <SliderRow>
      {name}
      <Slider
        aria-label={name}
        unit={unit}
        min={range[0]}
        max={range[1]}
        step={range[2]}
        value={value}
        onChange={(e) => edit(e.target.valueAsNumber)}
      />
    </SliderRow>
  );
}

const metricLabels = {
  swatch: "Swatch size", maxHeight: "Max height", searchHeight: "Search height", rowHeight: "Row height",
  height: "Minimum height", width: "Width", horizontal: "Horizontal padding", padding: "Horizontal padding",
  vertical: "Vertical padding", radius: "Corner radius", border: "Border width", indent: "Indent",
  gap: "Gap", icon: "Icon size", inset: "Side padding", mobileInset: "Mobile side padding",
  blur: "Blur", indicator: "Active line width", target: "Drag area", step: "Keyboard step",
  spread: "Spread", topFade: "Top fade", bottomFade: "Bottom fade", fadeStrength: "Fade strength", opacity: "Opacity",
  left: "Left padding", right: "Right padding",
  triggerGap: "Trigger icon gap", iconGap: "Icon gap", lineGap: "Extra line gap", thickness: "Line thickness",
  press: "Pressed scale", narrowInset: "Narrow padding", collection: "Collection height", spacing: "Row gap",
  searchGap: "Gap after Search", leadingIcon: "Leading icons", buttonIcon: "Button icons",
  toggleIcon: "Toggle icon size", avatarSize: "Avatar size", avatarRadius: "Avatar radius",
  track: "Track height", thumb: "Thumb size", growth: "Hover growth",
  offset: "Offset", delay: "Show delay", duration: "Transition", end: "Right padding",
  shadow: "Shadow opacity", success: "Success duration", error: "Error duration",
};

type Metric = keyof typeof metricLabels;

// Render every declared range by default. Editors can split the fields into groups.
export function MetricFields<K extends Metric>({ ranges, values, edit, group, labels }: {
  ranges: Record<K, readonly [number, number, number]>;
  values: Record<NoInfer<K>, number>;
  edit: (key: NoInfer<K>, value: number) => void;
  group?: "primary" | "motion";
  labels?: Partial<Record<NoInfer<K>, string>>;
}) {
  const fields = (Object.keys(ranges) as K[]).filter(key => {
    const motion = ["blur", "growth", "press", "duration", "delay", "success", "error"].includes(key);
    return !group || motion === (group === "motion");
  });
  return fields.map(key => (
    <Range key={key} name={labels?.[key] ?? metricLabels[key]} range={ranges[key]} value={values[key]}
      unit={["shadow", "press", "opacity", "fadeStrength"].includes(key) ? "%" : ["duration", "delay", "success", "error"].includes(key) ? "ms" : "px"}
      edit={value => edit(key, value)} />
  ));
}

type ControlRecipe = Record<keyof typeof controlRanges, number> & { text: ComponentText };

export function ControlFields({ panel, theme, size, recipe, resize, iconRange, icons = true, item = false }: {
  panel: string;
  theme: Theme;
  size: ControlSize;
  recipe: ControlRecipe;
  resize: (patch: Partial<ControlRecipe>) => void;
  iconRange?: readonly [number, number, number];
  icons?: boolean;
  item?: boolean;
}) {
  const { icon, gap, ...geometry } = controlRanges;
  if (panel === "Icons" && icons)
    return <MetricFields ranges={{ icon: iconRange ?? icon, gap }} values={recipe} labels={{ gap: "Icon gap" }}
      edit={(key, value) => resize({ [key]: value })} />;
  if (panel !== "Size & type") return null;
  return <>
    <TextChoice label="Text" text={recipe.text} edit={patch => resize({ text: { ...recipe.text, ...patch } })} />
    <SharedHeight theme={theme} size={size} />
    <MetricFields ranges={geometry} values={recipe} labels={item ? { radius: "Item radius" } : undefined}
      edit={(key, value) => resize({ [key]: value })} />
  </>;
}

export function MenuFields({ panel, values, edit }: {
  panel: string;
  values: Record<keyof typeof menuRanges, number>;
  edit: (key: keyof typeof menuRanges, value: number) => void;
}) {
  if (panel !== "Surface" && panel !== "Motion") return null;
  return <MetricFields ranges={menuRanges} values={values}
    labels={{ inset: "Menu inset", radius: "Menu radius", offset: "Distance from trigger" }}
    group={panel === "Motion" ? "motion" : "primary"} edit={edit} />;
}
