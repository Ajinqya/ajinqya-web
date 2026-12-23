import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ScrollArea } from "./scroll-area";
import { navigationRecipes, sectionRanges, navigationVariables, typeVariables, type Changes } from "@/lib/workbench-foundations";
import { Icon } from "@/components/ui/icon";
import { NavigationItem } from "./navigation-item";
import { ResizeHandle } from "./resize-handle";
import { Accordion, AccordionGroup } from "./accordion";
import { Input } from "./input";
import { componentGroups, foundations, isComponent, searchPages, type Destination } from "./system-navigation";
import s from "./workspace.module.css";

export function SectionNavigation({ changes, current, select, onWidthChange, preview = false }: {
  changes: Changes;
  current: Destination;
  select: (name: Destination) => void;
  preview?: boolean;
  onWidthChange: (width: number) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const widthTarget = useRef<HTMLElement>(null);
  const [min, max] = sectionRanges.width;
  const [limit, setLimit] = useState<number>(max);
  const { sectionNavigation, resizeHandle, accordion, scrollArea } = navigationRecipes(changes);
  useLayoutEffect(() => {
    const parent = panel.current!.parentElement!;
    const container = preview ? parent : parent.closest<HTMLElement>("." + s.system)!;
    widthTarget.current = preview ? panel.current : container;
    const observer = new ResizeObserver(([entry]) => {
      const available = entry.contentRect.width * (preview ? 1 : 0.3);
      setLimit(Math.max(min, Math.min(max, Math.floor(available))));
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [preview, min, max]);
  const [open, expand] = useState(false);
  const id = useId();
  const [query, setQuery] = useState("");
  const results = query.trim() ? searchPages(query) : null;
  const nav = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const list = nav.current!;
    if (query.trim()) {
      list.scrollTop = 0;
      return;
    }
    const active = list.querySelector<HTMLElement>("[aria-current]");
    if (!active?.offsetHeight) return;
    const row = active.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    const room = Math.max(0, Math.min(bounds.height / 4, (bounds.height - row.height) / 2));
    const top = bounds.top + Math.min(scrollArea.topFade, room);
    const bottom = bounds.bottom - Math.min(scrollArea.bottomFade, room);
    if (row.bottom > bottom) list.scrollTop += row.bottom - bottom;
    else if (row.top < top) list.scrollTop += row.top - top;
  }, [current, open, query, scrollArea.topFade, scrollArea.bottomFade]);

  function previewWidth(width: number) {
    const property = preview ? "--section-nav-width" : "--studio-sidebar-width";
    widthTarget.current?.style.setProperty(property, width + "px");
  }

  function close() {
    setQuery("");
    expand(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function navigate(name: Destination) {
    select(name);
    if (results) {
      const page = nav.current?.querySelector<HTMLElement>(`[data-page="${name}"]`);
      for (let group = page?.closest("details"); group; group = group.parentElement?.closest("details")) {
        group.open = true;
      }
      setQuery("");
      if (!open) search.current?.querySelector("input")?.focus();
    }
    if (open) close();
  }

  const item = (name: Destination) => (
    <NavigationItem key={name} data-page={name} active={name === current}
      onClick={() => navigate(name)}>{name}</NavigationItem>
  );
  const tool = isComponent(current) ? "Components" : "Foundations";
  return (
    <div ref={panel} className={s.systemNav} style={{ ...typeVariables(changes), ...navigationVariables(changes) } as CSSProperties} onKeyDown={event => {
      if (event.key !== "Escape") return;
      if (query) {
        setQuery("");
        search.current?.querySelector("input")?.focus();
      } else if (open) close();
    }}>
      <button ref={trigger} className={s.sectionPicker} type="button" aria-expanded={open}
        aria-controls={id} onClick={() => expand(!open)}>
        {tool} / {current}
        <Icon name="chevron-right" size={14} />
      </button>
      <nav id={id} aria-label={preview ? "Section preview" : "Design system sections"}>
        <div className={s.pageSearch} ref={search}>
          <Input changes={changes} leading="Search" aria-label="Search design system"
            placeholder="Search" value={query} onChange={event => setQuery(event.target.value)}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing || !results?.length) return;
              if (event.key === "Enter") {
                event.preventDefault();
                navigate(results[0]);
              }
              if (event.key === "ArrowDown") {
                event.preventDefault();
                nav.current?.querySelector<HTMLButtonElement>("." + s.pageList + ":not([hidden]) button")?.focus();
              }
            }} />
          {query && <button type="button" aria-label="Clear search" onClick={() => {
            setQuery("");
            search.current?.querySelector("input")?.focus();
          }}><Icon name="x" size={14} /></button>}
        </div>
        <ScrollArea viewport={nav} settings={scrollArea}>
          <div className={s.pageList} hidden={!!results}>
            <AccordionGroup changes={changes} key={[accordion.section.expanded, accordion.section.exclusive,
              accordion.category.expanded, accordion.category.exclusive].join("-")}>
              <Accordion label="Foundations" preferred={!isComponent(current)}>{foundations.map(item)}</Accordion>
              <Accordion label="Components" preferred={isComponent(current)}>
                {Object.entries(componentGroups).map(([label, names], index) => (
                  <Accordion key={label} label={label}
                    preferred={isComponent(current) ? names.some(name => name === current) : index === 0}>
                    {names.map(item)}
                  </Accordion>
                ))}
              </Accordion>
            </AccordionGroup>
          </div>
          {results && <div className={s.pageList}>
            {results.length ? results.map(item) : <p role="status">No matching pages</p>}
          </div>}
        </ScrollArea>
      </nav>
      <ResizeHandle label={preview ? "Preview width" : "Section navigation width"} controls={id}
        width={sectionNavigation.width} min={min} max={limit} settings={resizeHandle}
        onPreview={previewWidth} onChange={onWidthChange} />
    </div>
  );
}
