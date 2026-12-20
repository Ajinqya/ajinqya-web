import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import * as ScrollArea from "@radix-ui/react-scroll-area";
import { Input } from "./input";
import { Icon } from "@/components/ui/icon";
import type { WorkbenchTheme } from "./appearance";
import { StudioLayout } from "./studio-properties";
import { DesignStudio } from "./design-studio";
import { SoundPanel } from "./sound-panel";
import type { WorkbenchSounds } from "./sounds";
import { ProductCopy } from "./product-copy";
import { componentGroups, destination, foundations, isComponent, searchPages, setDestination, type Destination } from "./system-navigation";
import s from "./workspace.module.css";

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details open>
      <summary>{label}<Icon name="chevron-right" size={14} /></summary>
      {children}
    </details>
  );
}

export default function SystemTool({ theme, sounds }: { theme: WorkbenchTheme; sounds: WorkbenchSounds }) {
  const [current, select] = useState(() => destination(new URLSearchParams(location.search)));
  const [open, expand] = useState(false);
  const id = useId();
  const [query, setQuery] = useState("");
  const results = query.trim() ? searchPages(query) : null;
  const nav = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const list = nav.current!;
    if (query.trim()) {
      list.scrollTop = 0;
      return;
    }
    const active = list.querySelector<HTMLElement>("[aria-current]");
    if (!active?.offsetHeight) return;
    const bottom = active.offsetTop + active.offsetHeight;
    if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    else if (active.offsetTop < list.scrollTop) list.scrollTop = active.offsetTop;
  }, [current, open, query]);

  function close() {
    setQuery("");
    expand(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function navigate(name: Destination) {
    const url = new URL(location.href);
    setDestination(url.searchParams, name);
    history.replaceState(history.state, "", url);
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
    content.current?.scrollTo(0, 0);
  }

  const item = (name: Destination) => (
    <button key={name} type="button" data-page={name} aria-current={current === name ? "page" : undefined}
      onClick={() => navigate(name)}>{name}</button>
  );
  const tool = isComponent(current) ? "Components" : current;
  return (
    <StudioLayout destination={current}>
      <div className={s.systemNav} onKeyDown={event => {
        if (event.key !== "Escape") return;
        if (query) {
          setQuery("");
          search.current?.querySelector("input")?.focus();
        } else if (open) close();
      }}>
        <button ref={trigger} className={s.sectionPicker} type="button" aria-expanded={open}
          aria-controls={id} onClick={() => expand(!open)}>
          {tool === "Components" ? "Components" : "Foundations"} / {current}
          <Icon name="chevron-right" size={14} />
        </button>
        <nav id={id} aria-label="Design system sections">
          <div className={s.pageSearch} ref={search}>
            <Input changes={theme.components} leading="Search" aria-label="Search design system"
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
          <ScrollArea.Root className={s.pageScroll}>
            <ScrollArea.Viewport className={s.pageViewport} ref={nav}>
              <div className={s.pageList} hidden={!!results}>
                <Group label="Foundations">{foundations.map(item)}</Group>
                <Group label="Components">
                  {Object.entries(componentGroups).map(([label, names]) => (
                    <Group key={label} label={label}>{names.map(item)}</Group>
                  ))}
                </Group>
              </div>
              {results && <div className={s.pageList}>
                {results.length ? results.map(item) : <p role="status">No matching pages</p>}
              </div>}
            </ScrollArea.Viewport>
            <ScrollArea.Scrollbar orientation="vertical" className={s.pageScrollbar}>
              <ScrollArea.Thumb className={s.pageThumb} />
            </ScrollArea.Scrollbar>
          </ScrollArea.Root>
        </nav>
      </div>
      <div className={s.systemContent} ref={content}>
        <DesignStudio theme={theme} tool={tool === "Writing" || tool === "Sounds" ? null : tool}
          component={isComponent(current) ? current : undefined} />
        <div hidden={tool !== "Sounds"}><SoundPanel sounds={sounds} active={tool === "Sounds"} /></div>
        {tool === "Writing" && <ProductCopy />}
      </div>
    </StudioLayout>
  );
}
