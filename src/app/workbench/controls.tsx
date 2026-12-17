import {
  createContext,
  useContext,
  type CSSProperties,
  type ReactNode,
  type ReactElement,
  type ComponentProps,
} from "react";
import * as Tip from "@radix-ui/react-tooltip";
import {
  sliderDefaults,
  sliderRole,
  tooltipRecipe,
  textFont,
  type Changes,
} from "@/lib/workbench-foundations";
import styles from "./workspace.module.css";

const Settings = createContext<{ changes: Changes; style: CSSProperties }>({
  changes: {},
  style: {},
});
export function Controls({
  changes,
  style,
  children,
}: {
  changes: Changes;
  style: CSSProperties;
  children: ReactNode;
}) {
  return (
    <Settings.Provider value={{ changes, style }}>
      <Tip.Provider
        delayDuration={tooltipRecipe(changes).delay}
        skipDelayDuration={250}
      >
        {children}
      </Tip.Provider>
    </Settings.Provider>
  );
}
export function useControlChanges() {
  return useContext(Settings).changes;
}

export function tooltipStyle(changes: Changes) {
  const r = tooltipRecipe(changes);
  return {
    font: textFont(r.text),
    background: "var(--" + r.fill + ")",
    color: "var(--" + r.ink + ")",
    padding: r.vertical + "px " + r.padding + "px",
    borderRadius: r.radius,
    "--tip-time": r.duration + "ms",
  } as CSSProperties;
}
export function Tooltip({
  label,
  children,
  side = "top",
  preview,
}: {
  label?: string;
  children: ReactElement;
  side?: "top" | "right" | "bottom" | "left";
  preview?: { changes: Changes; style: CSSProperties };
}) {
  const settings = useContext(Settings);
  if (!label) return children;
  const { changes, style } = preview ?? settings;
  const r = tooltipRecipe(changes);
  return (
    <Tip.Root delayDuration={r.delay}>
      <Tip.Trigger asChild data-state={undefined}>
        {children}
      </Tip.Trigger>
      <Tip.Portal>
        <Tip.Content
          side={side}
          sideOffset={r.offset}
          collisionPadding={8}
          className={styles.tooltip}
          style={{ ...style, ...tooltipStyle(changes) }}
        >
          {label}
        </Tip.Content>
      </Tip.Portal>
    </Tip.Root>
  );
}

export const sliderStates = [
  "Rest",
  "Hover",
  "Pressed",
  "Focus",
  "Disabled",
] as const;
type SliderProps = Omit<
  ComponentProps<"input">,
  "type" | "value" | "min" | "max"
> & {
  value: number;
  min?: number;
  max?: number;
  hue?: boolean;
  changes?: Changes;
  preview?: (typeof sliderStates)[number];
};
export function Slider({
  min = 0,
  max = 100,
  value,
  hue,
  changes,
  preview,
  ...props
}: SliderProps) {
  const active = useControlChanges();
  const c = changes ?? active;
  const r = { ...sliderDefaults, ...c.slider };
  const ratio =
    max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  // Native thumbs stop half a diameter short of either end.
  const style = {
    "--rail": "var(--" + sliderRole("rail", c) + ")",
    "--fill": "var(--" + sliderRole("fill", c) + ")",
    "--handle": "var(--" + sliderRole("handle", c) + ")",
    "--track": r.track + "px",
    "--thumb": r.thumb + "px",
    "--round": r.radius + "px",
    "--grow": 1 + r.growth / r.thumb,
    "--slider-time": r.duration + "ms",
    "--position":
      "calc(" + ratio * 100 + "% + " + (0.5 - ratio) * r.thumb + "px)",
  } as CSSProperties;
  return (
    <input
      {...props}
      className={styles.range}
      type="range"
      min={min}
      max={max}
      value={value}
      data-hue={hue || undefined}
      data-preview={preview}
      style={style}
    />
  );
}
