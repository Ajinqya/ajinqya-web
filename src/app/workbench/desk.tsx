"use client";

import { Sidebar, type View } from "./sidebar";
import { CollectionDialog, SearchDialog } from "./entry-dialogs";
import {
  collectionNames,
  created,
  dictatedText,
  filters,
  matches,
  spaceOf,
  urlOf,
  type Filter,
} from "./entry-views";
import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { HugeiconsIcon as Icon } from "@hugeicons/react";
import {
  Archive01Icon,
  TextFontIcon,
  ReplyIcon,
  ArrowUp02Icon,
  ArrowUpRight01Icon,
  Cancel01Icon,
  Delete02Icon,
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
import { Stream, MessageText } from "./stream";
import { SingleSelect, WorkspaceSelect } from "./select";
import { Button, ButtonRules } from "./button";
import { SidebarRules } from "./sidebar-design";
import { ComposerRules } from "./composer-design";
import { ThemeList, useAppearance } from "./appearance";
import { Media, Preview } from "./media";
import { Menu } from "./menu";
import { useToast } from "./toast";
import { Controls, Tooltip } from "./controls";
import s from "./workspace.module.css";

const SystemTool = dynamic(() => import("./system-tool"), { ssr: false });
function listenHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

const Editor = dynamic(() => import("./editor").then((m) => m.Editor), {
  ssr: false,
});
type Space = (typeof spaces)[number];

function HomeTitle() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const hour = now.getHours();
  const greeting = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  return (
    <div className={s.greeting}>
      <time suppressHydrationWarning>
        {now.toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
      </time>
      <h1 suppressHydrationWarning>Good {greeting}, Ajinkya.</h1>
    </div>
  );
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
  const label = item.meta?.draft ? "Draft" : "Entry";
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
            <MessageText body={item.body} />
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
  const [formatting, setFormatting] = useState(false);
  const rich = formatting || !!meta.doc;
  const [replyId, setReplyId] = useState<string>();
  const replying = items.find((item) => item.id === replyId);
  const [filter, setFilter] = useState<Filter>("All");
  const [search, setSearch] = useState(false);
  const [collection, setCollection] = useState("");
  const [grouping, setGrouping] = useState<Entry | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const { notify, toast } = useToast();
  const [transcript, setTranscript] = useState("");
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
  const insertRich = useRef<((text: string) => void) | null>(null);
  function dictate(text: string) {
    const input = composer.current;
    if (!input) {
      insertRich.current?.(text);
      return;
    }
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const phrase = dictatedText(
      input.value.slice(0, start),
      text,
      input.value.slice(end),
    );
    input.setRangeText(phrase, start, end, "end");
    setBody(input.value);
    input.focus();
  }
  const scroll = useRef<HTMLDivElement>(null);
  const dirty =
    body !== (editing?.body ?? "") ||
    files.length > 0 ||
    recording ||
    (editing
      ? JSON.stringify(meta) !==
        JSON.stringify({ ...editing.meta, work: !!editing.meta?.work })
      : !!meta.doc);
  const scoped = useMemo(
    () =>
      items
        .filter((i) => space === "All" || space === spaceOf(i.meta))
        .sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated)),
    [items, space],
  );
  const target = meta.work ?? space === "Clueso";
  const names = collectionNames(scoped);
  const home = view === "Home";
  const stream = view === "Stream";
  const form = useRef<HTMLFormElement>(null);
  function focusComposer() {
    requestAnimationFrame(() =>
      form.current
        ?.querySelector<HTMLElement>("textarea, [contenteditable=true]")
        ?.focus(),
    );
  }
  useLayoutEffect(() => {
    const input = composer.current;
    if (!input || tool) return;
    input.style.height = "auto";
    input.style.height = input.scrollHeight + "px";
  }, [body, rich, tool, view, collapsed]);
  useLayoutEffect(() => {
    const pane = scroll.current;
    if (!stream || tool || !pane) return;
    let follow = true;
    const track = () => {
      follow = pane.scrollHeight - pane.clientHeight - pane.scrollTop < 16;
    };
    const pin = () => {
      if (follow) pane.scrollTop = pane.scrollHeight;
    };
    pin();
    const observer = new ResizeObserver(pin);
    observer.observe(pane);
    observer.observe(pane.firstElementChild!);
    pane.addEventListener("scroll", track);
    return () => {
      observer.disconnect();
      pane.removeEventListener("scroll", track);
    };
  }, [stream, tool, space]);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey))
        return;
      if (document.querySelector("dialog[open]") || event.isComposing) return;
      event.preventDefault();
      setSearch(true);
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  useEffect(() => {
    if (recovery || !dirty) return;
    try {
      if (body.trim())
        sessionStorage.setItem(
          recoveryKey,
          JSON.stringify({
            body,
            formatting,
            doc: meta.doc,
            work: target,
            replyId,
          }),
        );
      else sessionStorage.removeItem(recoveryKey);
    } catch {}
  }, [
    dirty,
    recovery,
    recoveryKey,
    body,
    formatting,
    meta.doc,
    target,
    replyId,
  ]);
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
      reset();
      setFormatting(!!(saved.formatting ?? saved.note));
      setReplyId(saved.replyId);
      setSpace("All");
      if (tool) location.hash = "";
      setCollection("");
      setView("Home");
      setBody(saved.body);
      setMeta({ doc: saved.doc, work: saved.work });
    } catch {
      notify("Couldn’t restore text.", "error");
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
  function reset(item: Entry | null = null) {
    if (!recovery) clearRecovery();
    setEditing(item);
    setBody(item?.body ?? "");
    setMeta(item?.meta ?? {});
    setFiles([]);
    setFormatting(!!item?.meta?.doc);
    setReplyId(item?.meta?.replyTo);
    setEpoch((v) => v + 1);
  }
  function mayLeave() {
    return (
      !busy && !recording && (!dirty || confirm("Discard unsaved changes?"))
    );
  }
  function go(next: View, group = "", nextFilter: Filter = "All") {
    if (busy || recording) return;
    if (tool) location.hash = "";
    setView(next);
    setCollection(group);
    setFilter(nextFilter);
    if (next !== "Stream") scroll.current?.scrollTo(0, 0);
  }
  function changeSpace(next: Space) {
    if (busy || recording || next === space) return;
    // A view filter should never silently retarget a draft.
    if (dirty || editing || replying)
      setMeta((prev) => ({ ...prev, work: target }));
    else setMeta({});
    setSpace(next);
    setCollection("");
    if (!stream) scroll.current?.scrollTo(0, 0);
  }
  function reply(item: Entry) {
    if (busy || recording) return;
    if (editing) {
      if (!mayLeave()) return;
      reset();
    }
    setReplyId(item.id);
    setMeta((prev) => ({ ...prev, work: !!item.meta?.work }));
    focusComposer();
  }
  function edit(item: Entry) {
    if (editing?.id === item.id) {
      setReading(null);
      setSearch(false);
      if (tool) location.hash = "";
      focusComposer();
      return;
    }
    if (!mayLeave()) return;
    setReading(null);
    setSearch(false);
    if (tool) location.hash = "";
    reset(item);
    setMeta({ ...item.meta, work: !!item.meta?.work });
    focusComposer();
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
    notify(
      /^(This entry|Update Workbench)/.test(message)
        ? message
        : "Couldn’t save. Check your connection and Workbench storage setup.",
      "error",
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
      notify(
        key === "queued"
          ? item.meta?.queued
            ? "Removed from queue"
            : "Added to queue"
          : item.meta?.attention
            ? "Attention cleared"
            : "Flagged for attention",
      );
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
      const updated = new Date().toISOString();
      const next: Entry = {
        id: editing?.id ?? crypto.randomUUID(),
        kind: editing?.kind ?? "inbox",
        body: body.trim() ? body : kept.map((f) => f.name).join("\n"),
        updated,
        revision: (editing?.revision ?? 0) + 1,
        meta: {
          ...meta,
          replyTo: replyId,
          files: kept,
          work: target,
          draft,
          created:
            editing && !(editing.meta?.draft && !draft)
              ? created(editing)
              : updated,
        },
      };
      await persist(next, remove);
      const discarded =
        editing?.meta?.files?.filter((f) => remove || !kept.includes(f)) ?? [];
      reset();
      if (
        collection &&
        (remove
          ? library.length === 1
          : !next.meta?.collections?.includes(collection))
      )
        setCollection("");
      if (view === "Library" && !remove && !matches(next, filter))
        setFilter("All");
      if (stream && !remove) focusComposer();
      if (stream && (!editing || editing.meta?.draft) && !draft && !remove) {
        requestAnimationFrame(() =>
          document
            .getElementById("message-" + next.id)
            ?.scrollIntoView({ block: "nearest" }),
        );
      }
      if (space !== "All" && !remove && space !== spaceOf(next.meta)) {
        setSpace(spaceOf(next.meta));
        setCollection("");
      }
      if (remove) notify("Deleted");
      else if (draft) notify("Draft saved");
      else if (editing && !editing.meta?.draft) notify("Changes saved");
      else if (!stream) notify("Sent to Stream");
      if (demo) discarded.forEach((f) => URL.revokeObjectURL(f.path));
      else
        await removeFiles(discarded).catch(() =>
          notify("Entry updated. Some files couldn’t be removed.", "error"),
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
      notify("Choose non-empty files up to 20 MB each.", "error");
      return;
    }
    setFiles((prev) => [...prev, ...batch]);
  }
  function entryMenu(i: Entry) {
    const flag = i.meta?.attention ? "Clear attention" : "Flag for attention";
    const bookmark = i.meta?.queued ? "Remove from queue" : "Add to queue";

    return (
      <Menu
        label={"Actions for " + i.body.trim().split("\n")[0].slice(0, 60)}
        changes={theme.components}
        style={theme.style}
        actions={[
          ...(stream
            ? [
                {
                  label: "Open",
                  icon: "External" as const,
                  run: () => setReading(i),
                },
              ]
            : []),
          {
            label: "Edit",
            icon: "Drafts",
            run: () => edit(i),
            disabled: busy || recording,
          },
          {
            label: flag,
            icon: "Attention",
            run: () => void mark(i, "attention"),
            disabled: busy || editing?.id === i.id,
          },
          {
            label: bookmark,
            icon: "Queue",
            run: () => void mark(i, "queued"),
            disabled: busy || editing?.id === i.id,
          },
          {
            label: "Collections",
            icon: "Collection",
            separate: true,
            run: () => setGrouping(i),
            disabled: busy || editing?.id === i.id,
          },
        ]}
      />
    );
  }
  function section(label: string, rows: Entry[], more?: Filter) {
    return (
      <section className={s.section} key={label}>
        <h2>
          {label}
          {rows.length > 0 && <small>{rows.length}</small>}
          {more && rows.length > 3 && (
            <Button
              size="sm"
              trailing={<Icon icon={ArrowRight01Icon} />}
              onClick={() => go("Library", "", more)}
            >
              View all
            </Button>
          )}
        </h2>
        {!rows.length && (
          <p>
            {label === "Today"
              ? "Nothing needs your attention."
              : label === "Up next"
                ? "Your queue is clear."
                : label === "Continue"
                  ? "No recent entries."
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
                  {i.meta?.draft
                    ? "Draft"
                    : i.meta?.source && i.meta.source !== "Notes"
                      ? i.meta.source
                      : spaceOf(i.meta)}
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
                <Tooltip label="Open link">
                  <a
                    href={link}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open link"
                  >
                    <Icon icon={ArrowUpRight01Icon} />
                  </a>
                </Tooltip>
              )}
              {i.meta?.attention && (
                <Tooltip label={flag}>
                  <Button
                    size="sm"
                    aria-label={flag}
                    leading={<WorkbenchIcon name="Attention" />}
                    disabled={busy || editing?.id === i.id}
                    onClick={() => mark(i, "attention")}
                  />
                </Tooltip>
              )}
              {i.meta?.queued && (
                <Tooltip label={bookmark}>
                  <Button
                    size="sm"
                    aria-label={bookmark}
                    leading={<WorkbenchIcon name="Queue" />}
                    disabled={busy || editing?.id === i.id}
                    onClick={() => mark(i, "queued")}
                  />
                </Tooltip>
              )}
              {entryMenu(i)}
            </div>
          );
        })}
      </section>
    );
  }
  const library = scoped.filter(
    (item) => !collection || item.meta?.collections?.includes(collection),
  );
  const results = library.filter((item) => matches(item, filter));
  const placeholder = replying
    ? "Write a reply…"
    : stream
      ? "Message yourself…"
      : "What’s on your mind?";
  const sendLabel =
    editing && !editing.meta?.draft
      ? "Save changes"
      : replying
        ? "Send reply"
        : "Send";
  const composerPanel = (
    <div className={s.bottom}>
      {toast}
      <form
        ref={form}
        data-dirty={dirty || recording}
        className={s.compose}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
        onKeyDownCapture={(e) => {
          if (
            e.nativeEvent.isComposing ||
            e.defaultPrevented ||
            e.key !== "Enter"
          )
            return;
          if (
            !(e.target instanceof HTMLElement) ||
            !(e.target === composer.current || e.target.isContentEditable)
          )
            return;
          if (
            e.metaKey ||
            e.ctrlKey ||
            (stream && !formatting && !editing && !e.shiftKey && !e.altKey)
          ) {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.requestSubmit();
          }
        }}
        onPaste={(e) => {
          if (e.clipboardData.files.length) {
            e.preventDefault();
            attach(Array.from(e.clipboardData.files));
          }
        }}
      >
        <fieldset disabled={busy} inert={busy}>
          {replying && (
            <div className={s.replying}>
              <Icon icon={ReplyIcon} />
              <span>{replying.body}</span>
              <Button
                size="sm"
                aria-label="Cancel reply"
                leading={<Icon icon={Cancel01Icon} />}
                onClick={() => {
                  setReplyId(undefined);
                  if (editing)
                    setMeta((prev) => ({ ...prev, replyTo: undefined }));
                  focusComposer();
                }}
              />
            </div>
          )}
          {editing && (
            <small className={s.editLabel}>
              {editing.meta?.draft ? "Editing draft" : "Editing message"}
            </small>
          )}
          {rich ? (
            <Editor
              key={epoch}
              insertRef={insertRich}
              placeholder={placeholder}
              formatting={formatting}
              disabled={busy}
              body={body}
              doc={meta.doc}
              change={(text, doc) => {
                setBody(text);
                setMeta((prev) => ({ ...prev, doc }));
              }}
            />
          ) : (
            <textarea
              aria-label="Message"
              ref={composer}
              rows={1}
              value={body}
              placeholder={placeholder}
              onChange={(e) => {
                setBody(e.target.value);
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
            <Tooltip label="Formatting">
              <Button
                variant="outline"
                size="md"
                aria-label="Formatting"
                aria-pressed={formatting}
                onClick={() => {
                  setFormatting(!formatting);
                  focusComposer();
                }}
                disabled={recording}
                leading={<Icon icon={TextFontIcon} />}
              />
            </Tooltip>
            <Media
              add={attach}
              insert={dictate}
              active={recording}
              setActive={setRecording}
              preview={setTranscript}
              error={(message) => {
                notify(message, "error");
                focusComposer();
              }}
            />
            <WorkspaceSelect
              size="md"
              label="Save to workspace"
              changes={theme.components}
              disabled={busy || !!replying}
              value={target ? "Clueso" : "Personal"}
              change={(value) =>
                setMeta((prev) => ({
                  ...prev,
                  work: value === "Clueso",
                }))
              }
            />
            <i />
            {editing && (
              <Tooltip label="Delete">
                <Button
                  size="md"
                  aria-label="Delete"
                  disabled={recording}
                  onClick={() => save(false, true)}
                  leading={<Icon icon={Delete02Icon} />}
                />
              </Tooltip>
            )}
            {(editing || formatting) && (
              <Tooltip label="Cancel">
                <Button
                  size="md"
                  aria-label="Cancel"
                  disabled={recording}
                  onClick={() => {
                    if (mayLeave()) reset();
                  }}
                  leading={<Icon icon={Cancel01Icon} />}
                />
              </Tooltip>
            )}
            {hasContent && (!editing || editing.meta?.draft) && (
              <Tooltip label="Save draft">
                <Button
                  size="md"
                  aria-label="Save draft"
                  leading={<Icon icon={Clock01Icon} />}
                  disabled={recording}
                  onClick={() => save(true)}
                />
              </Tooltip>
            )}
            <Tooltip label={sendLabel}>
              <Button
                type="submit"
                variant="solid"
                size="md"
                leading={<Icon icon={ArrowUp02Icon} />}
                className={s.primary}
                disabled={!hasContent || recording}
                aria-label={sendLabel}
              />
            </Tooltip>
          </div>
        </fieldset>
      </form>
      <div className={s.feedback}>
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
            ? transcript || "Listening…"
            : busy
              ? "Saving…"
              : dirty && editing
                ? "Unsaved changes"
                : ""}
        </div>
      </div>
    </div>
  );
  return (
    <Controls changes={theme.components} style={theme.style}>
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
        <Sidebar
          theme={theme}
          hash={hash}
          view={view}
          collapsed={collapsed}
          toggle={() => setCollapsed(!collapsed)}
          go={go}
          search={() => setSearch(true)}
          collections={names}
          collection={collection}
          create={() => setGrouping("new")}
          onLogout={onLogout}
        />
        {tool && (
          <div className={s.tool}>
            <header className={s.top}>
              <span>
                {hash === "#appearance" ? "Settings" : "Tools / Design System"}
              </span>
              <Tooltip label="Back to workspace">
                <a href="#" aria-label="Back to workspace">
                  <Icon icon={Cancel01Icon} />
                </a>
              </Tooltip>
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
        <div className={s.canvas} hidden={tool} data-stream={stream}>
          <header className={s.top}>
            <span>
              {view}
              {demo ? " · Demo" : local ? " · Local preview" : ""}
            </span>
            <SpaceTabs
              label="Workspace"
              edits={theme.components.tabs}
              value={space}
              change={changeSpace}
            />
          </header>
          <div className={s.scroll} ref={scroll}>
            <div className={s.content}>
              {home ? (
                <>
                  <div className={s.title}>
                    <HomeTitle />
                    <Button
                      size="sm"
                      trailing={<Icon icon={ArrowRight01Icon} />}
                      onClick={() => go("Stream")}
                    >
                      Open stream
                    </Button>
                  </div>
                  {section(
                    "Today",
                    scoped.filter((i) => i.meta?.attention),
                    "Attention",
                  )}
                  {section(
                    "Continue",
                    scoped.filter((i) => !i.meta?.attention && !i.meta?.queued),
                    "All",
                  )}
                  {section(
                    "Up next",
                    scoped.filter((i) => i.meta?.queued),
                    "Queue",
                  )}
                </>
              ) : stream ? (
                <Stream
                  items={scoped}
                  showSpace={space === "All"}
                  disabled={busy || recording}
                  actions={entryMenu}
                  reply={reply}
                  open={setReading}
                />
              ) : (
                <>
                  <div className={s.title}>
                    <h1>{collection || "Library"}</h1>
                    <SingleSelect
                      changes={theme.components}
                      options={filters}
                      label="Filter library"
                      format={(item) => (item === "All" ? "Everything" : item)}
                      value={filter}
                      change={setFilter}
                    />
                    <Menu
                      label="Collections"
                      changes={theme.components}
                      style={theme.style}
                      actions={[
                        {
                          label: "New collection",
                          icon: "plus",
                          run: () => setGrouping("new"),
                        },
                        ...names.map((name) => ({
                          label: name,
                          icon: "Collection" as const,
                          run: () => go("Library", name),
                        })),
                      ]}
                    />
                  </div>
                  {section("Recently updated", results)}
                </>
              )}
            </div>
          </div>
          {composerPanel}
        </div>
        {search && (
          <SearchDialog
            items={items.toSorted(
              (a, b) => Date.parse(b.updated) - Date.parse(a.updated),
            )}
            open={setReading}
            close={() => setSearch(false)}
          />
        )}
        {grouping && (
          <CollectionDialog
            item={grouping === "new" ? undefined : grouping}
            items={scoped.filter((i) => i.id !== editing?.id)}
            names={names}
            close={() => setGrouping(null)}
            save={async (item, groups) => {
              await persist({
                ...item,
                revision: item.revision + 1,
                meta: { ...item.meta, collections: groups },
              });
              notify(
                grouping === "new"
                  ? "Collection created"
                  : "Collections updated",
              );
              if (grouping === "new") go("Library", groups[groups.length - 1]);
              else if (
                collection &&
                !groups.includes(collection) &&
                library.length === 1
              )
                go("Library");
            }}
          />
        )}
        {reading && (
          <EntryPreview
            item={reading}
            close={() => setReading(null)}
            edit={() => edit(reading)}
          />
        )}
      </main>
    </Controls>
  );
}
