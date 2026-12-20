import { useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import type { Application } from "@/lib/studio-colors";
import type { Role } from "@/lib/workbench-foundations";
import s from "./workspace.module.css";

const families = { bg: "Background", text: "Text", icon: "Icon", border: "Border", overlay: "Overlay", ring: "Focus", static: "Static" };
type Family = keyof typeof families;

function Swatch({ token, color }: { token: string; color: string }) {
  const inverted = token.includes("inverted") && !token.startsWith("bg-");
  return <span className={s.tokenSwatch} style={{ backgroundColor: inverted ? "#222" : "#fff" }}>
    <span style={{ backgroundColor: color }} />
  </span>;
}

export function ColorPicker({ label, value, options, swatch, change }: {
  label: string;
  value: Role | `#${string}`;
  options: readonly Role[] & { family?: Application };
  swatch: (role: Role) => string;
  change: (role: Role) => void;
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
  const groups = new Map<Family, Role[]>();
  if (options.family) groups.set(options.family, []);
  if (open) for (const token of options) {
    const family = token.split("-")[0] as Family;
    const name = token + " " + families[family].toLowerCase();
    if (!terms.every(term => name.includes(term))) continue;
    if (!groups.has(family)) groups.set(family, []);
    groups.get(family)!.push(token);
  }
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

  function select(token: Role) {
    menu.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
    change(token);
  }

  return <>
    <button type="button" ref={trigger} className={s.tokenTrigger} role="combobox" title={value}
      aria-label={label} aria-expanded={open} aria-controls={id} popoverTarget={id}
      onKeyDown={event => {
        if (event.key === "ArrowDown") { event.preventDefault(); menu.current?.showPopover(); }
      }}>
      <Swatch token={value} color={value.startsWith("#") ? value : swatch(value as Role)} />
      <span>{value}</span>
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
        <div ref={list} id={id + "-list"} role="listbox" aria-label={label}>
          {Array.from(groups, ([family, tokens]) => tokens.length > 0 && (
            <div key={family} role="group" aria-label={families[family]}>
              <div className={s.tokenHeading}>{families[family]}{family === options.family && " · Recommended"}</div>
              {tokens.map(token => (
                <div key={token} id={id + token} role="option" aria-selected={token === value}
                  data-active={token === results[active] || undefined}
                  onMouseDown={event => event.preventDefault()} onClick={() => select(token)}>
                  <Swatch token={token} color={swatch(token)} />
                  {token}
                  {token === value && <Icon name="check" size={14} />}
                </div>
              ))}
            </div>
          ))}
          {!results.length && <div role="status" className={s.tokenHeading}>No matching colors</div>}
        </div>
      </>}
    </div>
  </>;
}
