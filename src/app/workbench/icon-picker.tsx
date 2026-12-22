import { useId, useState } from "react";
import { Tooltip } from "./controls";
import { Icon, iconNames, type IconName } from "@/components/ui/icon";
import { aliases, objectName } from "@/lib/icon-drawings";
import s from "./workspace.module.css";

export type Glyph = IconName;

const iconOptions = [null, ...iconNames];

export function isGlyph(value: unknown): value is Glyph {
  return typeof value === "string" &&
    (Object.hasOwn(aliases, value) || iconNames.some((name) => name === value));
}

export function glyph(name: Glyph, size?: number) {
  return <Icon name={name} size={size} />;
}

function iconTitle(name: Glyph | null) {
  return name ? objectName(name).replaceAll("-", " ") : "None";
}

export function IconPicker<Side extends string>({
  sides,
  icons,
  change,
  required = false,
}: {
  sides: readonly Side[];
  icons: Record<Side, Glyph | null>;
  change: (icons: Record<Side, Glyph | null>) => void;
  required?: boolean;
}) {
  const [open, setOpen] = useState<Side | null>(null);
  const id = useId();
  return (
    <div
      className={s.iconPicker}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.stopPropagation();
          document.getElementById(id + open)?.focus();
          setOpen(null);
        }
      }}
    >
      {sides.map((side) => {
        const name = icons[side];
        return (
          <button
            key={side}
            id={id + side}
            aria-label={side + " icon"}
            title={side + " icon: " + iconTitle(name)}
            aria-expanded={open === side}
            aria-controls={id}
            onClick={() => setOpen(open === side ? null : side)}
          >
            {name ? glyph(name) : <span className={s.noIcon} />}
            {side}
            <Icon name="chevron-right" size={14} />
          </button>
        );
      })}
      <div
        id={id}
        role="group"
        aria-label={open ? open + " icon options" : undefined}
        hidden={!open}
      >
        {open &&
          (required ? iconNames : iconOptions).map((name) => (
            <Tooltip key={name ?? "none"} label={iconTitle(name)}>
              <button
                aria-label={iconTitle(name)}
                aria-pressed={(icons[open] ? objectName(icons[open]) : null) === name}
                onClick={() => change({ ...icons, [open]: name })}
              >
                {name ? glyph(name) : <span className={s.noIcon} />}
              </button>
            </Tooltip>
          ))}
      </div>
    </div>
  );
}
