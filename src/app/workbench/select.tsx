import { Count } from "./labels";
import * as Select from "@radix-ui/react-select";
import { createContext, useContext, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import {
  destinations,
  selectPartIds,
  selectRecipe,
  selectRole,
  selectionCss,
  textFont,
  type Changes,
  type ControlSize,
} from "@/lib/workbench-foundations";
import { glyph, isGlyph, type Glyph } from "./icon-picker";
import s from "./workspace.module.css";
import { ScrollArea } from "./scroll-area";

type Destination = (typeof destinations)[number];
export const SelectSettings = createContext<Changes>({});

export function destinationIcons(changes: Changes) {
  const icons: Record<Destination, Glyph | null> = {
    Personal: null,
    Clueso: null,
  };
  for (const key of destinations) {
    const name = changes.select?.icons?.[key];
    if (isGlyph(name)) icons[key] = name;
  }
  return icons;
}

type Props<T extends string> = {
  label: string;
  value: T;
  change: (value: T) => void;
  changes?: Changes;
  disabled?: boolean;
  preview?: string;
  size?: ControlSize;
};

export function WorkspaceSelect(
  props: Props<Destination> & { changes: Changes },
) {
  return (
    <SingleSelect
      {...props}
      options={destinations}
      icons={destinationIcons(props.changes)}
    />
  );
}

export function SingleSelect<T extends string>({
  options,
  count,
  format = (item) => item,
  swatch,
  icons,
  label,
  value,
  change,
  changes: custom,
  size,
  disabled,
  preview,
}: Props<T> & {
  options: readonly T[];
  count?: (item: T) => number;
  format?: (item: T) => string;
  swatch?: (item: T) => string;
  icons?: Partial<Record<T, Glyph | null>>;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const settings = useContext(SelectSettings);
  const changes = custom ?? settings;
  const r = selectRecipe(changes, size);
  const style = {
    ...Object.fromEntries(
      selectPartIds.map((part) => [
        "--pick-" + part,
        part === "selection" ? selectionCss(changes.select?.roles?.selection) : "var(--" + selectRole(part, changes) + ")",
      ]),
    ),
    "--pick-height": r.height + "px",
    "--pick-pad": r.padding + "px",
    "--pick-gap": r.gap + "px",
    "--pick-trigger-gap": r.triggerGap + "px",
    "--pick-icon": r.icon + "px",
    "--pick-radius": r.radius + "px",
    "--pick-font": textFont(r.text),
    "--pick-inset": r.menu.inset + "px",
    "--pick-corner": r.menu.radius + "px",
    "--pick-offset": r.menu.offset + "px",
    "--pick-time": r.menu.duration + "ms",
  } as CSSProperties;
  const pinned = preview === "Open";
  const mark = (item: T) => {
    if (swatch) return <span aria-hidden="true" style={{ display: "block", width: 14, height: 14, flex: "none",
      background: swatch(item), boxShadow: "inset 0 0 0 1px var(--border-neutral-normal)" }} />;
    const name = icons?.[item];
    return name ? glyph(name, r.icon) : null;
  };
  return (
    <div className={s.picker} style={style}>
      <Select.Root
        disabled={disabled}
        value={value}
        onValueChange={(next) => {
          const option = options.find((o) => o === next);
          if (option !== undefined) change(option);
        }}
        open={open}
        onOpenChange={(next) => {
          if (next) setMounted(true);
          setOpen(next);
        }}
      >
        <Select.Trigger
          className={s.selectTrigger}
          aria-label={label}
          title={format(value)}
          onFocus={() => setMounted(true)}
          data-variant={r.variant}
          data-preview={preview}
        >
          <span className={s.selectValue}>
            {(options.length > 10 ? [value] : options).map((item) => (
              <span key={item} aria-hidden={item !== value}>
                {mark(item)}
                <span>{format(item)}{count && <Count value={count(item)} />}</span>
              </span>
            ))}
          </span>
          <Select.Icon asChild>
            <span className={s.chevron}>
              <Icon name="chevron-right" size={r.icon} />
            </span>
          </Select.Icon>
        </Select.Trigger>
        {/* Keep the popper inside the theme scope, including side-by-side previews. */}
        {mounted && (
          <Select.Content
            className={s.selectMenu}
            position="popper"
            align="start"
            sideOffset={r.menu.offset}
            collisionPadding={8}
          >
            <ScrollArea className={s.optionScroll} wrapViewport={area => <Select.Viewport asChild>{area}</Select.Viewport>}>
              {options.map((item) => (
                <Select.Item
                  key={item}
                  value={item}
                  textValue={format(item)}
                  className={s.selectItem}
                >
                  {mark(item)}
                  <Select.ItemText>{format(item)}{count && <Count value={count(item)} />}</Select.ItemText>
                  <span className={s.pickCheck}>
                    <Select.ItemIndicator>
                      <Icon name="check" size={r.icon} />
                    </Select.ItemIndicator>
                  </span>
                </Select.Item>
              ))}
            </ScrollArea>
          </Select.Content>
        )}
      </Select.Root>
      {pinned && (
        <div
          className={s.selectMenu}
          data-pinned=""
          style={{ visibility: open ? "hidden" : "visible" }}
        >
          {options.map((item) => (
            <button
              type="button"
              key={item}
              className={s.selectItem}
              data-state={value === item ? "checked" : "unchecked"}
              aria-pressed={value === item}
              onClick={() => change(item)}
            >
              {mark(item)}
              <span>{format(item)}{count && <Count value={count(item)} />}</span>
              <span className={s.pickCheck}>
                {value === item && <Icon name="check" size={r.icon} />}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
