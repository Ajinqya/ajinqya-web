"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon as Icon } from "@hugeicons/react";
import {
  Archive01Icon,
  Bookmark01Icon,
  Note01Icon,
  ArrowUp02Icon,
  ArrowUpRight01Icon,
  Cancel01Icon,
  Delete02Icon,
  Flag01Icon,
  Link01Icon,
  PencilEdit02Icon,
  DiscordIcon,
  Mail01Icon,
  Layers01Icon,
  ArrowRight01Icon,
  Attachment01Icon,
  Clock01Icon,
} from "@hugeicons/core-free-icons";
import { WorkbenchIcon } from "@/components/ui/workbench-icon";
import {
  changeEntry,
  upload,
  local,
  removeFiles,
  type Entry,
  type EntryMeta,
  type Attachment,
} from "./store";
import { useSyncExternalStore } from "react";
import { LabControls } from "@/components/lab-controls";
import { roleIds } from "@/lib/workbench-foundations";
import { spaces, SpaceTabs, TabRules } from "./tabs";
import { Button, ButtonRules } from "./button";
import { SidebarRules } from "./sidebar-design";
import { ComposerRules } from "./composer-design";
import { ThemeList, useAppearance } from "./appearance";
import { Media, Preview } from "./media";
import s from "./workspace.module.css";

const SystemTool = dynamic(() => import("./system-tool"), { ssr: false });
function listenHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

const Editor = dynamic(() => import("./editor").then((m) => m.Editor), {
  ssr: false,
});
const nav = [
  "Home",
  "Search",
  "Captures",
  "Queue",
  "Notes",
  "Drafts",
  "Attention",
] as const;
type View = (typeof nav)[number];

type Space = (typeof spaces)[number];
const urlOf = (item: Entry) => item.body.match(/https?:\/\/[^\s]+/i)?.[0];
const spaceOf = (meta?: EntryMeta) => (meta?.work ? "Clueso" : "Personal");
function matches(item: Entry, view: View) {
  switch (view) {
    case "Attention":
      return item.meta?.attention;
    case "Queue":
      return item.meta?.queued;
    case "Drafts":
      return item.meta?.draft;
    case "Notes":
      return item.kind === "note" && !item.meta?.draft;
    case "Captures":
      return item.kind === "inbox";
    default:
      return true;
  }
}
function glyph(item: Entry) {
  switch (item.meta?.source) {
    case "Discord":
      return DiscordIcon;
    case "Mail":
      return Mail01Icon;
    case "Linear":
      return Layers01Icon;
  }
  return item.meta?.draft
    ? PencilEdit02Icon
    : item.kind === "note"
      ? Note01Icon
      : urlOf(item)
        ? Link01Icon
        : item.meta?.files?.length
          ? Attachment01Icon
          : Archive01Icon;
}

function EntryPreview({
  item,
  close,
  edit,
}: {
  item: Entry;
  close: () => void;
  edit: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const files = item.meta?.files ?? [];
  const label = item.meta?.draft
    ? "Draft"
    : item.kind === "note"
      ? "Note"
      : "Capture";
  return (
    <dialog
      ref={dialog}
      className={s.reader}
      aria-label={label + " preview"}
      onCancel={close}
    >
      <header>
        <small>
          {label} · {spaceOf(item.meta)}
        </small>
        <button
          aria-label="Close preview"
          title="Close preview"
          onClick={close}
        >
          <Icon icon={Cancel01Icon} />
        </button>
        <Button
          variant="soft"
          size="sm"
          leading={<Icon icon={PencilEdit02Icon} />}
          onClick={edit}
        >
          Edit
        </Button>
      </header>
      <article>
        {item.meta?.doc ? (
          <Editor body={item.body} doc={item.meta.doc} />
        ) : (
          item.body !== files.map((file) => file.name).join("\n") && (
            <p>
              {item.body.split(/(https?:\/\/\S+)/gi).map((part, index) =>
                index % 2 ? (
                  <a key={index} href={part} target="_blank" rel="noreferrer">
                    {part}
                  </a>
                ) : (
                  part
                ),
              )}
            </p>
          )
        )}
        {files.map((file) => (
          <Preview key={file.path} file={file} />
        ))}
      </article>
    </dialog>
  );
}

export function Desk({
  initial,
  demo = false,
  onLogout,
}: {
  initial: Entry[];
  demo?: boolean;
  onLogout?: () => void;
}) {
  const hash = useSyncExternalStore(
    listenHash,
    () => location.hash,
    () => "",
  );
  const theme = useAppearance(hash === "#design-system");
  const tool = hash === "#design-system" || hash === "#appearance";
  const [items, setItems] = useState(initial);
  const [space, setSpace] = useState<Space>("All");
  const [collapsed, setCollapsed] = useState(false);
  const [view, setView] = useState<View>("Home");
  const [editing, setEditing] = useState<Entry | null>(null);
  const [reading, setReading] = useState<Entry | null>(null);
  const [body, setBody] = useState("");
  const [meta, setMeta] = useState<EntryMeta>({});
  const [files, setFiles] = useState<File[]>([]);
  const [recording, setRecording] = useState(false);
  const [note, setNote] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [epoch, setEpoch] = useState(0);
  const recoveryKey = demo ? "workbench:demo-recovery" : "workbench:recovery";
  const [recovery, setRecovery] = useState("");
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(recoveryKey);
      if (saved) requestAnimationFrame(() => setRecovery(saved));
    } catch {}
  }, [recoveryKey]);
  const composer = useRef<HTMLTextAreaElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const dirty =
    body !== (editing?.body ?? "") ||
    files.length > 0 ||
    recording ||
    (editing
      ? JSON.stringify(meta) !== JSON.stringify(editing.meta ?? {})
      : !!meta.doc);
  const scoped = items
    .filter((i) => space === "All" || space === spaceOf(i.meta))
    .sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated));
  const target = meta.work ?? space === "Clueso";
  const search = view === "Search";
  useEffect(() => {
    if (recovery || !dirty) return;
    try {
      if (body.trim())
        sessionStorage.setItem(
          recoveryKey,
          JSON.stringify({ body, note, doc: meta.doc, work: target }),
        );
      else sessionStorage.removeItem(recoveryKey);
    } catch {}
  }, [dirty, recovery, recoveryKey, body, note, meta.doc, target]);
  function clearRecovery() {
    try {
      sessionStorage.removeItem(recoveryKey);
    } catch {}
    setRecovery("");
  }
  function restore() {
    if (!mayLeave()) return;
    try {
      const saved = JSON.parse(recovery);
      reset(null, saved.note);
      setSpace("All");
      setView("Home");
      setBody(saved.body);
      setMeta({ doc: saved.doc, work: saved.work });
    } catch {
      setStatus("Couldn’t restore text.");
    }
    clearRecovery();
  }
  const hasContent = !!(body.trim() || files.length || meta.files?.length);
  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function reset(item: Entry | null = null, rich = false) {
    if (!recovery) clearRecovery();
    setEditing(item);
    setBody(item?.body ?? "");
    setMeta(item?.meta ?? {});
    setFiles([]);
    setNote(rich || item?.kind === "note");
    setStatus("");
    setEpoch((v) => v + 1);
  }
  function mayLeave() {
    return (
      !busy && !recording && (!dirty || confirm("Discard unsaved changes?"))
    );
  }
  function go(next: View, nextSpace = space) {
    if (!mayLeave()) return;
    if (tool) location.hash = "";
    reset(null, next === "Notes" || next === "Drafts");
    setQuery("");
    setSpace(nextSpace);
    setView(next);
    scroll.current?.scrollTo(0, 0);
    if (next === "Search")
      requestAnimationFrame(() => composer.current?.focus());
  }
  function edit(item: Entry) {
    if (editing?.id === item.id) {
      setReading(null);
      return;
    }
    if (!mayLeave()) return;
    setReading(null);
    if (search) setView("Home");
    reset(item);
    requestAnimationFrame(() => composer.current?.focus());
  }
  async function persist(entry: Entry, remove = false) {
    if (!demo) await changeEntry(entry, remove);
    setItems((prev) => [
      ...(remove ? [] : [entry]),
      ...prev.filter((i) => i.id !== entry.id),
    ]);
  }
  function failure(error: unknown) {
    const message = error instanceof Error ? error.message : "";
    setStatus(
      /^(This entry|Update Workbench)/.test(message)
        ? message
        : "Couldn’t save. Check your connection and Workbench storage setup.",
    );
  }
  async function mark(item: Entry, key: "attention" | "queued") {
    if (busy || editing?.id === item.id) return;
    setBusy(true);
    try {
      await persist({
        ...item,
        revision: item.revision + 1,
        meta: { ...item.meta, [key]: !item.meta?.[key] },
      });
      setStatus("");
    } catch (e) {
      failure(e);
    } finally {
      setBusy(false);
    }
  }
  async function save(draft = false, remove = false) {
    if (busy || recording || (!hasContent && !remove)) return;
    if (remove && !confirm("Delete this entry and its attachments?")) return;
    setBusy(true);
    setStatus("");
    const uploaded: Attachment[] = [];
    try {
      if (!remove)
        for (const file of files) {
          uploaded.push(
            demo
              ? {
                  name: file.name,
                  type: file.type,
                  path: URL.createObjectURL(file),
                }
              : await upload(file),
          );
        }
      const kept = [...(meta.files ?? []), ...uploaded];
      const next: Entry = {
        id: editing?.id ?? crypto.randomUUID(),
        kind: note ? "note" : "inbox",
        body: body.trim() ? body : kept.map((f) => f.name).join("\n"),
        updated: new Date().toISOString(),
        revision: (editing?.revision ?? 0) + 1,
        meta: { ...meta, files: kept, work: target, draft },
      };
      await persist(next, remove);
      const discarded =
        editing?.meta?.files?.filter((f) => remove || !kept.includes(f)) ?? [];
      const nextView = draft ? "Drafts" : note ? "Notes" : "Captures";
      const destination = view === "Home" || remove ? view : nextView;
      reset(null, destination === "Notes" || destination === "Drafts");
      setView(destination);
      if (space !== "All" && !remove) setSpace(spaceOf(next.meta));
      setStatus(
        remove
          ? "Deleted"
          : draft
            ? "Draft saved"
            : note
              ? "Note saved"
              : "Captured",
      );
      if (demo) discarded.forEach((f) => URL.revokeObjectURL(f.path));
      else
        await removeFiles(discarded).catch(() =>
          setStatus("Entry updated. Some files couldn’t be removed."),
        );
    } catch (error) {
      if (demo) uploaded.forEach((f) => URL.revokeObjectURL(f.path));
      else await removeFiles(uploaded).catch(() => {});
      failure(error);
    } finally {
      setBusy(false);
    }
  }
  function attach(batch: File[]) {
    if (batch.some((f) => !f.size || f.size > 20 * 1024 * 1024)) {
      setStatus("Choose non-empty files up to 20 MB each.");
      return;
    }
    setFiles((prev) => [...prev, ...batch]);
    setStatus("");
  }
  function section(label: string, rows: Entry[], more?: View) {
    return (
      <section className={s.section} key={label}>
        <h2>
          {label}
          <small>{rows.length}</small>
          {more && rows.length > 3 && (
            <Button
              size="sm"
              trailing={<Icon icon={ArrowRight01Icon} />}
              onClick={() => go(more)}
            >
              View all
            </Button>
          )}
        </h2>
        {!rows.length && (
          <p>
            {search
              ? "No matches."
              : label === "Needs attention"
                ? "Nothing needs your attention."
                : label === "Up next"
                  ? "Your queue is clear."
                  : label === "Resume"
                    ? "No recent notes or captures."
                    : "Nothing here yet."}
          </p>
        )}
        {(more ? rows.slice(0, 3) : rows).map((i) => {
          const link = urlOf(i);
          const flag = i.meta?.attention
            ? "Clear attention"
            : "Flag for attention";
          const bookmark = i.meta?.queued
            ? "Remove from queue"
            : "Add to queue";
          const when = new Date(i.updated);
          return (
            <div
              className={s.item}
              key={i.id}
              data-selected={editing?.id === i.id}
            >
              <button
                className={s.open}
                disabled={busy || recording}
                onClick={() => setReading(i)}
              >
                <Icon icon={glyph(i)} />
                <span>{i.body.trim().split("\n")[0]}</span>
                <small>
                  {i.meta?.source ??
                    (i.meta?.draft
                      ? "Draft"
                      : i.kind === "note"
                        ? "Note"
                        : "Capture")}
                </small>
                <time
                  suppressHydrationWarning
                  title={when.toLocaleString("en-GB")}
                >
                  {when.toDateString() === new Date().toDateString()
                    ? when.toLocaleTimeString("en-GB", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : when.toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                      })}
                </time>
              </button>
              {link && (
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  title="Open link"
                  aria-label="Open link"
                >
                  <Icon icon={ArrowUpRight01Icon} />
                </a>
              )}
              <button
                title={flag}
                aria-label={flag}
                aria-pressed={!!i.meta?.attention}
                disabled={busy || editing?.id === i.id}
                onClick={() => mark(i, "attention")}
              >
                <Icon icon={Flag01Icon} />
              </button>
              <button
                title={bookmark}
                aria-label={bookmark}
                aria-pressed={!!i.meta?.queued}
                disabled={busy || editing?.id === i.id}
                onClick={() => mark(i, "queued")}
              >
                <Icon icon={Bookmark01Icon} />
              </button>
            </div>
          );
        })}
      </section>
    );
  }
  const results = scoped.filter(
    (i) =>
      matches(i, view) &&
      (!search ||
        [i.body, ...(i.meta?.files ?? []).map((f) => f.name)]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  );
  return (
    <main className={s.shell} data-collapsed={collapsed} style={theme.style}>
      {process.env.NODE_ENV === "development" && (
        <div className={s.inspector}>
          <LabControls title="Inspect appearance" startLeft={false}>
            {roleIds.map((role) => (
              <div key={role} className={s.token}>
                <span style={{ background: "var(--" + role + ")" }} />
                {role}
              </div>
            ))}
          </LabControls>
        </div>
      )}
      <ButtonRules changes={theme.components} />
      <TabRules changes={theme.components} />
      <SidebarRules changes={theme.components} />
      <ComposerRules changes={theme.components} />
      <aside className={s.side}>
        <header>
          <strong>Workbench</strong>
          <button
            aria-expanded={!collapsed}
            aria-label="Toggle sidebar"
            title="Toggle sidebar"
            onClick={() => setCollapsed(!collapsed)}
          >
            <WorkbenchIcon name="Sidebar" />
          </button>
        </header>
        <nav>
          {nav.map((key) => (
            <button
              key={key}
              title={key}
              aria-label={key}
              aria-current={!tool && view === key ? "page" : undefined}
              onClick={() => go(key)}
            >
              <WorkbenchIcon name={key} />
              <span>{key}</span>
              {key !== "Home" && key !== "Search" && (
                <small>
                  {scoped.filter((i) => matches(i, key)).length || ""}
                </small>
              )}
            </button>
          ))}
          <a
            href="#design-system"
            title="Design System"
            aria-label="Design System"
            aria-current={hash === "#design-system" ? "page" : undefined}
          >
            <WorkbenchIcon name="Lab" />
            <span>Design System</span>
          </a>
          <a
            href="#appearance"
            title="Settings"
            aria-label="Settings"
            aria-current={hash === "#appearance" ? "page" : undefined}
          >
            <WorkbenchIcon name="Settings" />
            <span>Settings</span>
          </a>
        </nav>
        <footer>
          <Link href="/" title="ajinqya.com">
            <WorkbenchIcon name="External" />
            <span>ajinqya.com</span>
          </Link>
          {onLogout && (
            <button title="Sign out" onClick={onLogout}>
              <WorkbenchIcon name="SignOut" />
              <span>Sign out</span>
            </button>
          )}
        </footer>
      </aside>
      {tool && (
        <div className={s.tool}>
          <header className={s.top}>
            <span>
              {hash === "#appearance" ? "Settings" : "Tools / Design System"}
            </span>
            <a
              href="#"
              title="Back to workspace"
              aria-label="Back to workspace"
            >
              <Icon icon={Cancel01Icon} />
            </a>
          </header>
          {hash === "#appearance" ? (
            <div className={s.settings}>
              <h1>Appearance</h1>
              <ThemeList theme={theme} />
            </div>
          ) : (
            <SystemTool theme={theme} />
          )}
        </div>
      )}
      <div className={s.canvas} hidden={tool}>
        <header className={s.top}>
          <span>{view}</span>
          <SpaceTabs
            label="Workspace"
            edits={theme.components.tabs}
            value={space}
            change={(k) => {
              if (space !== k) go(view, k);
            }}
          />
          {onLogout && (
            <button
              className={s.mobile}
              onClick={onLogout}
              aria-label="Sign out"
            >
              <WorkbenchIcon name="SignOut" />
            </button>
          )}
        </header>
        <div className={s.scroll} ref={scroll}>
          <div className={s.content}>
            <div className={s.title}>
              <h1>{view === "Home" ? "Today" : view}</h1>
              <span>
                {demo ? "Demo · Sample data" : local ? "Local preview" : ""}{" "}
                {view === "Home" && (
                  <time suppressHydrationWarning>
                    {new Date().toLocaleDateString("en-GB", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
                  </time>
                )}
              </span>
            </div>
            {view === "Home" ? (
              <>
                {section(
                  "Needs attention",
                  scoped.filter((i) => i.meta?.attention),
                  "Attention",
                )}
                {section(
                  "Resume",
                  scoped
                    .filter((i) => !i.meta?.attention && !i.meta?.queued)
                    .slice(0, 3),
                )}
                {section(
                  "Up next",
                  scoped.filter((i) => i.meta?.queued),
                  "Queue",
                )}
              </>
            ) : (
              section(
                search
                  ? "Results"
                  : view === "Queue"
                    ? "Up next"
                    : view === "Attention"
                      ? "Needs attention"
                      : "Recently updated",
                results,
              )
            )}
          </div>
        </div>
        <div className={s.bottom}>
          <div role="status">
            {recovery && (
              <>
                <Button variant="soft" size="sm" onClick={restore}>
                  Restore unsaved text
                </Button>
                <Button size="sm" onClick={clearRecovery}>
                  Dismiss
                </Button>
              </>
            )}
            {recording
              ? "Recording…"
              : busy
                ? "Saving…"
                : status || (dirty ? "Unsaved" : "")}
          </div>
          <form
            data-dirty={dirty || recording}
            className={s.compose}
            onSubmit={(e) => {
              e.preventDefault();
              if (!search) void save();
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.requestSubmit();
              }
            }}
            onPaste={(e) => {
              if (!search && e.clipboardData.files.length) {
                e.preventDefault();
                attach(Array.from(e.clipboardData.files));
              }
            }}
          >
            <fieldset disabled={busy}>
              {note ? (
                <Editor
                  key={epoch}
                  body={body}
                  doc={meta.doc}
                  change={(text, doc) => {
                    setBody(text);
                    setMeta((prev) => ({ ...prev, doc }));
                    setStatus("");
                  }}
                />
              ) : (
                <textarea
                  aria-label={search ? "Search everything" : "Capture"}
                  ref={composer}
                  rows={search ? 1 : editing ? 4 : 2}
                  value={search ? query : body}
                  placeholder={
                    search
                      ? "Search notes and captures…"
                      : "What’s on your mind?"
                  }
                  onChange={(e) => {
                    if (search) setQuery(e.target.value);
                    else setBody(e.target.value);
                    setStatus("");
                  }}
                />
              )}
              {meta.files?.map((file) => (
                <Preview
                  key={file.path}
                  file={file}
                  remove={() =>
                    setMeta({
                      ...meta,
                      files: meta.files?.filter((f) => f !== file),
                    })
                  }
                />
              ))}
              {files.map((file, index) => (
                <Preview
                  key={index + file.name + file.lastModified}
                  file={file}
                  remove={() => setFiles(files.filter((f) => f !== file))}
                />
              ))}
              <div className={s.tools}>
                {search ? (
                  <Button size="sm" onClick={() => go("Home")}>
                    Close search
                  </Button>
                ) : (
                  <>
                    {!note && (
                      <Button
                        size="sm"
                        leading={<Icon icon={PencilEdit02Icon} />}
                        onClick={() => setNote(true)}
                        title="Write a note"
                      >
                        {editing ? "Move to Notes" : "Note"}
                      </Button>
                    )}
                    <select
                      aria-label="Save to workspace"
                      value={target ? "Clueso" : "Personal"}
                      onChange={(e) =>
                        setMeta({ ...meta, work: e.target.value === "Clueso" })
                      }
                    >
                      <option>Personal</option>
                      <option>Clueso</option>
                    </select>
                    <Media
                      add={attach}
                      active={recording}
                      setActive={setRecording}
                      error={setStatus}
                    />
                    <i />
                    {editing && (
                      <button
                        type="button"
                        title="Delete"
                        aria-label="Delete"
                        disabled={recording}
                        onClick={() => save(false, true)}
                      >
                        <Icon icon={Delete02Icon} />
                      </button>
                    )}
                    {(editing || dirty || note) && (
                      <button
                        type="button"
                        title="Cancel"
                        aria-label="Cancel"
                        disabled={recording}
                        onClick={() => {
                          if (mayLeave()) reset();
                        }}
                      >
                        <Icon icon={Cancel01Icon} />
                      </button>
                    )}
                    {note && (
                      <Button
                        size="sm"
                        leading={<Icon icon={Clock01Icon} />}
                        disabled={!hasContent || recording}
                        onClick={() => save(true)}
                      >
                        Save draft
                      </Button>
                    )}
                    <button
                      className={s.primary}
                      disabled={!hasContent || recording}
                      title={
                        note
                          ? "Save note"
                          : editing
                            ? "Save changes"
                            : "Capture"
                      }
                      aria-label={
                        note
                          ? "Save note"
                          : editing
                            ? "Save changes"
                            : "Capture"
                      }
                    >
                      <Icon icon={ArrowUp02Icon} />
                    </button>
                  </>
                )}
              </div>
            </fieldset>
          </form>
        </div>
      </div>
      {reading && (
        <EntryPreview
          item={reading}
          close={() => setReading(null)}
          edit={() => edit(reading)}
        />
      )}
    </main>
  );
}
