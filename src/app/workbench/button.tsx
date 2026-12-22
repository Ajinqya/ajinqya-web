import {
  cloneElement,
  Component,
  createRef,
  isValidElement,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Icon } from "@/components/ui/icon";
import {
  buttonMotion,
  buttonRole,
  buttonDefaults,
  controlHeight,
  controlSizes,
  textFont,
  type ControlSize,
  type ButtonVariant,
  type Changes,
} from "@/lib/workbench-foundations";
import { useControlChanges } from "./controls";
import s from "./workspace.module.css";

// Keep role references on the element so both preview modes resolve their own colors.
export function ButtonRules({
  changes,
  sample = false,
  scope,
}: {
  changes: Changes;
  sample?: boolean;
  scope?: "baseline" | "candidate" | `corner-${number}` | "corner-draft";
}) {
  const edits = changes.button;
  const motion = edits?.motion ?? buttonMotion;
  const root =
    "." +
    s.shell +
    (scope ? " [data-study=" + scope + "]" : "") +
    (sample ? " ." + s.buttonPreview : "") +
    " button." +
    s.action;
  return (
    <style>{`
    ${controlSizes
      .map((id) => {
        const v = edits?.sizes?.[id] ?? buttonDefaults[id];
        return `${root}[data-size=${id}] {
        --action-height:${controlHeight(changes, id)}px;
        --action-padding:${v.padding}px; --icon-gap:${v.gap}px;
        border-radius:${v.radius}px; font:${textFont(v.text)};
        --glyph:${v.icon}px; --press:${motion.press / 100}; --duration:${motion.duration}ms;
      }`;
      })
      .join("\n")}
    ${root}[data-variant=solid] {background:var(--bg-inverted-strong);color:var(--text-inverted-strong)}
    ${root}[data-variant=soft] {background:var(--${buttonRole("fill", edits)});color:var(--${buttonRole("soft", edits)})}
    ${root}[data-variant=outline] {border-color:var(--${buttonRole("border", edits)});color:var(--${buttonRole("outline", edits)})}
    ${root}[data-variant=ghost] {color:var(--${buttonRole("ghost", edits)})}
  `}</style>
  );
}

type Props = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ControlSize;
  leading?: ReactNode;
  trailing?: ReactNode;
  loading?: boolean;
};

// Compare the content, not the JSX object recreated on every parent render.
function partKey(value: ReactNode) {
  if (isValidElement<{ name?: string; icon?: unknown }>(value)) {
    return value.key ?? value.props.name ?? value.props.icon ?? value.type;
  }
  return Array.isArray(value) ? value.join("") : value;
}

type PartProps = { children: ReactNode; icon?: boolean; gap?: boolean };

// Capture the visible width before React swaps the content, including mid-transition.
class ButtonPart extends Component<PartProps> {
  private slot = createRef<HTMLSpanElement>();
  private exit = createRef<HTMLSpanElement>();
  private resize?: Animation;

  getSnapshotBeforeUpdate(prev: PartProps) {
    const before = partKey(prev.children);
    const after = partKey(this.props.children);
    if (before === after) return null;
    const slot = this.slot.current!;
    const style = getComputedStyle(slot);
    const duration = parseFloat(style.getPropertyValue("--duration"));
    if (
      !duration ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return null;
    // Keep the shared prefix steady when typing into the playground.
    const typing =
      !this.props.icon &&
      typeof before === "string" &&
      typeof after === "string" &&
      before.length > 0 &&
      after.length > 0 &&
      (before.startsWith(after) || after.startsWith(before));
    return {
      width: style.width,
      timing: { duration, easing: style.getPropertyValue("--ease") },
      typing,
      old: !typing && before ? slot.firstElementChild!.cloneNode(true) : null,
    };
  }

  componentDidUpdate(
    _: PartProps,
    _state: unknown,
    snapshot: ReturnType<ButtonPart["getSnapshotBeforeUpdate"]>,
  ) {
    if (!snapshot) return;
    const slot = this.slot.current!;
    const exit = this.exit.current!;
    this.resize?.cancel();
    const width = getComputedStyle(slot).width;
    const { timing, old } = snapshot;
    slot.toggleAttribute("data-resizing", width !== snapshot.width);
    if (width !== snapshot.width) {
      this.resize = slot.animate(
        [{ width: snapshot.width }, { width }],
        timing,
      );
      this.resize.onfinish = () => slot.removeAttribute("data-resizing");
    }
    exit.replaceChildren();
    const value = slot.firstElementChild!;
    value.getAnimations().forEach((animation) => animation.cancel());
    if (snapshot.typing) return;
    const fade = {
      opacity: 0,
      transform: this.props.icon ? "scale(.75)" : "translateY(2px)",
    };
    const rest = { opacity: 1, transform: "none" };
    if (old instanceof HTMLElement) {
      exit.append(old);
      const out = old.animate([rest, fade], {
        ...timing,
        duration: timing.duration * 0.7,
        fill: "forwards",
      });
      out.onfinish = () => old.remove();
    }
    if (value.hasChildNodes()) value.animate([fade, rest], timing);
  }

  render() {
    const { children, icon, gap } = this.props;
    return (
      <span
        ref={this.slot}
        className={icon ? s.actionIcon : s.actionLabel}
        data-gap={gap || undefined}
        aria-hidden={icon || undefined}
      >
        <span className={s.actionValue}>{children}</span>
        <span ref={this.exit} className={s.actionExit} aria-hidden="true" />
      </span>
    );
  }
}

export function Button({
  variant = "ghost",
  size = "md",
  type = "button",
  leading,
  trailing,
  loading = false,
  disabled,
  children,
  className = "",
  ...props
}: Props) {
  const changes = useControlChanges();
  const pixels = (changes.button?.sizes?.[size] ?? buttonDefaults[size]).icon;
  // CSS sets the slot width. Give unsized icons the matching drawing as well.
  function fit(part: ReactNode) {
    if (!isValidElement<ComponentProps<typeof Icon>>(part) || part.type !== Icon || part.props.size != null)
      return part;
    return cloneElement(part, { size: pixels });
  }
  const iconOnly = !children && children !== 0 && !!(leading || trailing);
  const end = iconOnly && leading ? null : trailing;
  return (
    <button
      {...props}
      type={type}
      className={s.action + " " + className}
      data-size={size}
      data-icon-only={iconOnly || undefined}
      data-variant={variant}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      <ButtonPart icon gap={!!leading && !iconOnly}>
        {fit(leading)}
      </ButtonPart>
      <ButtonPart>{children}</ButtonPart>
      <ButtonPart icon gap={!!end && !iconOnly}>
        {fit(end)}
      </ButtonPart>
      {loading && <i aria-hidden="true" />}
    </button>
  );
}
