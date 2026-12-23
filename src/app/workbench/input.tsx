import type { CSSProperties, ComponentPropsWithoutRef } from "react";
import {
  inputPartIds,
  inputRecipe,
  inputShadow,
  inputRole,
  textFont,
  type Changes,
} from "@/lib/workbench-foundations";
import { glyph, type Glyph } from "./icon-picker";
import s from "./workspace.module.css";

export const inputStates = [
  "Rest",
  "Hover",
  "Active",
  "Focus",
  "Read only",
  "Disabled",
] as const;

type Props = Omit<ComponentPropsWithoutRef<"input">, "size" | "type"> & {
  changes: Changes;
  leading?: Glyph | null;
  trailing?: Glyph | null;
  preview?: (typeof inputStates)[number];
};

export function Input({
  changes,
  leading,
  trailing,
  preview,
  className,
  ...props
}: Props) {
  const { recipe, style } = fieldStyle(changes);
  return (
    <span
      className={[s.inputField, className].filter(Boolean).join(" ")}
      style={style}
      data-preview={preview}
      onPointerDown={(event) => {
        if (event.target !== event.currentTarget || event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.querySelector("input")?.focus();
      }}
      data-variant={recipe.variant}
      data-disabled={props.disabled || undefined}
      data-readonly={props.readOnly || undefined}
    >
      {leading && <span aria-hidden="true">{glyph(leading, recipe.icon)}</span>}
      <input type="text" {...props} />
      {trailing && <span aria-hidden="true">{glyph(trailing, recipe.icon)}</span>}
    </span>
  );
}

function fieldStyle(changes: Changes) {
  const recipe = inputRecipe(changes);
  const style = {
    ...Object.fromEntries(
      inputPartIds.map((part) => [
        "--field-" + part,
        "var(--" + inputRole(part, changes) + ")",
      ]),
    ),
    "--input-active": "var(--field-active)",
    "--input-active-shadow": inputShadow(changes),
    "--field-height": recipe.height + "px",
    "--field-pad": recipe.padding + "px",
    "--field-gap": recipe.gap + "px",
    "--field-radius": recipe.radius + "px",
    "--field-size": recipe.icon + "px",
    "--field-font": textFont(recipe.text),
    "--field-time": recipe.duration + "ms",
  } as CSSProperties;

  return { recipe, style };
}

export function Textarea({
  changes,
  preview,
  className,
  ...props
}: ComponentPropsWithoutRef<"textarea"> & {
  changes: Changes;
  preview?: Props["preview"];
}) {
  const { recipe, style } = fieldStyle(changes);
  return (
    <span
      className={[s.inputField, s.multiline, className]
        .filter(Boolean)
        .join(" ")}
      style={style}
      data-preview={preview}
      data-variant={recipe.variant}
      data-disabled={props.disabled || undefined}
      data-readonly={props.readOnly || undefined}
      onPointerDown={(event) => {
        if (event.target !== event.currentTarget || event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.querySelector("textarea")?.focus();
      }}
    >
      <textarea rows={4} {...props} />
    </span>
  );
}
