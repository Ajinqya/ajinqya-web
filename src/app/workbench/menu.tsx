import * as Dropdown from "@radix-ui/react-dropdown-menu";
import {
  Fragment,
  useState,
  type CSSProperties,
  type ReactElement,
} from "react";
import { Icon } from "@/components/ui/icon";
import {
  menuRecipe,
  menuRole,
  menuPartIds,
  textFont,
  type Changes,
} from "@/lib/workbench-foundations";
import { glyph, type Glyph } from "./icon-picker";
import { Button } from "./button";
import { Kbd, Tooltip } from "./controls";
import s from "./workspace.module.css";
import { ScrollArea } from "./scroll-area";

export type MenuAction = {
  label: string;
  shortcut?: string;
  icon?: Glyph | null;
  separate?: boolean;
  disabled?: boolean;
  run: () => void;
};

export const menuStates = [
  "Open",
  "Hover",
  "Pressed",
  "Focus",
  "Disabled",
  "Live",
] as const;
export function Menu({
  label,
  trigger: customTrigger,
  actions,
  changes,
  style,
  preview = "Live",
  showTrigger = true,
}: {
  label: string;
  trigger?: ReactElement;
  actions: MenuAction[];
  changes: Changes;
  style: CSSProperties;
  preview?: (typeof menuStates)[number];
  showTrigger?: boolean;
}) {
  const r = menuRecipe(changes);
  const [open, setOpen] = useState(false);
  const live = preview === "Live";
  const paint = {
    ...style,
    ...Object.fromEntries(
      menuPartIds.map((part) => [
        "--action-menu-" + part,
        "var(--" + menuRole(part, changes) + ")",
      ]),
    ),
    "--row-height": r.height + "px",
    "--row-font": textFont(r.text),
    "--row-gap": r.gap + "px",
    "--row-pad": r.padding + "px",
    "--row-icon": r.icon + "px",
    "--row-radius": r.radius + "px",
    "--menu-time": r.surface.duration + "ms",
    padding: r.surface.inset,
    borderRadius: r.surface.radius,
  } as CSSProperties;
  const hasIcons = r.icons && actions.some((item) => item.icon);
  const rows = (popup: boolean) =>
    actions.map(({ label, icon, shortcut, separate, disabled, run }, index) => {
      const content = (
        <>
          {hasIcons && <span aria-hidden="true">{icon && glyph(icon)}</span>}
          {label}
          {shortcut && <Kbd>{shortcut}</Kbd>}
        </>
      );
      const unavailable = disabled || (index === 0 && preview === "Disabled");
      return (
        <Fragment key={label}>
          {separate && <div className={s.menuDivider} role="separator" />}
          {popup ? (
            <Dropdown.Item
              textValue={label}
              disabled={unavailable}
              onSelect={run}
              className={s.command}
            >
              {content}
            </Dropdown.Item>
          ) : (
            <button
              type="button"
              disabled={unavailable}
              className={s.command}
              data-preview={index === 0 ? preview : undefined}
              onClick={run}
            >
              {content}
            </button>
          )}
        </Fragment>
      );
    });
  const more = <Icon name="ellipsis" size={16} />;
  const trigger = (
    <Dropdown.Root modal={false} open={open} onOpenChange={setOpen}>
      <Tooltip label={customTrigger ? undefined : label}>
        <Dropdown.Trigger asChild>
          {customTrigger ?? (
            <Button aria-label={label} size="md" leading={more} />
          )}
        </Dropdown.Trigger>
      </Tooltip>
      <Dropdown.Portal>
        <Dropdown.Content
          className={s.actionMenu}
          aria-label={label}
          style={paint}
          sideOffset={r.surface.offset}
          align="end"
          collisionPadding={8}
        >
          <ScrollArea className={s.optionScroll}>{rows(true)}</ScrollArea>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
  if (live) return trigger;
  return (
    <div className={s.menuExample} inert={!showTrigger} style={{ gap: r.surface.offset }}>
      {showTrigger && trigger}
      <div
        className={s.actionMenu}
        role="group"
        aria-label={label}
        style={{ ...paint, visibility: open ? "hidden" : "visible" }}
      >
        {rows(false)}
      </div>
    </div>
  );
}
