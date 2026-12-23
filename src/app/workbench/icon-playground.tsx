import { CopyDecisions, Properties, useProperties } from "./studio-properties";
import { useEffect, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import {
  aliases, drawing, iconNames, type DrawingName,
} from "@/lib/icon-drawings";
import type { Theme } from "./appearance";
import { Button } from "./button";
import { Input } from "./input";
import { SingleSelect } from "./select";
import { Tabs } from "./tabs";
import { Tooltip } from "./controls";
import { useToast } from "./toast";
import { IconEditor } from "./icon-editor";
import s from "./icon-playground.module.css";

type Note = {
  id: string;
  icon: DrawingName;
  text: string;
  size: number;
  mode: "light" | "dark";
  created: string;
  resolved: boolean;
};

const key = "workbench:icon-notes:v1";
const uses: Partial<Record<DrawingName, string>> = {
  "speech-bubble": "stream thoughts discord chat",
  "connected-circles": "graph connections network",
  "six-dots": "grip drag move reorder block",
  tongue: "taste mouth",
  "stacked-sheets": "linear layers",
  paperclip: "attach attachment",
  microphone: "dictate mic voice",
  "letters-aa": "formatting typography",
  "letter-b": "bold",
  "letter-i": "italic",
  "letter-u": "underline",
  "letter-h": "heading",
  "arrow-up": "send",
  "arrow-turn-left": "reply undo",
  "chain-link": "url",
  "circle-check": "success",
  "circle-exclamation": "alert error",
  "trash-can": "delete remove",
  ellipsis: "more menu",
  clock: "time save draft",
  swatches: "design system palette",
  envelope: "mail",
};

function matches(name: DrawingName, query: string) {
  const terms = Object.entries(aliases).filter(([, target]) => target === name);
  return [name, uses[name], ...terms.map(([alias]) => alias)]
    .join(" ").replaceAll("-", " ").toLowerCase()
    .includes(query.trim().toLowerCase().replaceAll("-", " "));
}

function readNotes(): Note[] | null {
  try {
    const notes = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(notes) && notes.every(n =>
      n && typeof n.id === "string" && typeof n.icon === "string" &&
      typeof n.text === "string" && typeof n.resolved === "boolean" &&
      typeof n.size === "number" && typeof n.created === "string" &&
      (n.mode === "light" || n.mode === "dark")
    ) ? notes : null;
  } catch {
    return null;
  }
}

function exportNotes(notes: Note[]) {
  const link = document.createElement("a");
  link.download = "workbench-icon-notes.json";
  link.href = URL.createObjectURL(new Blob([JSON.stringify(notes, null, 2)], {
    type: "application/json",
  }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// Saving the shared drawing data can trigger a full development reload.
const reviewKey = "workbench:icon-review";
function resumeReview(): { name: DrawingName; size: number; mode: Note["mode"] } | null {
  try {
    const last = JSON.parse(sessionStorage.getItem(reviewKey) ?? "null");
    if (last && iconNames.includes(last.name) && [14, 16, 18, 20].includes(last.size)
      && (last.mode === "light" || last.mode === "dark")) return last;
  } catch {}
  return null;
}

export function IconPlayground({ theme }: { theme: Theme }) {
  const { show } = useProperties();
  const [last] = useState(resumeReview);
  const [selection, select] = useState<DrawingName>(last?.name ?? "paperclip");
  const [size, resize] = useState(last?.size ?? 20);
  const [editing, edit] = useState(false);
  const [mode, setMode] = useState<Note["mode"]>(last?.mode ?? (theme.dark ? "dark" : "light"));
  const [query, search] = useState("");
  const [filter, setFilter] = useState("All");
  const [drafts, setDrafts] = useState<Partial<Record<DrawingName, string>>>({});
  const [saved, setSaved] = useState(readNotes);
  const { notify, toast } = useToast(theme.components);
  const notes = saved ?? [];
  const matching = iconNames.filter(icon => matches(icon, query));
  const visible = matching.filter(icon =>
    filter === "All" || notes.some(n =>
      n.icon === icon && (filter === "With notes" || !n.resolved)
    ));
  const name = visible.includes(selection) ? selection : visible[0] ?? selection;
  const current = notes.filter(n => n.icon === name);
  const draft = drafts[name] ?? "";
  const { path, grid } = drawing(name, size);
  const colors = theme.pair[mode];
  const specimen = { ...colors, colorScheme: mode } as CSSProperties;

  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === null || e.key === key) setSaved(readNotes());
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function save(change: (all: Note[]) => Note[]) {
    const all = readNotes();
    if (!all) {
      setSaved(null);
      return false;
    }
    const next = change(all);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setSaved(next);
      return true;
    } catch {
      notify("Couldn’t save the note. Check browser storage.", "error");
      return false;
    }
  }

  function addNote() {
    if (!draft.trim()) return;
    const entry = {
      icon: name, id: crypto.randomUUID(), text: draft.trim(),
      size, mode, created: new Date().toISOString(), resolved: false,
    };
    if (save(all => [entry, ...all])) {
      setDrafts({ ...drafts, [name]: "" });
      notify("Note saved for " + name);
    }
  }

  return (
    <section className={s.lab} aria-label="Icon playground">
      <div className={s.head}>
        <h1>Icons</h1>
        {notes.length > 0 && <Button variant="outline" size="sm" onClick={() => exportNotes(notes)}
          leading={<Icon name="download" size={14} />}>Export notes ({notes.length})</Button>}
      </div>
      <div className={s.bar}>
        <Input changes={theme.components} aria-label="Search icons" placeholder="Search by shape or use"
          value={query} onChange={e => search(e.target.value)} />
        {(notes.length > 0 || filter !== "All") && <SingleSelect label="Filter icon feedback"
          options={["All", "With notes", "Open notes"]} value={filter} change={setFilter} />}
        <Tabs label="Icon preview" options={["Light", "Dark"] as const}
          value={mode === "light" ? "Light" : "Dark"} change={v => setMode(v === "Light" ? "light" : "dark")} />
      </div>
      <div className={s.layout}>
        <div>
          <p className={s.meta}>{visible.length} of {iconNames.length} icons · {size}px</p>
          <div className={s.grid} style={specimen} role="group" aria-label="Icon library">
            {visible.map(icon => {
              const count = notes.filter(n => n.icon === icon && !n.resolved).length;
              return (
                <button key={icon} title={icon} aria-pressed={name === icon}
                  onClick={() => { select(icon); show(); }}>
                  <Icon name={icon} size={size} />
                  <span>{icon}</span>
                  {count > 0 && <small aria-label={count + " open notes"}>{count}</small>}
                </button>
              );
            })}
            {!visible.length && (
              <p className="text-pretty" role="status">
                {!matching.length
                  ? `Couldn't find "${query.trim()}". Try a different name`
                  : filter === "Open notes"
                    ? "No open notes for these icons. Choose All to see every match"
                    : "No notes for these icons. Choose All to see every match"}
              </p>
            )}
          </div>
        </div>
        <CopyDecisions read={() => ({ icon: name, size, mode, path, grid })} />
        <Properties>
          <div className={s.lab}>
          <aside hidden={!visible.length} className={s.review} aria-label="Review icon">
            <div className={s.head}>
              <h2>{name}</h2>
              {process.env.NODE_ENV === "development" && (
                <Button size="sm" onClick={() => edit(true)}>Edit paths</Button>
              )}
              <Tooltip label="Copy icon name">
                <Button size="sm" aria-label="Copy icon name" leading={<Icon name="copy" size={14} />} onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(name);
                    notify("Copied " + name);
                  } catch {
                    notify("Couldn’t copy the icon name.", "error");
                  }
                }} />
              </Tooltip>
            </div>
            <div className={s.specimen} style={specimen}>
              <svg aria-hidden="true" width="100" height="100" viewBox={`0 0 ${grid} ${grid}`}
                fill="none" stroke="currentColor" strokeWidth={grid / size}
                strokeLinecap="round" strokeLinejoin="round">
                <path d={path} />
              </svg>
              <div className={s.strip}>
                {[14, 16, 18, 20].map(px => (
                  <button key={px} aria-label={"Inspect at " + px + "px"}
                    onClick={() => resize(px)} aria-pressed={size === px}>
                    <Icon name={name} size={px} />{px}
                  </button>
                ))}
              </div>
            </div>
            <form onSubmit={e => { e.preventDefault(); addNote(); }}>
              <label htmlFor="icon-note">Feedback · {size}px · {mode}</label>
              <textarea id="icon-note" rows={3} value={draft}
                placeholder="What looks off, and why?"
                onChange={e => setDrafts({ ...drafts, [name]: e.target.value })}
                onKeyDown={e => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    addNote();
                  }
                }} />
              <div className={s.head}>
                <span>Saved in this browser</span>
                <Button type="submit" variant="solid" disabled={!saved || !draft.trim()}>Add note</Button>
              </div>
            </form>
            {!saved && <p role="alert">Can’t read local notes. Check browser storage before adding more.</p>}
            {current.map(note => (
              <article key={note.id}>
                <div className={s.head}>
                  <Button size="sm" title="Preview this size and theme" onClick={() => {
                    resize(note.size);
                    setMode(note.mode);
                  }}>{note.size}px · {note.mode} · {new Date(note.created).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</Button>
                  <Button size="sm" onClick={() => save(all => all.map(n =>
                    n.id === note.id ? { ...n, resolved: !n.resolved } : n
                  ))}>{note.resolved ? "Reopen" : "Resolve"}</Button>
                </div>
                <p>{note.text}</p>
              </article>
            ))}
          </aside>
          </div>
        </Properties>
      </div>
      {editing && <IconEditor name={name} size={size} theme={theme} mode={mode}
        note={current.find(n => !n.resolved && n.size === size)?.text}
        close={applied => {
          edit(false);
          if (!applied) return;
          select(name);
          try {
            sessionStorage.setItem(reviewKey, JSON.stringify({ name, size, mode }));
          } catch {}
          notify(`Applied ${name} at ${size}px`);
        }} />}
      {toast}
    </section>
  );
}
