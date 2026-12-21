import {
  createContext,
  useContext,
  useState,
  type CSSProperties,
  type ReactNode,
  type ReactElement,
  type ComponentProps,
} from "react";
import * as Tip from "@radix-ui/react-tooltip";
import { gridAvatarSrc } from "@/lib/grid-avatar";
import Image from "next/image";
import {
  sliderDefaults,
  sliderRole,
  tooltipRecipe,
  textFont,
  type Changes,
} from "@/lib/workbench-foundations";
import s from "./controls.module.css";
import styles from "./workspace.module.css";

export const searchShortcut = "⌘ K";

export function Kbd({ children, className }: { children: string; className?: string }) {
  return <kbd className={[s.kbd, className].filter(Boolean).join(" ")}>{children}</kbd>;
}

const defaultAvatar = gridAvatarSrc();

export function Avatar({ src, label, className, size, radius }: {
  src?: string; label?: string; className?: string; size?: number; radius?: number;
}) {
  const [failed, setFailed] = useState<string>();
  return (
    <b style={{ "--avatar-size": size === undefined ? undefined : size+"px", "--avatar-radius": radius === undefined ? undefined : radius+"px" } as CSSProperties} className={[s.avatar, className].filter(Boolean).join(" ")}
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Image src={src && src !== failed ? src : defaultAvatar} alt="" unoptimized width={256} height={256}
        onError={() => { if (src) setFailed(src); }} />
    </b>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={[s.divider, className].filter(Boolean).join(" ")} />;
}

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
export function useControlStyle() {
  return useContext(Settings).style;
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
  shortcut,
  container,
  enabled,
  children,
  side = "top",
  preview,
}: {
  label?: string;
  shortcut?: string;
  container?: HTMLElement | null;
  enabled?: boolean;
  children: ReactElement;
  side?: "top" | "right" | "bottom" | "left";
  preview?: { changes: Changes; style: CSSProperties };
}) {
  const settings = useContext(Settings);
  // A conditional tip can be turned off without replacing its trigger or losing focus.
  const [open, setOpen] = useState(false);
  if (!label) return children;
  const { changes, style } = preview ?? settings;
  const r = tooltipRecipe(changes);
  return (
    <Tip.Root delayDuration={r.delay}
      open={enabled === undefined ? undefined : enabled && open}
      onOpenChange={enabled === undefined ? undefined : next => setOpen(enabled && next)}>
      <Tip.Trigger asChild data-state={undefined}>
        {children}
      </Tip.Trigger>
      <Tip.Portal container={container}>
        <Tip.Content
          side={side}
          sideOffset={r.offset}
          collisionPadding={8}
          className={styles.tooltip}
          style={{ ...style, ...tooltipStyle(changes) }}
        >
          {label}{shortcut && <Kbd>{shortcut}</Kbd>}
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
  unit?: string;
  changes?: Changes;
  preview?: (typeof sliderStates)[number];
};

export function SliderRow({
  className = styles.slider,
  ...props
}: ComponentProps<"div">) {
  return <div className={className + " " + s.row} {...props} />;
}

// Match the native range's step grid, including decimal steps and non-zero minima.
function sliderValue(
  n: number,
  min: number,
  max: number,
  step: SliderProps["step"],
) {
  if (max <= min) return min;
  if (step === "any") return Math.max(min, Math.min(max, n));
  const increment = Number(step) > 0 ? Number(step) : 1;
  const ticks = (v: number) => Number(((v - min) / increment).toPrecision(12));
  const last = Math.floor(ticks(max));
  const index = Math.max(0, Math.min(last, Math.round(ticks(n))));
  return Number((min + index * increment).toPrecision(12));
}

export function Slider({
  min = 0,
  max = 100,
  value: current,
  hue,
  unit = hue ? "°" : "",
  changes,
  preview,
  ...props
}: SliderProps) {
  const active = useControlChanges();
  const [draft, setDraft] = useState<string | null>(null);
  const value = sliderValue(current, min, max, props.step);
  const valueText = props["aria-valuetext"] ?? (unit ? value + unit : undefined);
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
    <div className={s.pair}>
      <input
        {...props}
        className={styles.range}
        type="range"
        aria-valuetext={valueText}
        min={min}
        max={max}
        value={value}
        data-hue={hue || undefined}
        data-preview={preview}
        style={style}
      />
      <div className={s.field}>
        <input
          type="number"
          inputMode={min < 0 ? undefined : "decimal"}
          aria-label={props["aria-label"] && props["aria-label"] + " value"}
          aria-labelledby={props["aria-labelledby"]}
          aria-describedby={props["aria-describedby"]}
          aria-valuetext={draft === null ? valueText : undefined}
          disabled={props.disabled}
          readOnly={props.readOnly}
          min={min}
          max={max}
          step={props.step}
          value={draft ?? value}
          onChange={(e) => {
            // Keep intermediate edits like "-", "0." and below-min prefixes local.
            const input = e.currentTarget;
            setDraft(input.value);
            if (input.validity.valid && Number.isFinite(input.valueAsNumber)) {
              props.onChange?.(e);
            }
          }}
          onBlur={(e) => {
            const input = e.currentTarget;
            const n = input.valueAsNumber;
            if (!input.validity.valid && Number.isFinite(n)) {
              input.valueAsNumber = sliderValue(n, min, max, props.step);
              props.onChange?.(e);
            }
            setDraft(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
        />
        {unit && <span aria-hidden="true">{unit}</span>}
      </div>
    </div>
  );
}
