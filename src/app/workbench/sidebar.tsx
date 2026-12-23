import { Fragment, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { objectName } from "@/lib/icon-drawings";
import { collectionDivider, sidebarDefaults, sidebarDividers, type SidebarBoundary } from "@/lib/workbench-foundations";
import type { WorkbenchTheme } from "./appearance";
import { FeatureCard } from "./changelog";
import type { Change } from "@/lib/changelog";
import { Button } from "./button";
import { Avatar, Divider, Kbd, searchShortcut, Tooltip } from "./controls";
import { isGlyph } from "./icon-picker";
import { Menu } from "./menu";
import type { useProfilePhoto } from "./profile-photo";
import s from "./workspace.module.css";
import { ScrollArea } from "./scroll-area";

const destinations = { Home: "home", Stream: "stream", Library: "library", Graph: "graph" } as const;
export type View = keyof typeof destinations;

export function Sidebar({
  view,
  feedback,
  luna,
  phoneControls,
  selectMessages,
  hash,
  collapsed,
  toggle,
  go,
  search,
  collections,
  collection,
  create,
  theme,
  sounds,
  photo,
  changes,
  onLogout,
  preview,
}: {
  view: View;
  feedback?:()=>void;
  luna?:()=>void;
  phoneControls?: ReactNode;
  selectMessages?: () => void;
  hash: string;
  collapsed: boolean;
  toggle: () => void;
  go: (view: View, collection?: string) => void;
  search?: () => void;
  collections: string[];
  collection: string;
  create?: () => void;
  theme: WorkbenchTheme;
  sounds?: { enabled: boolean; toggle: () => void };
  changes?: Change[] | null;
  photo?: ReturnType<typeof useProfilePhoto>;
  onLogout?: () => void;
  preview?: { mode: string; state: string; openDesign: () => void };
}) {
  const designActive = hash === "#design-system";
  const changelog = hash === "#changelog" || hash.startsWith("#changelog/");
  const taste = hash === "#taste";
  const profile = hash === "#profile";
  const archive = hash === "#archive";
  const tool = taste || archive || profile || designActive || changelog;
  const { sidebarLayout, sidebarOptions } = theme.components;
  const { leadingIcon, buttonIcon, toggleIcon } = { ...sidebarDefaults, ...sidebarLayout };
  const collapseIcon = isGlyph(sidebarOptions?.collapse) ? sidebarOptions.collapse : "Sidebar";
  const expandIcon = isGlyph(sidebarOptions?.expand) ? sidebarOptions.expand : "Sidebar";
  const morphPanel = objectName(collapseIcon) === "split-panel" && expandIcon === "open-panel";
  const toggleGlyph = collapsed && !morphPanel ? expandIcon : collapseIcon;
  const dividers = sidebarDividers(theme.components);
  const divider = (before: SidebarBoundary) =>
    dividers.includes(before) ? <Divider className={s.sidebarDivider} /> : null;
  const staticAction = preview ? { "aria-disabled": true, tabIndex: -1 } : {};
  const design = (
    <>
      <Icon name="Lab" size={leadingIcon} />
      <span>Design System</span>
    </>
  );
  const account = (
    <button ref={photo?.account} aria-label="Account" className={s.account}>
      <Avatar src={photo?.src} />
      {!phoneControls && <span>Ajinkya</span>}
      {!phoneControls && <span className={s.accountSettings}>
        <Icon name="chevrons-up-down" size={buttonIcon} />
      </span>}
    </button>
  );
  const accountMenu = (<Menu
          label="Account"
          changes={theme.components}
          style={theme.style}
          trigger={account}
          actions={[
            { label: "Profile", disabled: !!preview, run: () => { location.hash = "profile"; } },
            ...(luna ? [{label:"GPT-6 Luna",run:luna}] : []),
            ...(feedback ? [{label:"Give feedback",run:feedback}] : []),
            ...(photo?.actions ?? []),
            {
              label: "ajinqya.com",
              icon: "External",
              disabled: !!preview,
              run: () => window.open("/", "_blank", "noopener,noreferrer"),
            },
            ...(sounds ? [{
              label: sounds.enabled ? "Turn off UI sounds" : "Turn on UI sounds",
              run: sounds.toggle,
            }] : []),
            ...(onLogout
              ? [
                  {
                    label: "Sign out",
                    icon: "SignOut" as const,
                    separate: true,
                    run: onLogout,
                  },
                ]
              : []),
          ]}
        />);
  if (phoneControls) {
    const current = taste ? "Taste" : archive ? "Archive" : profile ? "Profile" : designActive ? "Design System" : changelog ? "Changelog" : view==="Home" ? "Home" : "Thoughts";
    return <header className={s.phoneBar}>
      <Menu label="Navigation" changes={theme.components} style={theme.style}
        trigger={<button aria-label={current + ", navigation"} className={s.phoneTitle}>{current}<Icon name="chevron-right" size={16}/></button>}
        actions={[
          {label:"Home",run:()=>go("Home")},{label:"Thoughts",run:()=>go("Stream")},
          {label:"Taste",run:()=>{location.hash="taste"}},
          ...(selectMessages ? [{label:"Select messages",separate:true,run:selectMessages}] : []),
          {label:"Archive",run:()=>{location.hash="archive"}},
          {label:"Profile",run:()=>{location.hash="profile"}},
          {label:"Changelog",separate:true,run:()=>{location.hash="changelog"}},
          {label:"Design System",run:()=>{location.hash="design-system"}},
        ]} />
      {!tool && phoneControls}
      <button aria-label="Search" onClick={search}><Icon name="Search" size={20}/></button>
      {accountMenu}
    </header>;
  }
  return (
    <aside className={s.side} data-compact={collapsed || undefined}
      aria-label={preview ? preview.mode + " sidebar preview" : undefined}>
      <ScrollArea className={s.sideScroll}>
      <header>
        <strong>Workbench</strong>
        <Tooltip
          label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          side="right"
        >
          <Button
            className={s.sidebarToggle}
            variant="ghost"
            aria-expanded={!collapsed}
            aria-label="Toggle sidebar"
            onClick={toggle}
            leading={<Icon name={toggleGlyph} size={toggleIcon} className={morphPanel ? s.panelMorph : undefined} />}
          />
        </Tooltip>
      </header>
      {divider("search")}
      <nav aria-label="Workspace navigation">
        <Tooltip label="Search" shortcut={searchShortcut} enabled={collapsed} side="right">
          <button
            aria-label="Search"
            data-search={sidebarOptions?.search ?? "Row"}
            {...staticAction}
            aria-keyshortcuts={preview ? undefined : "Meta+k Control+k"}
            onClick={search}
          >
            <Icon name="Search" size={leadingIcon} />
            <span>Search</span>
            <Kbd>{searchShortcut}</Kbd>
          </button>
        </Tooltip>
        {(Object.keys(destinations) as View[]).filter(key=>preview || key==="Home" || key==="Stream").map((key) => (
          <Fragment key={key}>
            {key !== "Graph" && divider(destinations[key])}
            <Tooltip label={!preview && key==="Stream"?"Thoughts":key} enabled={collapsed} side="right">
              <button
                aria-label={!preview && key==="Stream"?"Thoughts":key}
                data-state={key === "Stream" ? preview?.state : undefined}
                aria-current={
                  !tool && (view === key || (!preview && key==="Stream" && view!=="Home")) && (!preview || !collection || collapsed) ? "page" : undefined
                }
                onClick={() => go(key)}
              >
                {key === "Graph" ? (
                  <svg aria-hidden="true" width={leadingIcon} height={leadingIcon} viewBox="0 0 20 20" fill="none" stroke="currentColor">
                    <path d="M6 6l7 3M6 14l7-3M5 7v6"/>
                    <circle cx="5" cy="5" r="2"/><circle cx="5" cy="15" r="2"/><circle cx="15" cy="10" r="2.5"/>
                  </svg>
                ) : <Icon name={key} size={leadingIcon} />}
                <span>{!preview && key==="Stream"?"Thoughts":key}</span>
              </button>
            </Tooltip>
          </Fragment>
        ))}
        <Tooltip label="Taste" enabled={collapsed} side="right">
          <a href="#taste" aria-label="Taste" aria-current={taste ? "page" : undefined}>
            <Icon name="tongue" size={leadingIcon} />
            <span>Taste</span>
          </a>
        </Tooltip>
      </nav>
      {preview && <section className={s.collectionReveal} aria-label="Collections" inert={collapsed}>
        <div className={s.collections}>
          {divider("collections")}
          <div>
            <span>Collections</span>
            <Tooltip label="New collection">
              <Button size="sm" aria-label="New collection" onClick={create} {...staticAction}
                leading={<Icon name="plus" size={buttonIcon} />} />
            </Tooltip>
          </div>
          {collections.map((name, index) => (
            <Fragment key={name}>
              {collectionDivider(index, dividers) && <Divider className={s.sidebarDivider} />}
              <button
                title={name}
                aria-current={!tool && !collapsed && collection === name ? "page" : undefined}
                onClick={() => go("Library", name)}
              >
                <Icon name="Collection" size={leadingIcon} />
                <span>{name}</span>
              </button>
            </Fragment>
          ))}
        </div>
      </section>}
      {changes && <FeatureCard entries={changes} collapsed={collapsed || changelog} />}
      </ScrollArea>
      <footer>
        {divider("design")}
        {!preview && <Tooltip label="Archive" enabled={collapsed} side="right">
          <a href="#archive" aria-label="Archive" aria-current={archive ? "page" : undefined}>
            <Icon name="archive-box" size={leadingIcon} />
            <span>Archive</span>
          </a>
        </Tooltip>}
        <Tooltip label="Changelog" enabled={collapsed} side="right">
          <a href="#changelog" aria-label="Changelog" aria-current={changelog ? "page" : undefined}
            {...staticAction} onClick={preview ? event => event.preventDefault() : undefined}>
            <Icon name="stacked-sheets" size={leadingIcon} />
            <span>Changelog</span>
          </a>
        </Tooltip>
        <Tooltip label="Design System" enabled={collapsed} side="right">
          {preview ? (
            <button aria-label="Design System" aria-current={designActive ? "page" : undefined} onClick={preview.openDesign}>
              {design}
            </button>
          ) : (
            <a href="#design-system" aria-label="Design System" aria-current={designActive ? "page" : undefined}>
              {design}
            </a>
          )}
        </Tooltip>
        {divider("account")}
        {accountMenu}
      </footer>
    </aside>
  );
}
