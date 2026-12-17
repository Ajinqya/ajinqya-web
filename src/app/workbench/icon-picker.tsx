import { useId, useState } from "react";
import { Tooltip } from "./controls";
import { Icon, iconNames, type IconName } from "@/components/ui/icon";
import { WorkbenchIcon, workbenchIcons } from "@/components/ui/workbench-icon";
import s from "./workspace.module.css";

export type Glyph = IconName | (typeof workbenchIcons)[number];

const iconOptions = [null, ...workbenchIcons, ...iconNames.toSorted()];

function isShared(name: Glyph): name is IconName {
  return iconNames.some((icon) => icon === name);
}

export function isGlyph(value: unknown): value is Glyph {
  return value != null && iconOptions.some((name) => name === value);
}

export function glyph(name: Glyph) {
  return isShared(name) ? <Icon name={name} /> : <WorkbenchIcon name={name} />;
}

function iconTitle(name: Glyph | null) {
  if (!name) return "None";
  if (!isShared(name)) return "Workbench: " + name;
  return name[0].toUpperCase() + name.slice(1).replaceAll("-", " ");
}

export function IconPicker<Side extends string>({
  sides,
  icons,
  change,
}: {
  sides: readonly Side[];
  icons: Record<Side, Glyph | null>;
  change: (icons: Record<Side, Glyph | null>) => void;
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
            <Icon name="chevron-right" />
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
          iconOptions.map((name) => (
            <Tooltip key={name ?? "none"} label={iconTitle(name)}>
              <button
                aria-label={iconTitle(name)}
                aria-pressed={icons[open] === name}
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
