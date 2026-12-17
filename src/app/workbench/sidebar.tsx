import { WorkbenchIcon } from "@/components/ui/workbench-icon";
import { Icon } from "@/components/ui/icon";
import type { Theme } from "./appearance";
import { Tooltip } from "./controls";
import { Menu } from "./menu";
import s from "./workspace.module.css";

const destinations = ["Home", "Stream", "Library"] as const;
export type View = (typeof destinations)[number];

export function Sidebar({
  view,
  hash,
  collapsed,
  toggle,
  go,
  search,
  collections,
  collection,
  create,
  theme,
  onLogout,
}: {
  view: View;
  hash: string;
  collapsed: boolean;
  toggle: () => void;
  go: (view: View, collection?: string) => void;
  search: () => void;
  collections: string[];
  collection: string;
  create: () => void;
  theme: Theme;
  onLogout?: () => void;
}) {
  const tool = hash === "#design-system" || hash === "#appearance";
  return (
    <aside className={s.side}>
      <header>
        <strong>Workbench</strong>
        <Tooltip
          label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          side="right"
        >
          <button
            aria-expanded={!collapsed}
            aria-label="Toggle sidebar"
            onClick={toggle}
          >
            <WorkbenchIcon name="Sidebar" />
          </button>
        </Tooltip>
      </header>
      <nav aria-label="Workspace navigation">
        <Tooltip label={collapsed ? "Search" : undefined} side="right">
          <button
            aria-label="Search"
            aria-keyshortcuts="Meta+k Control+k"
            onClick={search}
          >
            <WorkbenchIcon name="Search" />
            <span>Search</span>
            <small aria-hidden="true">⌘ K</small>
          </button>
        </Tooltip>
        {destinations.map((key) => (
          <Tooltip key={key} label={collapsed ? key : undefined} side="right">
            <button
              aria-label={key}
              aria-current={
                !tool && view === key && !collection ? "page" : undefined
              }
              onClick={() => go(key)}
            >
              <WorkbenchIcon name={key} />
              <span>{key}</span>
            </button>
          </Tooltip>
        ))}
      </nav>
      <section className={s.collections} aria-label="Collections">
        <div>
          <span>Collections</span>
          <Tooltip label="New collection">
            <button aria-label="New collection" onClick={create}>
              <Icon name="plus" />
            </button>
          </Tooltip>
        </div>
        {collections.map((name) => (
          <button
            key={name}
            title={name}
            aria-current={!tool && collection === name ? "page" : undefined}
            onClick={() => go("Library", name)}
          >
            <WorkbenchIcon name="Collection" />
            <span>{name}</span>
          </button>
        ))}
      </section>
      <footer>
        <Tooltip label={collapsed ? "Design System" : undefined} side="right">
          <a
            href="#design-system"
            aria-label="Design System"
            aria-current={hash === "#design-system" ? "page" : undefined}
          >
            <WorkbenchIcon name="Lab" />
            <span>Design System</span>
          </a>
        </Tooltip>
        <Tooltip label={collapsed ? "Settings" : undefined} side="right">
          <a
            href="#appearance"
            aria-label="Settings"
            aria-current={hash === "#appearance" ? "page" : undefined}
          >
            <WorkbenchIcon name="Settings" />
            <span>Settings</span>
          </a>
        </Tooltip>
        <Menu
          label="Account"
          changes={theme.components}
          style={theme.style}
          trigger={
            <button aria-label="Account" className={s.account}>
              <b>AJ</b>
              <span>Ajinkya</span>
              <Icon name="chevrons-up-down" />
            </button>
          }
          actions={[
            {
              label: "ajinqya.com",
              icon: "External",
              run: () => window.open("/", "_blank", "noopener,noreferrer"),
            },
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
        />
      </footer>
    </aside>
  );
}
