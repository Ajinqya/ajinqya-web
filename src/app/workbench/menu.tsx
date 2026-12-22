import * as Dropdown from "@radix-ui/react-dropdown-menu";
import {
  Fragment,
  useLayoutEffect,
  useRef,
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
import { type Glyph } from "./icon-picker";
import { Button } from "./button";
import { Kbd, Tooltip, useControlStyle } from "./controls";
import s from "./workspace.module.css";
import { ScrollArea } from "./scroll-area";

export type MenuAction = {
  label: string;
  shortcut?: string;
  icon?: Glyph | null;
  separate?: boolean;
  disabled?: boolean;
  selected?: boolean;
} & ({ run: () => void; submenu?: never } | { submenu: MenuAction[]; run?: never });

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
  controlled,
  align = "end",
  actions,
  changes,
  style,
  inline,
  preview = "Live",
  showTrigger = true,
}: {
  label: string;
  trigger?: ReactElement;
  align?: "start" | "end";
  controlled?: { open: boolean; setOpen: (open: boolean) => void; afterSelect?: () => void };
  actions: MenuAction[];
  changes: Changes;
  style?: CSSProperties;
  // In an editor the caret owns focus, filtering and keyboard navigation.
  inline?: { active: number; highlight: (index: number) => void };
  preview?: (typeof menuStates)[number];
  showTrigger?: boolean;
}) {
  const r = menuRecipe(changes);
  const theme = useControlStyle();
  const [open, setOpen] = useState(false);
  const live = preview === "Live";
  const picked = useRef(false);
  const activeRow = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    activeRow.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [inline?.active, actions.length]);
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
  const popupStyle = style ? paint : { ...theme, ...paint };
  function rows(popup: boolean, items = actions): ReactElement[] {
    const hasIcons = r.icons && items.some((item) => item.icon);
    return items.map(({ label, icon, shortcut, separate, disabled, run, submenu, selected }, index) => {
      const content = (
        <>
          {hasIcons && <span aria-hidden="true">{icon && <Icon name={icon} size={r.icon} />}</span>}
          {label}
          {shortcut && <Kbd>{shortcut}</Kbd>}
          {(submenu || selected) && <span aria-hidden="true" style={{ marginLeft: "auto" }}>
            <Icon name={submenu ? "chevron-right" : "check"} size={r.icon} />
          </span>}
        </>
      );
      const unavailable = disabled || (index === 0 && preview === "Disabled");
      return (
        <Fragment key={label}>
          {separate && <div className={s.menuDivider} role="separator" />}
          {popup && submenu ? (
            <Dropdown.Sub>
              <Dropdown.SubTrigger className={s.command} disabled={unavailable} textValue={label}>
                {content}
              </Dropdown.SubTrigger>
              <Dropdown.Portal>
                <Dropdown.SubContent className={s.actionMenu} style={popupStyle}
                  sideOffset={r.surface.offset} collisionPadding={8} aria-label={label}>
                  <ScrollArea className={s.optionScroll}>{rows(true, submenu)}</ScrollArea>
                </Dropdown.SubContent>
              </Dropdown.Portal>
            </Dropdown.Sub>
          ) : popup ? (
            <Dropdown.Item
              textValue={label}
              disabled={unavailable}
              onSelect={() => {
                picked.current = true;
                run?.();
              }}
              className={s.command}
            >
              {content}
            </Dropdown.Item>
          ) : (
            <button
              type="button"
              disabled={unavailable}
              className={s.command}
              ref={inline?.active === index ? activeRow : undefined}
              tabIndex={inline ? -1 : undefined}
              data-highlighted={inline?.active === index || undefined}
              onMouseDown={inline ? event => event.preventDefault() : undefined}
              onPointerMove={inline ? event => {
                if (event.pointerType !== "touch") inline.highlight(index);
              } : undefined}
              data-preview={!inline && index === 0 ? preview : undefined}
              onClick={run}
            >
              {content}
            </button>
          )}
        </Fragment>
      );
    });
  }
  if (inline) {
    return (
      <div className={s.actionMenu} role="group" aria-label={label} style={paint} data-state="open">
        <ScrollArea className={s.optionScroll}>{rows(false)}</ScrollArea>
        <span className="sr-only" role="status">{actions[inline.active]?.label}</span>
      </div>
    );
  }
  const more = <Icon name="ellipsis" size={16} />;
  const trigger = (
    <Dropdown.Root modal={false} open={controlled?.open ?? open} onOpenChange={controlled?.setOpen ?? setOpen}>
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
          style={popupStyle}
          onCloseAutoFocus={event => {
            if (picked.current && controlled?.afterSelect) {
              event.preventDefault();
              controlled.afterSelect();
            }
            picked.current = false;
          }}
          sideOffset={r.surface.offset}
          align={align}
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
