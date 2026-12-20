import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/icon";
import { sectionDefaults } from "@/lib/workbench-foundations";
import type { DecisionEditor, DecisionScope } from "@/lib/studio-decisions";
import { ScrollArea } from "./scroll-area";
import { SingleSelect } from "./select";
import { Button } from "./button";
import { Tooltip } from "./controls";
import s from "./workspace.module.css";

const Panel = createContext<{
  body: HTMLElement | null;
  actions: HTMLElement | null;
  footer: HTMLElement | null;
  id: string;
  show: () => void;
} | null>(null);

export function useProperties() {
  const panel = useContext(Panel);
  if (!panel) throw Error("Missing Studio layout");
  return panel;
}

export function Properties({ children }: { children: ReactNode }) {
  const { body } = useProperties();
  return body && createPortal(children, body);
}

export function PropertyActions({ children }: { children: ReactNode }) {
  const { actions } = useProperties();
  return actions && createPortal(children, actions);
}

export function PropertyGroup({ label, children, defaultOpen, onOpen }: {
  label: string;
  children: ReactNode;
  defaultOpen?: boolean;
  onOpen?: (label: string) => void;
}) {
  return (
    <details open={defaultOpen} onToggle={event => {
      if (event.currentTarget.open) onOpen?.(label);
    }}>
      <summary>{label}<Icon name="chevron-right" size={14} /></summary>
      {children}
    </details>
  );
}

export function PropertyGroups({ labels, children, onOpen }: {
  labels: readonly string[];
  children: (label: string, index: number) => ReactNode;
  onOpen?: (label: string) => void;
}) {
  return <div className={s.propertyGroups}>
    {labels.map((label, index) => (
      <PropertyGroup key={label} label={label} defaultOpen={index === 0} onOpen={onOpen}>
        {children(label, index)}
      </PropertyGroup>
    ))}
  </div>;
}

export function CopyDecisions({ editor, read }: {
  editor?: DecisionEditor;
  read: (scope: DecisionScope, changesOnly: boolean) => unknown;
}) {
  const [scope, select] = useState<DecisionScope>(editor ?? "All");
  const [changesOnly, filter] = useState(true);
  const { footer } = useProperties();
  const [message, report] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => report(""), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  async function copy() {
    try {
      const payload = read(scope, changesOnly);
      if (payload === undefined) {
        report("No changes to copy. Turn off Changes only to copy the current settings.");
        return;
      }
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      report("Decisions copied. Paste them into the chat for review.");
    } catch {
      report("Couldn’t copy. Check clipboard access and try again.");
    }
  }
  return footer && createPortal(<>
    {message && <small role="status">{message}</small>}
    {editor && <div className={s.copyScope}>
      <SingleSelect label="Copy scope" size="md" value={scope} options={[editor, "Global", "All"] as const}
        change={value => { select(value); report(""); }} />
      <label>
        <input type="checkbox" checked={changesOnly}
          onChange={event => { filter(event.target.checked); report(""); }} />
        Changes only
      </label>
    </div>}
    <Button size="lg" variant="solid" leading={<Icon name="copy" size={20} />} onClick={copy}>Copy decisions</Button>
  </>, footer);
}

const compact = "(max-width: 1199px)";
function subscribe(update: () => void) {
  const viewport = matchMedia(compact);
  viewport.addEventListener("change", update);
  return () => viewport.removeEventListener("change", update);
}

export function StudioLayout({ destination, sidebarWidth = sectionDefaults.width, children }: {
  destination: string;
  sidebarWidth?: number;
  children: ReactNode;
}) {
  const id = useId();
  const drawer = useSyncExternalStore(subscribe, () => matchMedia(compact).matches, () => false);
  const [hidden, hide] = useState(false);
  const [expanded, expand] = useState(false);
  const fields = useRef<HTMLDivElement>(null);
  const [body, setBody] = useState<HTMLDivElement | null>(null);
  const [actions, setActions] = useState<HTMLDivElement | null>(null);
  const [footer, setFooter] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    fields.current?.scrollTo(0, 0);
  }, [body, destination]);
  const toggle = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const visible = drawer ? expanded : !hidden;
  function show() {
    if (drawer) {
      expand(true);
      requestAnimationFrame(() => closeButton.current?.focus());
    } else hide(false);
  }
  function close() {
    if (drawer) expand(false);
    else hide(true);
    toggle.current?.focus();
  }
  return (
    <Panel.Provider value={{ body, actions, footer, id, show }}>
      <header className={s.top}>
        <span>Design System</span>
        <button type="button" ref={toggle} aria-expanded={visible} aria-controls={id}
          onClick={visible ? close : show}>
          <Icon name="Settings" size={16} />Properties
        </button>
        <Tooltip label="Back to workspace">
          <a href="#" aria-label="Back to workspace"><Icon name="x" size={16} /></a>
        </Tooltip>
      </header>
      <div className={s.system} style={{ "--studio-sidebar-width": `${sidebarWidth}px` } as CSSProperties}
        data-panel={visible && !drawer || undefined}
        onKeyDown={event => {
          // Portal events follow the React tree, so handle both fields and panel buttons here.
          if (event.key === "Escape" && !event.defaultPrevented &&
            document.getElementById(id)?.contains(event.target as Node)) close();
        }}>
        <div className={s.studioPages} inert={drawer && visible}>{children}</div>
        {drawer && visible && <div className={s.drawerShade} onClick={close} />}
        <aside id={id} className={s.properties} hidden={!visible} aria-label="Properties">
          <header>
            <h2>Tune properties</h2>
            <div ref={setActions} />
            <button type="button" ref={closeButton} aria-label="Hide properties" onClick={close}>
              <Icon name="x" size={16} />
            </button>
          </header>
          <ScrollArea viewport={fields}><div className={s.propertyFields} ref={setBody} /></ScrollArea>
          <footer ref={setFooter} />
        </aside>
      </div>
    </Panel.Provider>
  );
}
