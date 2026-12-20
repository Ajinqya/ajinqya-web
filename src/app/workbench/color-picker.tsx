import { useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import type { Application } from "@/lib/studio-colors";
import { ScrollArea } from "./scroll-area";
import s from "./workspace.module.css";

const families = { bg: "Background", text: "Text", icon: "Icon", border: "Border", overlay: "Overlay", ring: "Focus", static: "Static" };
type Family = keyof typeof families;

function Swatch({ color, inverted }: { color?: string; inverted: boolean }) {
  return <span aria-hidden="true" className={s.tokenSwatch}
    style={{ backgroundColor: inverted ? "#222" : "#fff" }} data-empty={!color || undefined}>
    <span style={{ backgroundColor: color }} />
  </span>;
}

// Semantic pickers group every token by use. Foundation pickers search the
// available hues or steps directly, keeping their stored IDs unchanged.
export function ColorPicker<T extends string>({
  label, value, options, swatch, change, family = options.family,
  format = token => token, compact = false, inverted = false,
}: {
  label: string;
  value: T;
  options: readonly T[] & { family?: Application };
  family?: Application;
  format?: (token: T) => string;
  compact?: boolean;
  inverted?: boolean;
  swatch: (token: T) => string | undefined;
  change: (token: T) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const terms = query.toLowerCase().split(/[\s-]+/).filter(Boolean);
  const groups = new Map<Family | "", T[]>();
  // Contextual resets (Auto, Transparent) stay above the recommended family.
  groups.set("", []);
  if (family) groups.set(family, []);
  if (open) for (const token of options) {
    const prefix = token.split("-")[0];
    const group = family && Object.hasOwn(families, prefix) ? prefix as Family : "";
    const name = [token, format(token), group && families[group]].join(" ").toLowerCase();
    if (!terms.every(term => name.includes(term))) continue;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group)!.push(token);
  }
  const chip = (token: T) => <Swatch color={swatch(token)}
    inverted={inverted || (token.includes("inverted") && !token.startsWith("bg-"))} />;
  const results = Array.from(groups.values()).flat();

  useLayoutEffect(() => {
    if (!open) return;
    const popup = menu.current!;
    const viewport = window.visualViewport;
    function place() {
      const rect = trigger.current!.getBoundingClientRect();
      const width = Math.min(320, (viewport?.width ?? innerWidth) - 16);
      const top = viewport?.offsetTop ?? 0;
      const below = top + (viewport?.height ?? innerHeight) - rect.bottom;
      const above = rect.top - top;
      const up = below < 340 && above > below;
      Object.assign(popup.style, {
        width: width + "px",
        left: Math.max(8, Math.min(rect.right - width, innerWidth - width - 8)) + "px",
        maxHeight: Math.min(336, (up ? above : below) - 12) + "px",
        top: up ? "auto" : rect.bottom + 4 + "px",
        bottom: up ? innerHeight - rect.top + 4 + "px" : "auto",
      });
    }
    place();
    search.current?.focus({ preventScroll: true });
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    viewport?.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      viewport?.removeEventListener("resize", place);
    };
  }, [open]);

  function select(token: T) {
    menu.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
    change(token);
  }

  return <>
    <button type="button" ref={trigger} className={s.tokenTrigger} role="combobox" title={format(value)}
      aria-label={label} aria-expanded={open} aria-controls={id} popoverTarget={id}
      onKeyDown={event => {
        if (event.key === "ArrowDown") { event.preventDefault(); menu.current?.showPopover(); }
      }}>
      {chip(value)}
      <span>{compact ? value : format(value)}</span>
      <Icon name="chevron-right" size={14} />
    </button>
    <div ref={menu} className={s.tokenMenu} id={id} popover="auto"
      onToggle={event => {
        setOpen(event.newState === "open");
        setQuery("");
        setActive(0);
      }}>
      {open && <>
        <input ref={search} type="search" aria-label="Search colors" placeholder="Search colors"
          autoComplete="off" spellCheck={false} aria-controls={id + "-list"}
          aria-activedescendant={results[active] && id + results[active]} value={query}
          onChange={event => {
            setQuery(event.target.value);
            setActive(0);
            list.current!.scrollTop = 0;
          }}
          onKeyDown={event => {
            event.stopPropagation();
            if (event.key === "Tab") menu.current?.hidePopover();
            if (event.key === "Escape") {
              event.preventDefault();
              menu.current?.hidePopover();
              trigger.current?.focus({ preventScroll: true });
            }
            if (event.key === "Enter" && results[active]) {
              event.preventDefault();
              select(results[active]);
            }
            if (results.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              const next = (active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
              setActive(next);
              document.getElementById(id + results[next])?.scrollIntoView({ block: "nearest" });
            }
          }} />
        <ScrollArea viewport={list} className={s.optionScroll}
          viewportProps={{ id: id + "-list", role: "listbox", "aria-label": label }}>
          {Array.from(groups, ([group, tokens]) => tokens.length > 0 && (
            <div key={group} role={group ? "group" : undefined} aria-label={group ? families[group] : undefined}>
              {group && <div className={s.tokenHeading}>{families[group]}{group === family && " · Recommended"}</div>}
              {tokens.map(token => (
                <div key={token} id={id + token} role="option" aria-selected={token === value}
                  data-active={token === results[active] || undefined}
                  onMouseDown={event => event.preventDefault()} onClick={() => select(token)}>
                  {chip(token)}
                  {format(token)}
                  {token === value && <Icon name="check" size={14} />}
                </div>
              ))}
            </div>
          ))}
          {!results.length && <div role="status" className={s.tokenHeading}>No matching colors</div>}
        </ScrollArea>
      </>}
    </div>
  </>;
}
