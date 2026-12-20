"use client";

import { useWorkbenchSounds } from "./sounds";
import { Changelog, useChangelog } from "./changelog";
import { Sidebar, type View } from "./sidebar";
import { AskWorkbench } from "./ask";
import { CollectionDialog, SearchDialog } from "./entry-dialogs";
import { ContextShare } from "./context-share";
import {
  collectionNames,
  created,
  filters,
  matches,
  readRecovery,
  recoveryText,
  type Recovery,
  replyMove,
  spaceOf,
  urlOf,
  type Filter,
} from "./entry-views";
import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { WorkbenchIcon } from "@/components/ui/workbench-icon";
import {
  changeEntry,
  withUploads,
  local,
  removeFiles,
  type Entry,
  type EntryMeta,
} from "./store";
import { useSyncExternalStore } from "react";
import {
  attachmentError,
  emptyLibrary,
  entryFailure,
} from "@/lib/product-copy";
import { spaces, SpaceTabs, TabRules } from "./tabs";
import { Stream, MessageText } from "./stream";
import { SingleSelect } from "./select";
import { Button, ButtonRules } from "./button";
import { ComposerRules } from "./composer-design";
import { useAppearance } from "./appearance";
import { Media, Preview } from "./media";
import { Menu } from "./menu";
import { useToast } from "./toast";
import { useProfilePhoto } from "./profile-photo";
import { Controls, Tooltip } from "./controls";
import s from "./workspace.module.css";
import { ScrollArea } from "./scroll-area";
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
      <h1 className="text-balance" suppressHydrationWarning>
        Good {greeting}, Ajinkya.
      </h1>
    </div>
  );
}

function glyph(item: Entry): IconName {
  switch (item.meta?.source) {
    case "Discord":
      return "speech-bubble";
    case "Mail":
      return "envelope";
    case "Linear":
      return "stacked-sheets";
  }
  return item.meta?.draft
    ? "pencil"
    : urlOf(item)
      ? "chain-link"
      : item.meta?.files?.length
        ? "paperclip"
        : "archive-box";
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
        <Tooltip label="Close preview">
          <Button aria-label="Close preview" size="sm" onClick={close}
            leading={<Icon name="x" size={14} />} />
        </Tooltip>
        <Button
          variant="soft"
          size="sm"
          leading={<Icon name="pencil" size={14} />}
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

// Match the breakpoint where the sidebar becomes icon-only navigation.
const phoneNavigation = "(max-width: 760px)";
function listenNavigationWidth(update: () => void) {
  const media = matchMedia(phoneNavigation);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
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
  const feed = useChangelog();
  const changelog = hash === "#changelog" || hash.startsWith("#changelog/");
  const tool = changelog || hash === "#design-system";
  const theme = useAppearance(hash !== "#design-system");
  const [items, setItems] = useState(initial);
  const [usedQueues, setUsedQueues] = useState(
    () =>
      new Set(
        initial.filter((i) => i.meta?.queued).map((i) => spaceOf(i.meta)),
      ),
  );
  const draftSaved = useRef(false);
  const [space, setSpace] = useState<Space>("All");
  const [collapsed, setCollapsed] = useState(false);
  const phone = useSyncExternalStore(
    listenNavigationWidth,
    () => matchMedia(phoneNavigation).matches,
    () => false,
  );
  const [view, setView] = useState<View>("Home");
  const [editing, setEditing] = useState<Entry | null>(null);
  const [reading, setReading] = useState<Entry | null>(null);
  const [body, setBody] = useState("");
  const [meta, setMeta] = useState<EntryMeta>({});
  const [files, setFiles] = useState<File[]>([]);
  const [recording, setRecording] = useState(false);
  const sounds = useWorkbenchSounds(recording);

  const [replyId, setReplyId] = useState<string>();
  const replying = items.find((item) => item.id === replyId);
  const [filter, setFilter] = useState<Filter>("All");
  const [search, setSearch] = useState(false);
  const [collection, setCollection] = useState("");
  const [grouping, setGrouping] = useState<Entry | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const { notify, toast } = useToast(theme.components, { composer: !tool });
  const photo = useProfilePhoto(demo, notify);
  const [epoch, setEpoch] = useState(0);
  const recoveryKey = demo ? "workbench:demo-recovery" : "workbench:recovery";
  const newId = useRef<string | undefined>(undefined);
  const [recovery, setRecovery] = useState<Recovery[] | null>(null);
  const [recoveryError, setRecoveryError] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setRecovery(readRecovery(sessionStorage.getItem(recoveryKey)));
      } catch {
        setRecoveryError(true);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [recoveryKey]);
  const insertRich = useRef<((text: string) => void) | null>(null);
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
      form.current?.querySelector<HTMLElement>("[contenteditable=true]")?.focus(),
    );
  }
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
    if (!recovery) return;
    try {
      if (!dirty) newId.current = undefined;
      else if (!editing) newId.current ??= crypto.randomUUID();
      const text = recoveryText(recovery, dirty ? {
        body, doc: meta.doc, work: target, replyId,
        newId: editing ? undefined : newId.current,
      } : undefined);
      if (text) sessionStorage.setItem(recoveryKey, text);
      else sessionStorage.removeItem(recoveryKey);
      setRecoveryError(false);
    } catch {
      setRecoveryError(true);
    }
  }, [dirty, editing, recovery, recoveryKey, body, meta.doc, target, replyId]);

  function removeOffer() {
    setRecovery(previous => previous?.slice(1) ?? null);
  }
  function restore() {
    const saved = recovery?.[0];
    if (!saved || !mayLeave()) return;
    reset();
    newId.current = saved.newId;
    setReplyId(saved.replyId);
    setSpace("All");
    if (tool) location.hash = "";
    setCollection("");
    setView("Home");
    setBody(saved.body);
    setMeta({ doc: saved.doc, work: saved.work });
    removeOffer();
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
    newId.current = undefined;
    setEditing(item);
    setBody(item?.body ?? "");
    setMeta(item?.meta ?? {});
    setFiles([]);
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
    if (tool || next !== view || group !== collection || nextFilter !== filter)
      sounds.sound("navigate");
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
    sounds.sound("workspace");
    setSpace(next);
    setCollection("");
    if (!stream) scroll.current?.scrollTo(0, 0);
  }
  function reply(item: Entry) {
    if (busy || recording) return;
    if (editing) {
      if (!mayLeave()) return;
      reset();
    } else {
      const destination = replyMove(hasContent, target, item);
      if (destination && !confirm(`Move your unsent message to ${destination} to reply?`))
        return;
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
  async function mark(item: Entry, key: "attention" | "queued") {
    if (busy || editing?.id === item.id) return;
    setBusy(true);
    try {
      await persist({
        ...item,
        revision: item.revision + 1,
        meta: { ...item.meta, [key]: !item.meta?.[key] },
      });
      sounds.sound(key);
      if (key === "queued" && !item.meta?.queued)
        setUsedQueues((previous) => new Set(previous).add(spaceOf(item.meta)));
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
      sounds.sound("failure");
      notify(entryFailure(e, "other"), "error");
    } finally {
      setBusy(false);
    }
  }
  async function save(draft = false, remove = false) {
    if (busy || recording || (!hasContent && !remove)) return;
    if (
      remove &&
      !confirm(
        editing?.meta?.files?.length
          ? "Delete this entry and its attachments?"
          : "Delete this entry?",
      )
    )
      return;
    setBusy(true);
    try {
      const next = await withUploads(remove ? [] : files, demo, async uploaded => {
        const kept = [...(meta.files ?? []), ...uploaded];
        const updated = new Date().toISOString();
        const entry: Entry = {
          id: editing?.id ?? (newId.current ??= crypto.randomUUID()),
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
        await persist(entry, remove);
        return entry;
      });
      sounds.sound(remove ? "delete" : draft ? "draft" :
        editing && !editing.meta?.draft ? "edit" : replying ? "reply" : "send");
      const discarded =
        editing?.meta?.files?.filter((f) => remove || !next.meta?.files?.includes(f)) ?? [];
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
      else if (draft) {
        const first =
          !draftSaved.current && !initial.some((i) => i.meta?.draft);
        notify(first ? "Draft saved in Library" : "Draft saved");
        draftSaved.current = true;
      } else if (editing && !editing.meta?.draft) notify("Changes saved");
      else if (!stream) notify("Sent to Stream");
      if (demo) discarded.forEach((f) => URL.revokeObjectURL(f.path));
      else
        await removeFiles(discarded).catch(() =>
          notify(
            remove
              ? "Entry deleted. Some attachments are still in storage"
              : "Entry updated. Some files couldn’t be removed.",
            "error",
          ),
        );
    } catch (error) {
      sounds.sound("failure");
      notify(
        entryFailure(error, remove ? "delete" : body.trim() ? "text" : "other"),
        "error",
      );
    } finally {
      setBusy(false);
    }
  }
  function attach(batch: File[]) {
    const error = attachmentError(batch);
    if (error) return notify(error, "error");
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
  function section(label: string, rows: Entry[], empty: string, more?: Filter) {
    return (
      <section className={s.section} key={label}>
        <h2>
          {label}
          {rows.length > 0 && <small>{rows.length}</small>}
          {more && rows.length > 3 && (
            <Button
              size="sm"
              trailing={<Icon name="chevron-right" size={14} />}
              onClick={() => go("Library", "", more)}
            >
              View all
            </Button>
          )}
        </h2>
        {!rows.length && <p className="text-pretty">{empty}</p>}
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
                <Icon name={glyph(i)} size={16} />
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
                    <Icon name="arrow-up-right" size={16} />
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
      ? "Write a message…"
      : "What’s on your mind?";
  const sendLabel =
    editing && !editing.meta?.draft
      ? "Save changes"
      : replying
        ? "Send reply"
        : "Send";
  const composerPanel = (
    <div className={s.bottom}>
      {!tool && toast}
      <form
        ref={form}
        data-dirty={dirty || recording}
        className={s.compose}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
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
              <Icon name="arrow-turn-left" size={16} />
              <span>{replying.body}</span>
              <Button
                size="sm"
                aria-label="Cancel reply"
                leading={<Icon name="x" size={16} />}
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
          <Editor
            key={epoch}
            insertRef={insertRich}
            placeholder={placeholder}
            disabled={busy}
            quickSend={stream && !editing}
            body={body}
            doc={meta.doc}
            change={(text, doc) => {
              setBody(text);
              setMeta(prev => ({ ...prev, doc }));
            }}
          />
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
          <div className={s.tools} data-dictating={recording}>
            <Media
              add={attach}
              insert={text => insertRich.current?.(text)}
              work={target}
              locked={busy || !!replying}
              change={work => setMeta(prev => ({ ...prev, work }))}
              active={recording}
              setActive={setRecording}
              demo={demo}
              error={(message) => {
                notify(message, "error");
                focusComposer();
              }}
            />
            <div className={s.submission}>
              {editing && !recording && (
                <Tooltip label="Delete">
                  <Button
                    size="md"
                    aria-label="Delete"
                    onClick={() => save(false, true)}
                    leading={<Icon name="trash-can" size={16} />}
                  />
                </Tooltip>
              )}
              {editing && !recording && (
                <Tooltip label="Cancel">
                  <Button
                    size="md"
                    aria-label="Cancel"
                    onClick={() => {
                      if (mayLeave()) reset();
                    }}
                    leading={<Icon name="x" size={16} />}
                  />
                </Tooltip>
              )}
              {!recording && hasContent && (!editing || editing.meta?.draft) && (
                <Tooltip label="Save draft">
                  <Button
                    size="md"
                    aria-label="Save draft"
                    leading={<Icon name="clock" size={16} />}
                    onClick={() => save(true)}
                  />
                </Tooltip>
              )}
              <Tooltip label={sendLabel}>
                <Button
                  type="submit"
                  variant="solid"
                  size="md"
                  leading={<Icon name="arrow-up" size={16} />}
                  className={s.primary}
                  disabled={!hasContent || recording}
                  aria-label={sendLabel}
                />
              </Tooltip>
            </div>
          </div>
        </fieldset>
      </form>
      <ScrollArea className={s.feedback}>
        <div role="status">
          {recoveryError && <span>Couldn’t update recovery. Copy your text before reloading</span>}
          {recovery && recovery.length > 0 && (
            <>
              <span>{spaceOf(recovery[0])}{recovery.length > 1 ? ` · ${recovery.length} unsaved` : ""}</span>
              <Button variant="soft" size="sm" onClick={restore}>
                Restore unsaved text
              </Button>
              <Button size="sm" onClick={removeOffer}>
                Discard unsaved text
              </Button>
            </>
          )}
          {busy ? "Saving…" : dirty && editing ? "Unsaved changes" : ""}
        </div>
      </ScrollArea>
    </div>
  );
  return (
    <Controls changes={theme.components} style={theme.style}>
      <main className={s.shell} data-collapsed={collapsed} style={theme.style}
        onPointerDownCapture={event => {
          // Browsers match :focus-visible on clicked text fields too. Remember
          // how editing started, including clicks on labels and field padding.
          const target = event.target;
          if (!(target instanceof Element) || event.button !== 0) return;
          const field = target.closest("input, textarea") ??
            target.closest("." + s.inputField)?.querySelector("input") ??
            target.closest("label")?.control;
          if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
          field.dataset.pointerFocus = "";
          requestAnimationFrame(() => {
            if (!field.matches(":focus")) delete field.dataset.pointerFocus;
          });
        }}
        onBlurCapture={event => { delete event.target.dataset.pointerFocus; }}>
        <ButtonRules changes={theme.components} />
        <TabRules changes={theme.components} />
        <ComposerRules changes={theme.components} />
        <Sidebar
          changes={feed.entries}
          photo={photo}
          sounds={sounds}
          theme={theme}
          hash={hash}
          view={view}
          collapsed={collapsed || phone}
          toggle={() => {
            sounds.sound(collapsed ? "expand" : "collapse");
            setCollapsed(!collapsed);
          }}
          go={go}
          search={() => setSearch(true)}
          collections={names}
          collection={collection}
          create={() => setGrouping("new")}
          onLogout={onLogout}
        />
        {!tool && <title>{demo ? "Workbench demo" : "Workbench"}</title>}
        {photo.picker}
        {tool && (
          <div className={s.tool}>
            {toast}
            {changelog ? <Changelog key={hash} feed={feed} target={hash.slice("#changelog/".length)} /> : <SystemTool theme={theme} sounds={sounds} />}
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
          <ScrollArea className={s.scroll} viewport={scroll}>
            {theme.trial && (
              <div className={s.trial}>
                <small>Previewing {theme.trial.name}</small>
                <Button size="sm" variant="outline" onClick={() => theme.tryDirection(null)}>End preview</Button>
                <Button size="sm" onClick={() => { location.hash = "design-system"; }}>Back to Design System</Button>
              </div>
            )}
            <div className={s.content}>
              {home ? (
                <>
                  <div className={s.title}>
                    <HomeTitle />
                    <Button
                      size="sm"
                      trailing={<Icon name="chevron-right" size={14} />}
                      onClick={() => go("Stream")}
                    >
                      Open stream
                    </Button>
                  </div>
                  {space !== "Clueso" && (
                    <AskWorkbench entries={scoped} changes={theme.components} demo={demo} />
                  )}
                  {section(
                    "Today",
                    scoped.filter((i) => i.meta?.attention),
                    "Flag an entry to see it here",
                    "Attention",
                  )}
                  {section(
                    "Continue",
                    scoped.filter((i) => !i.meta?.attention && !i.meta?.queued),
                    scoped.length
                      ? "Your recent entries are in Today or Up next"
                      : "Save a draft below and pick it up here later",
                    "All",
                  )}
                  {section(
                    "Up next",
                    scoped.filter((i) => i.meta?.queued),
                    (space === "All" ? usedQueues.size : usedQueues.has(space))
                      ? "Your queue is clear."
                      : "Add an entry to your queue to come back to it later",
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
                    <h1 className="text-balance">{collection || "Library"}</h1>
                    <SingleSelect
                      changes={theme.components}
                      options={filters}
                      label="Filter library"
                      format={(item) => (item === "All" ? "Everything" : item)}
                      value={filter}
                      change={(next) => {
                        if (next !== filter) sounds.sound("filter");
                        setFilter(next);
                      }}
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
                  {process.env.NODE_ENV === "development" && space !== "Clueso" && (
                    <ContextShare
                      key={JSON.stringify([collection, filter, space])}
                      collection={collection}
                      entries={results}
                      demo={demo}
                    />
                  )}
                  {section(
                    "Recently updated",
                    results,
                    emptyLibrary(filter, library.length > 0),
                  )}
                </>
              )}
            </div>
          </ScrollArea>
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
            items={scoped}
            editingId={editing?.id}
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
