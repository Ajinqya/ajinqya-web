import { Count, Tag } from "./labels";
import { AvatarEditor, FilePickerEditor, ModalEditor, TextareaEditor } from "./profile-design";
import { PropertyActions } from "./studio-properties";
import { useState } from "react";
import { workbenchDirection, type Direction } from "@/lib/design-studio";
import type { ComponentName } from "./system-navigation";
import type { Theme } from "./appearance";
import { Button } from "./button";
import { LineTabsEditor, TabsEditor } from "./tabs-design";
import { SelectEditor } from "./select-design";
import { InputEditor } from "./input-design";
import { MenuEditor } from "./menu-design";
import { ToastEditor, KbdEditor } from "./notice-design";
import { SliderEditor, TooltipEditor } from "./controls-design";
import { SelectSettings } from "./select";
import { ColorPickerEditor } from "./color-picker-design";
import { ButtonEditor } from "./button-design";
import { AccordionEditor, NavigationItemEditor, ResizeHandleEditor, ScrollAreaEditor, SectionNavigationEditor } from "./navigation-design";
import { SidebarEditor } from "./sidebar-design";
import { ComposerEditor } from "./composer-design";
import { Tabs } from "./tabs";
import s from "./workspace.module.css";

const editors = {
  Count: () => <div className={s.buttonPreview}><span>Shots<Count value={2202} /></span></div>,
  Tag: () => <div className={s.buttonPreview}><Tag>Visual</Tag><Tag>Typeface</Tag></div>,
  Avatar: AvatarEditor, Modal: ModalEditor, "File picker": FilePickerEditor, Textarea: TextareaEditor,
  "Navigation item": NavigationItemEditor, "Resize handle": ResizeHandleEditor, "Scroll area": ScrollAreaEditor,
  Accordion: AccordionEditor, "Section navigation": SectionNavigationEditor,
  Button: ButtonEditor, Input: InputEditor, Select: SelectEditor, Menu: MenuEditor,
  Toast: ToastEditor, KBD: KbdEditor, Tooltip: TooltipEditor, Slider: SliderEditor, Sidebar: SidebarEditor,
  "Color Picker": ColorPickerEditor, Composer: ComposerEditor, Tabs: TabsEditor,
};

export function ComponentEditor({ theme, draft, change, component }: {
  component: ComponentName;
  theme: Theme; draft: Direction; change: (direction: Direction) => void;
}) {
  const { changes, stage } = theme;
  const [tabStyle, setTabStyle] = useState<"Segmented" | "Line">(() =>
    new URLSearchParams(location.search).get("tabStyle") === "line" ? "Line" : "Segmented",
  );
  function changeStyle(style: typeof tabStyle) {
    const url = new URL(location.href);
    if (style === "Line") url.searchParams.set("tabStyle", "line");
    else url.searchParams.delete("tabStyle");
    history.replaceState(history.state, "", url);
    setTabStyle(style);
  }
  const line = component === "Tabs" && tabStyle === "Line";
  const Editor = line ? LineTabsEditor : editors[component];
  const key = line ? "lineTabs" : ({
    Count:undefined, Tag:undefined, Avatar:"sidebarLayout", Modal:"button", "File picker":"button", Textarea:"input",
    "Navigation item": "navigationItem", "Resize handle": "resizeHandle", "Scroll area": "scrollArea",
    Accordion: "accordion", "Section navigation": "sectionNavigation",
    Button: "button", Input: "input", Select: "select", Menu: "menu", Tooltip: "tooltip", Toast: "toast", KBD: "kbd",
    "Color Picker": "colorPicker", Slider: "slider", Sidebar: "sidebar", Composer: "composer", Tabs: "tabs",
  } as const)[component];
  if (!key) return <Editor theme={theme} draft={draft} change={change} />;
  const initial = workbenchDirection.changes[key];
  const customised = !["Avatar","Modal","File picker","Textarea"].includes(component) && component !== "Sidebar" && component !== "Composer" &&
    JSON.stringify(changes[key]) !== JSON.stringify(initial);

  return (
    <SelectSettings.Provider value={theme.components}>
      {component === "Tabs" && <div className={s.buttonOptions}>
        <Tabs label="Tab style" options={["Segmented", "Line"] as const}
          value={tabStyle} change={changeStyle} />
      </div>}
      {customised && <PropertyActions>
        <Button size="sm" onClick={() => stage({
          ...changes, [key]: initial,
        })}>Reset {line ? "line tabs" : component === "KBD" ? component : component.toLowerCase()}</Button>
      </PropertyActions>}
      <Editor theme={theme} draft={draft} change={change} />
    </SelectSettings.Provider>
  );
}
