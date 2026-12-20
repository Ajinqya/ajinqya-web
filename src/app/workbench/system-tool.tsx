import { useEffect, useRef, useState } from "react";
import { workbenchDirection } from "@/lib/design-studio";
import type { WorkbenchTheme } from "./appearance";
import { SectionNavigation } from "./section-navigation";
import { ScrollArea, ScrollSettings } from "./scroll-area";
import { StudioLayout } from "./studio-properties";
import { DesignStudio } from "./design-studio";
import { SoundPanel } from "./sound-panel";
import type { WorkbenchSounds } from "./sounds";
import { ProductCopy } from "./product-copy";
import { destination, isComponent, setDestination, type Destination } from "./system-navigation";
import s from "./workspace.module.css";

export default function SystemTool({ theme, sounds }: { theme: WorkbenchTheme; sounds: WorkbenchSounds }) {
  const [current, select] = useState(() => destination(new URLSearchParams(location.search)));
  const [draft, setDraft] = useState(() => theme.trial ?? workbenchDirection);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function restoreDestination() {
      select(destination(new URLSearchParams(location.search)));
    }
    window.addEventListener("popstate", restoreDestination);
    return () => window.removeEventListener("popstate", restoreDestination);
  }, []);

  function navigate(name: Destination) {
    const url = new URL(location.href);
    setDestination(url.searchParams, name);
    history.replaceState(history.state, "", url);
    select(name);
    content.current?.scrollTo(0, 0);
  }

  const tool = isComponent(current) ? "Components" : current;
  return (
    <ScrollSettings.Provider value={draft.changes.scrollArea ?? {}}>
    <title>{current}</title>
    <StudioLayout destination={current} sidebarWidth={draft.changes.sectionNavigation?.width}>
      <SectionNavigation changes={draft.changes} current={current} select={navigate}
        onWidthChange={width => setDraft(previous => ({ ...previous, changes: { ...previous.changes,
          sectionNavigation: { ...previous.changes.sectionNavigation, width },
        } }))} />
      <ScrollArea viewport={content}>
      <div className={s.systemContent}>
        <DesignStudio theme={theme} draft={draft} setDraft={setDraft} tool={tool === "Writing" || tool === "Sounds" ? null : tool}
          component={isComponent(current) ? current : undefined} />
        <div hidden={tool !== "Sounds"}><SoundPanel sounds={sounds} active={tool === "Sounds"} /></div>
        {tool === "Writing" && <ProductCopy />}
      </div>
      </ScrollArea>
    </StudioLayout>
    </ScrollSettings.Provider>
  );
}
