"use client";

import { readCapture } from "./store";
import { Archive, DeleteDialog } from "./archive";
import { EntryReader } from "./entry-reader";
import { Morning } from "./morning";
import { classifyCapture, localEmbedding } from "./auto-space";
import { usePostPreviews } from "./post-preview";
import { useRelated } from "./use-related";
import { Connections } from "./connections";
import { homeTitle, parseShare, suggestedRoots, type Suggestion } from "./thoughts";
import { useWorkbenchSounds } from "./sounds";
import { Changelog, useChangelog } from "./changelog";
import { SharedCapture } from "./shared-capture";
import { Taste } from "./taste";
import { Profile } from "./profile";
import { Sidebar, type View } from "./sidebar";
import { AskWorkbench } from "./ask";
import { CollectionDialog, SearchDialog } from "./entry-dialogs";
import { ContextShare } from "./context-share";
import {
  collectionNames,
  containsMedia,
  noteTitle,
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
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { WorkbenchIcon } from "@/components/ui/workbench-icon";
import {
  ArchiveUnavailable,
  archiveEntries,
  expiresAt,
  purgeArchive,
  restoreEntry,
  type Archived,
  changeEntry,
  cloud,
  withUploads,
  local,
  removeFiles,
  type Entry,
  type EntryMeta,
  type Attachment,
  type ImageLayout,
} from "./store";
import { useSyncExternalStore } from "react";
import {
  attachmentError,
  emptyLibrary,
  entryFailure,
} from "@/lib/product-copy";
import { spaces, SpaceTabs, TabRules } from "./tabs";
import { Stream } from "./stream";
import { SingleSelect } from "./select";
import { Button, ButtonRules } from "./button";
import { ComposerRules } from "./composer-design";
import { useAppearance } from "./appearance";
import { Media, mediaId, Preview, undoFile, uploadedMedia } from "./media";
import { Menu } from "./menu";
import { useToast } from "./toast";
import { useProfilePhoto } from "./profile-photo";
import { Controls, Tooltip } from "./controls";
import s from "./workspace.module.css";
import { ScrollArea } from "./scroll-area";
const ThoughtMap = dynamic(() => import("./thought-map"), { ssr: false });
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
        {homeTitle(hour)}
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

// Match the breakpoint where the sidebar becomes icon-only navigation.
const phoneNavigation = "(max-width: 760px)";
function listenNavigationWidth(update: () => void) {
  const media = matchMedia(phoneNavigation);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

function entryHash(item: Entry) {
  return "#entry/" + encodeURIComponent(item.id);
}

// Keep the unsent capture (including local files) independent of page edits.
function useEntryFields() {
  const [body, setBody] = useState("");
  const [meta, setMeta] = useState<EntryMeta>({});
  const [files, setFiles] = useState<File[]>([]);
  const [replyId, setReplyId] = useState<string>();
  const removed = useRef(new Map<string, { file: File; layout?: ImageLayout }>());
  return { body, setBody, meta, setMeta, files, setFiles, replyId, setReplyId, removed };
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
  const [editing, setEditing] = useState<Entry | null>(null);
  const [pageFocus, setPageFocus] = useState<"read" | "edit" | number>("read");
  const entryPage = !!editing || hash.startsWith("#entry/");
  const profile = hash === "#profile";
  const archive = hash === "#archive";
  const [demoArchive, setDemoArchive] = useState<Archived[]>([]);
  const [deletion, setDeletion] = useState<{ rows: Entry[]; page?: boolean; after?: () => void } | null>(null);
  useEffect(() => {
    if (demo) return;
    let running = false;
    const clean = async () => {
      if (running) return;
      running = true;
      try { await purgeArchive(); }
      catch { /* Keep the queue intact and retry on the next sweep. */ }
      finally { running = false; }
    };
    clean();
    const timer = setInterval(clean, 60000);
    return () => clearInterval(timer);
  }, [demo]);
  useEffect(() => {
    if (!demoArchive.length) return;
    const timer = setInterval(() => {
      const expired = demoArchive.filter(row => expiresAt(row) <= Date.now());
      if (!expired.length) return;
      expired.forEach(row => row.snapshot.meta?.files?.forEach(file => URL.revokeObjectURL(file.path)));
      setDemoArchive(rows => rows.filter(row => !expired.includes(row)));
    }, 60000);
    return () => clearInterval(timer);
  }, [demoArchive]);
  const taste = hash === "#taste";
  const tool = taste || archive || profile || entryPage || changelog || hash === "#design-system";
  const theme = useAppearance(hash !== "#design-system");
  const [memories, setMemories] = useState(() => initial.filter(item => item.meta?.memory));
  const [items, setItems] = useState(() => initial.filter(item => !item.meta?.memory));
  useEffect(() => {
    if (demo || typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("workbench:chrome");
    const pending = new Map<string, Promise<Entry | null>>();
    channel.onmessage = async ({data: id}) => {
      if (typeof id !== "string" || !/^[a-f0-9-]{36}$/i.test(id)) return;
      const read = readCapture(id);
      pending.set(id, read);
      try {
        const row = await read;
        if (pending.get(id) !== read || (row && (row.meta?.source !== "Chrome" || row.meta.work))) return;
        setItems(previous => {
          const old = previous.find(item => item.id === id);
          if (old && (old.meta?.source !== "Chrome" || (row && old.revision >= row.revision))) return previous;
          const rest = previous.filter(item => item.id !== id);
          return row ? [row, ...rest] : rest;
        });
      } catch {
        // The next normal workspace load will pick up the committed change.
      } finally {
        if (pending.get(id) === read) pending.delete(id);
      }
    };
    return () => { pending.clear(); channel.close(); };
  }, [demo]);
  const pageItem = editing ?? (entryPage ? items.find(item => entryHash(item) === hash) : null);
  const [returns, setReturns] = useState<Record<string, string>>({});
  function openEntryPage(item: Entry) {
    setReading(null);
    const target = entryHash(item);
    if (location.hash === target) return;
    const previous = items.find(entry => entryHash(entry) === location.hash);
    const destination = previous
      ? noteTitle(previous.meta) || previous.body.trim().split("\n")[0] || "note"
      : view === "Library" && collection ? collection : view;
    setReturns(current => ({ ...current, [target]: destination }));
    location.hash = target;
  }
  function backFromEntry() {
    if (returns[hash]) history.back();
    else location.hash = "";
  }
  const draftSaved = useRef(false);
  const [space, setSpace] = useState<Space>("All");
  const [collapsed, setCollapsed] = useState(false);
  const phone = useSyncExternalStore(
    listenNavigationWidth,
    () => matchMedia(phoneNavigation).matches,
    () => false,
  );
  const shell = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const element = shell.current;
    if (!phone || !viewport || !element) return;
    function fit() {
      if (!element || !viewport || viewport.scale !== 1) return;
      element.style.setProperty("--phone-height", viewport.height + "px");
      element.style.setProperty("--phone-top", viewport.offsetTop + "px");
    }
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
      element.style.removeProperty("--phone-height");
      element.style.removeProperty("--phone-top");
    };
  }, [phone]);
  const [selection,select]=useState<string[]|null>(null);
  const [shared, setShared] = useState<string>();
  const [page, setPage] = useState<View>("Home");
  const view = hash === "#graph" ? "Graph" : page;
  function setView(next: View) {
    select(null);
    if (next === "Graph") location.hash = "graph";
    else {
      if (location.hash === "#graph") location.hash = "";
      setPage(next);
    }
  }
  const [reading, setReading] = useState<Entry | null>(null);
  const [storedSuggestions, setSuggestions] = useState<Suggestion[]>(() => demo
    ? [{a: "5", b: "thought-0", ra: 1, rb: 1, words: ["guitar", "strings"]}]
    : []);
  useEffect(() => {
    if (!cloud || demo || process.env.NEXT_PUBLIC_THOUGHT_SUGGESTIONS !== "1") return;
    let active = true;
    void cloud.from("thought_suggestions").select("a,b,ra,rb,words").then(({data}) => {
      if (active && data) setSuggestions(data);
    });
    return () => { active = false; };
  }, [demo]);
  const previews = usePostPreviews(items, demo);
  const comparisonItems = useMemo(() => items.map(item => {
    const caption = previews.get(item.id)?.caption;
    return caption ? { ...item, body: item.body + "\n" + caption } : item;
  }), [items, previews]);
  const related=useRelated(comparisonItems,demo);
  const suggestions=useMemo(()=>[...related.matches,...storedSuggestions].filter(match=>{
    const a=items.find(i=>i.id===match.a),b=items.find(i=>i.id===match.b);
    return a && b && !a.meta?.hiddenLinks?.includes(b.id) && !b.meta?.hiddenLinks?.includes(a.id);
  }),[items,related.matches,storedSuggestions]);
  const capture = useEntryFields();
  const pageDraft = useEntryFields();
  const { body, setBody, meta, setMeta, files, setFiles, replyId, setReplyId, removed } =
    editing ? pageDraft : capture;
  const [recording, setRecording] = useState(false);
  const sounds = useWorkbenchSounds(recording);

  const replying = items.find((item) => item.id === replyId);
  const [filter, setFilter] = useState<Filter>("All");
  const [search, setSearch] = useState(false);
  const [collection, setCollection] = useState("");
  const [grouping, setGrouping] = useState<Entry | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [finishing, setFinishing] = useState<"done" | "logout" | Entry | null>(null);
  const writing = useRef(false);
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
  const composerCursor = useRef<(() => number) | null>(null);
  const insertMedia = useRef<((ids: string[]) => void) | null>(null);
  const insertRich = useRef<((text: string) => void) | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const canSend = !!(body.trim() || files.length || meta.files?.length);
  const hasContent = canSend || !!(editing?.meta?.draft && meta.draftName && (!editing.revision || editing.meta.nameOnly));
  const dirty = (editing?.revision !== 0 || hasContent) && (
    body !== (editing?.body ?? "") ||
    files.length > 0 ||
    recording ||
    (editing
      ? JSON.stringify(meta) !==
        JSON.stringify({ ...editing.meta, work: !!editing.meta?.work })
      : !!meta.doc));
  const scoped = useMemo(
    () =>
      items
        .filter((i) => space === "All" || space === spaceOf(i.meta))
        .sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated)),
    [items, space],
  );
  const roots = useMemo(() => suggestedRoots(scoped, suggestions), [scoped, suggestions]);
  const target = meta.work;
  const automatic = !replyId && (editing ? !!editing.meta?.draft : target === undefined);
  useEffect(() => {
    if (automatic && dirty && !demo) void import("./embedding").then(m=>m.prepareModel()).catch(()=>{});
  }, [automatic, dirty, demo]);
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
      if (!dirty && !editing) newId.current = undefined;
      else if (!editing) newId.current ??= crypto.randomUUID();
      const pending = editing && capture.body.trim()
        ? [{ body: capture.body, doc: capture.meta.doc, work: capture.meta.work,
            replyId: capture.replyId, newId: newId.current }, ...recovery]
        : recovery;
      const text = recoveryText(pending, dirty ? {
        body, doc: meta.doc, work: target, replyId,
        newId: editing?.revision === 0 ? editing.id : editing ? undefined : newId.current,
      } : undefined);
      if (text) sessionStorage.setItem(recoveryKey, text);
      else sessionStorage.removeItem(recoveryKey);
      setRecoveryError(false);
    } catch {
      setRecoveryError(true);
    }
  }, [dirty, editing, recovery, recoveryKey, body, meta.doc, target, replyId, capture.body, capture.meta, capture.replyId]);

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
  useEffect(() => {
    if (!hash.startsWith("#capture=") || location.hash !== hash) return;
    const share = parseShare(hash);
    history.replaceState(history.state, "", location.pathname + location.search);
    if ("error" in share) {
      notify(share.error === "multiple" ? "Share one web link at a time" : "Couldn’t read the link. Copy it and paste it here.", "error");
      return;
    }
    if (shared || hasContent || busy || recording || editing || replyId) {
      notify("Finish this message, then share the link again", "error");
      return;
    }
    setShared(share.link);
  }, [hash, shared, hasContent, busy, recording, editing, replyId, notify]);
  useEffect(() => {
    if (!saving && !dirty && !capture.body && !capture.files.length) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saving, dirty, capture.body, capture.files.length]);
  function reset() {
    if (!editing) newId.current = undefined;
    removed.current.clear();
    setEditing(null);
    setFinishing(null);
    setSaveError("");
    setBody("");
    setMeta({});
    setFiles([]);
    setReplyId(undefined);
    setEpoch((v) => v + 1);
  }
  function finishEditing() {
    if (!editing || busy || recording) return;
    if (!dirty && !saving) reset();
    else setFinishing("done");
  }
  const leaveEditor = useEffectEvent(() => {
    if (!editing || location.hash === entryHash(editing)) return;
    if (busy || recording || (saving && !hasContent)) {
      location.hash = entryHash(editing);
    } else if (dirty && (!hasContent || saveError)) {
      if (confirm("Discard unsaved changes?")) reset();
      else location.hash = entryHash(editing);
    } else finishEditing();
  });
  const flushEdit = useEffectEvent(() => {
    if (!editing || busy || recording || saving || saveError) return;
    if (dirty && hasContent) void save("autosave");
    else if (finishing && !dirty) {
      if (typeof finishing === "object") beginEdit(finishing);
      else {
        reset();
        if (finishing === "logout") onLogout?.();
      }
    }
    else if (finishing) {
      setFinishing(null);
      location.hash = entryHash(editing);
    }
  });
  // Only one revision can be in flight. Re-evaluate the live page after it
  // completes, including edits typed while the previous revision was saving.
  useEffect(() => {
    if (!editing || busy || recording || saving || saveError || (!dirty && !finishing)) return;
    const timer = window.setTimeout(flushEdit, finishing ? 0 : 600);
    return () => window.clearTimeout(timer);
  }, [editing, body, meta, files, replyId, dirty, busy, recording, saving, saveError, finishing]);
  useEffect(() => {
    const navigate = () => leaveEditor();
    const hide = () => { if (document.hidden) flushEdit(); };
    window.addEventListener("hashchange", navigate);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("hashchange", navigate);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  function mayLeave() {
    return (
      !busy && !recording && (!dirty || confirm("Discard unsaved changes?"))
    );
  }
  function go(next: View, group = "", nextFilter: Filter = "All") {
    if (busy || recording) return;
    if (tool && next !== "Graph") location.hash = "";
    if (tool || next !== view || group !== collection || nextFilter !== filter)
      sounds.sound("navigate");
    setView(next);
    setCollection(group);
    setFilter(nextFilter);
    if (next !== "Stream") scroll.current?.scrollTo(0, 0);
  }
  const switchWorkspace = useEffectEvent((event: KeyboardEvent) => {
    if (event.code !== "KeyL" || !event.shiftKey || !(event.metaKey || event.ctrlKey) ||
      event.altKey || event.isComposing || event.repeat || event.defaultPrevented ||
      document.querySelector("dialog[open]") || (tool && !editing)) return;
    event.preventDefault();
    if (busy || recording || editing) return;
    if (form.current?.contains(event.target as Node)) {
      if (replyId) {
        notify("Replies stay in the same workspace");
        return;
      }
      const work = !target;
      setMeta(prev => ({ ...prev, work, autoSpace: false }));
      notify(work ? "Saving to Clueso" : "Saving to Personal");
    } else changeSpace(space === "Clueso" ? "Personal" : "Clueso");
  });
  useEffect(() => {
    const handle = (event: KeyboardEvent) => switchWorkspace(event);
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  function changeSpace(next: Space) {
    if (busy || recording || next === space) return;
    // Filters only affect reading. Capture follows content or the reply parent.
    sounds.sound("workspace");
    select(null);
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
      const destination = replyMove(hasContent && target !== undefined, !!target, item);
      if (destination && !confirm(`Move your unsent message to ${destination} to reply?`))
        return;
    }
    setReplyId(item.id);
    setMeta((prev) => ({ ...prev, work: !!item.meta?.work }));
    focusComposer();
  }
  function edit(item: Entry) {
    if (busy || recording || finishing) return;
    if (editing?.id === item.id) {
      setReading(null);
      return;
    }
    if (editing && (dirty || saving)) {
      if (hasContent && !saveError) {
        setReading(null);
        setFinishing(item);
        return;
      }
      if (saving || !mayLeave()) return;
    }
    beginEdit(item);
  }
  // Direct links, browser history and connected notes enter the same editor.
  // Leave the keyboard closed until the reader clicks in the document.
  const enterPage = useEffectEvent(() => {
    if (!editing && pageItem && location.hash === entryHash(pageItem)) beginEdit(pageItem, "read");
  });
  useEffect(() => {
    if (editing || !pageItem) return;
    const frame = requestAnimationFrame(() => enterPage());
    return () => cancelAnimationFrame(frame);
  }, [editing, pageItem]);

  function expandComposer() {
    if (editing || busy || recording) return;
    const draft: Entry = {
      id: newId.current ?? crypto.randomUUID(),
      kind: "inbox",
      revision: 0,
      updated: new Date().toISOString(),
      body: "",
      meta: { draft: true, work: !!target, autoSpace: automatic, replyTo: replyId },
    };
    // Move the current capture without posting it or persisting a blank entry.
    beginEdit(draft, composerCursor.current?.() ?? "edit");
    pageDraft.setBody(body);
    pageDraft.setMeta({ ...meta, ...draft.meta });
    pageDraft.setFiles(files);
    newId.current = undefined;
    capture.removed.current.clear();
    capture.setBody("");
    capture.setMeta({});
    capture.setFiles([]);
    capture.setReplyId(undefined);
  }

  function beginEdit(item: Entry, focus: typeof pageFocus = "edit") {
    pageDraft.removed.current.clear();
    setPageFocus(focus);
    setSaveError("");
    setFinishing(null);
    setSearch(false);
    openEntryPage(item);
    pageDraft.setBody(item.meta?.nameOnly ? "" : item.body);
    pageDraft.setMeta({ ...item.meta, work: !!item.meta?.work });
    pageDraft.setFiles([]);
    pageDraft.setReplyId(item.meta?.replyTo);
    setEditing(item.meta?.nameOnly ? { ...item, body: "" } : item);
    setEpoch(v => v + 1);
  }
  async function persist(entry: Entry) {
    if (!demo) await changeEntry(entry);
    const update = entry.meta?.memory ? setMemories : setItems;
    update((prev) => [
      entry,
      ...prev.filter((i) => i.id !== entry.id),
    ]);
  }
  async function dismissReview(item:Entry){
    if(busy||editing?.id===item.id)return;
    setBusy(true);
    try{
      await persist({...item,revision:item.revision+1,meta:{...item.meta,reviewed:true}});
      notify("Removed from morning review");
    }catch(error){notify(entryFailure(error,"other"),"error");}
    finally{setBusy(false)}
  }
  async function mark(item: Entry, key: "attention" | "queued") {
    if (busy || editing?.id === item.id) return;
    setBusy(true);
    try {
      await persist({
        ...item,
        revision: item.revision + 1,
        meta: { ...item.meta, reviewed:false, [key]: !item.meta?.[key] },
      });
      sounds.sound(key);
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
  async function save(action: "send" | "draft" | "autosave" = "send") {
    const background = action === "autosave";
    const draft = background ? !!editing?.meta?.draft : action === "draft";
    if (writing.current || busy || recording || !hasContent) return;
    writing.current = true;
    if (background) {
      setSaveError("");
      setSaving(true);
    } else setBusy(true);
    try {
      const next = await withUploads(files, demo, async uploaded => {
        const kept = [...(meta.files ?? []), ...uploaded.map((file, index) =>
          background ? uploadedMedia(files[index], file) : { ...file, id: mediaId(files[index]) })];
        const work = automatic && (!background || editing?.revision === 0)
          ? await classifyCapture([body, ...kept.map(f => f.name)].join("\n"), items, localEmbedding)
          : !!target;
        const updated = new Date().toISOString();
        const entry: Entry = {
          id: editing?.id ?? (newId.current ??= crypto.randomUUID()),
          kind: editing?.kind ?? "inbox",
          body: body.trim() ? body : kept.map((f) => f.name).join("\n") || meta.draftName || "",
          updated,
          revision: (editing?.revision ?? 0) + 1,
          meta: {
            ...meta,
            nameOnly: draft && !canSend || undefined,
            draftName: !draft && editing?.meta?.draft ? undefined : meta.draftName,
            reviewed:false,
            replyTo: replyId,
            files: kept,
            work,
            autoSpace: automatic || meta.autoSpace,
            draft,
            created:
              editing && !(editing.meta?.draft && !draft)
                ? created(editing)
                : updated,
          },
        };
        await persist(entry);
        return entry;
      });
      const discarded =
        editing?.meta?.files?.filter((f) => !next.meta?.files?.includes(f)) ?? [];
      if (background) {
        // Commit the snapshot without replacing the editor or newer keystrokes.
        // Attachment-only entries use filenames as their stored fallback text.
        setEditing({ ...next, body });
        const committed = (next.meta?.files ?? []).slice(meta.files?.length ?? 0)
          .filter(file => !removed.current.has(mediaId(file)));
        setFiles(current => current.filter(file => !committed.some(saved => mediaId(saved) === mediaId(file))));
        setMeta(current => ({
          ...next.meta,
          draftName: current.draftName,
          doc: current.doc,
          images: current.images,
          replyTo: current.replyTo,
          work: current.autoSpace === meta.autoSpace ? next.meta?.work : current.work,
          autoSpace: next.meta?.autoSpace,
          files: [...(current.files ?? []), ...committed],
        }));
      } else {
        sounds.sound(draft ? "draft" :
          editing && !editing.meta?.draft ? "edit" : replying ? "reply" : "send");
        reset();
        if (editing) backFromEntry();
        if (
          collection &&
          !next.meta?.collections?.includes(collection)
        )
          setCollection("");
        if (view === "Library" && !matches(next, filter))
          setFilter("All");
        if (stream && !editing) focusComposer();
        if (stream && (!editing || editing.meta?.draft) && !draft) {
          requestAnimationFrame(() =>
            document
              .getElementById("message-" + next.id)
              ?.scrollIntoView({ block: "nearest" }),
          );
        }
        if (space !== "All" && space !== spaceOf(next.meta)) {
          setSpace(spaceOf(next.meta));
          setCollection("");
        }
        if (draft) {
          const first =
            !draftSaved.current && !initial.some((i) => i.meta?.draft);
          notify(first ? "Draft saved in Library" : "Draft saved");
          draftSaved.current = true;
        } else if (editing && !editing.meta?.draft) notify("Changes saved");
        else if (automatic) notify("Saved to " + spaceOf(next.meta));
        else if (!stream) notify("Sent to Stream");
      }
      if (demo) discarded.forEach((f) => URL.revokeObjectURL(f.path));
      else
        await removeFiles(discarded).catch(() =>
          notify(
            "Entry updated. Some files couldn’t be removed.",
            "error",
          ),
        );
      return next;
    } catch (error) {
      const message = entryFailure(error, body.trim() ? "text" : "other");
      if (background && editing) {
        setSaveError(message);
        setFinishing(null);
        if (location.hash !== entryHash(editing)) location.hash = entryHash(editing);
      } else {
        sounds.sound("failure");
        notify(message, "error");
      }
    } finally {
      writing.current = false;
      if (background) setSaving(false);
      else setBusy(false);
    }
  }
  function pickMedia() {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.multiple = true;
    picker.onchange = () => {
      if (picker.files?.length) attach(Array.from(picker.files), true);
    };
    picker.click();
  }
  function attach(batch: File[], atCursor = !!editing) {
    const error = attachmentError(batch);
    if (error) return notify(error, "error");
    setFiles((prev) => [...prev, ...batch]);
    if (atCursor) insertMedia.current?.(batch.map(mediaId));
  }
  function adjustImage(id: string, layout: ImageLayout) {
    setMeta(prev => ({ ...prev, images: { ...prev.images, [id]: layout } }));
  }
  // ProseMirror history stores IDs. Retain deleted bytes only for this editing
  // session, separately from the files that autosave persists and cleans up.
  function changeDocument(text: string, doc?: EntryMeta["doc"]) {
    setBody(text);
    for (const file of [...(meta.files ?? []), ...files]) {
      const id = mediaId(file);
      if (!containsMedia(meta.doc, id) || containsMedia(doc, id)) continue;
      const copy = undoFile(file);
      if (copy) removed.current.set(id, { file: copy, layout: meta.images?.[id] });
      removeAttachment(file);
    }
    for (const [id, saved] of removed.current) {
      if (!containsMedia(doc, id)) continue;
      removed.current.delete(id);
      setFiles(prev => [...prev, saved.file]);
      if (saved.layout) adjustImage(id, saved.layout);
    }
    setMeta(prev => ({ ...prev, doc }));
  }
  function removeAttachment(file: Attachment | File) {
    setFiles(prev => prev.filter(other => other !== file));
    setMeta(prev => {
      const images = { ...prev.images };
      delete images[mediaId(file)];
      return { ...prev, images, files: prev.files?.filter(other => other !== file) };
    });
  }
  function deleteThoughts(rows: Entry[]) {
    if (!rows.length || busy || recording || rows.some(i => i.id === editing?.id || i.id === replyId)) return;
    setDeletion({ rows });
  }
  async function confirmDeletion() {
    if (!deletion || busy || writing.current || recording || saving) return;
    setBusy(true);
    try {
      let rows = deletion.rows;
      if (deletion.page) {
        if (!editing || editing.id !== rows[0].id) return;
        // Save what the writer sees, even during the autosave debounce. If the
        // page was cleared, retain the last stored version for recovery.
        const snapshot = dirty && hasContent ? await save("autosave") :
          items.find(item => item.id === editing.id);
        if (!snapshot) return;
        rows = [snapshot];
      }
      const archived = await archiveEntries(rows, demo);
      const ids = new Set(rows.map(row => row.id));
      if (demo) setDemoArchive(prev => [...archived, ...prev]);
      setItems(prev => prev.filter(item => !ids.has(item.id)));
      setMemories(prev => prev.filter(item => !ids.has(item.id)));
      if (collection && library.every(item => ids.has(item.id))) setCollection("");
      if (deletion.page) {
        reset();
        backFromEntry();
      }
      deletion.after?.();
      select(null);
      sounds.sound("delete");
      notify(rows.length === 1 ? "Moved to Archive" : rows.length + " entries moved to Archive");
    } catch (error) {
      notify(error instanceof ArchiveUnavailable
        ? "Archive isn’t set up yet. Nothing was deleted"
        : "Couldn’t confirm deletion. Reload and check Archive", "error");
    } finally {
      setDeletion(null);
      setBusy(false);
    }
  }
  async function restoreArchived(row: Archived) {
    if (busy) return false;
    setBusy(true);
    try {
      const item = await restoreEntry(row, demo);
      const update = item.meta?.memory ? setMemories : setItems;
      update(prev => [item, ...prev.filter(i => i.id !== item.id)]);
      if (demo) setDemoArchive(prev => prev.filter(i => i.id !== item.id));
      notify(item.meta?.memory ? "Reference restored" : item.meta?.draft ? "Draft restored" : "Entry restored");
      return true;
    } catch {
      notify("Couldn’t restore this entry. Reload to check Archive", "error");
      return false;
    } finally {
      setBusy(false);
    }
  }
  function entryMenu(i: Entry) {
    const locked=busy||recording||editing?.id===i.id||replyId===i.id;
    if(stream&&selection) return <input type="checkbox" aria-label={"Select "+i.body.slice(0,60)}
      checked={selection.includes(i.id)} disabled={locked}
      onChange={e=>select(e.target.checked?[...selection,i.id]:selection.filter(id=>id!==i.id))}/>;
    const flag = i.meta?.attention ? "Clear attention" : "Flag for attention";
    const bookmark = i.meta?.queued ? "Remove from queue" : "Add to queue";

    return (
      <Menu
        label={"Actions for " + (noteTitle(i.meta) || i.body.trim().split("\n")[0]).slice(0, 60)}
        changes={theme.components}
        style={theme.style}
        actions={[
          ...(phone && stream ? [{ label:"Reply",run:()=>reply(i),disabled:busy||recording }] : []),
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
          {label:"Delete",icon:"trash-can",separate:true,disabled:locked,run:()=>void deleteThoughts([i])},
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
                <span>{noteTitle(i.meta) || i.body.trim().split("\n")[0]}</span>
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
  const placeholder = editing ? "Write a note…" : replying
    ? "Write a reply…"
    : stream
      ? "Write a message…"
      : "What’s on your mind?";
  const selectionTools = selection && stream ? (
    <div className={s.bulk}>
      <Button size="sm" disabled={busy} onClick={() => select(null)}>Cancel</Button>
      <Button size="sm" variant="outline" disabled={!selection.length || busy}
        onClick={() => deleteThoughts(scoped.filter(i => !i.meta?.draft && selection.includes(i.id)))}>
        Delete {selection.length || ""}
      </Button>
    </div>
  ) : null;
  const sendLabel = replying ? "Send reply" : "Send";
  const actions = (
    <div className={s.tools} data-dictating={recording}>
      <Media
        add={editing ? undefined : attach}
        insert={text => insertRich.current?.(text)}
        work={!!target}
        locked={busy || !!replying}
        change={!editing && target !== undefined && !replying ? work => setMeta(prev => ({ ...prev, work, autoSpace: false })) : undefined}
        active={recording}
        setActive={setRecording}
        demo={demo}
        error={(message) => {
          notify(message, "error");
          focusComposer();
        }}
      />
      <div className={s.submission}>
        {!editing && !recording && (
          <Tooltip label="Open as page">
            <Button size="md" aria-label="Open as page" onClick={expandComposer}
              leading={<Icon name="arrow-up-right" size={16} />} />
          </Tooltip>
        )}
        {editing && !recording && (
          <Tooltip label="Delete">
            <Button
              size="md"
              aria-label="Delete"
              disabled={saving || (!editing.revision && !hasContent)}
              onClick={() => setDeletion({ rows: [editing], page: true })}
              leading={<Icon name="trash-can" size={16} />}
            />
          </Tooltip>
        )}
        {!editing && !recording && hasContent && (
          <Tooltip label="Save draft">
            <Button
              size="md"
              aria-label="Save draft"
              leading={<Icon name="clock" size={16} />}
              onClick={() => save("draft")}
            />
          </Tooltip>
        )}
        {(!editing || (editing.meta?.draft && !recording)) && (
          <Tooltip label={editing && !replying ? "Send to Stream" : sendLabel}>
            <Button
              type={editing ? "button" : "submit"}
              onClick={editing ? () => save() : undefined}
              variant="solid"
              size="md"
              leading={<Icon name="arrow-up" size={16} />}
              className={s.primary}
              disabled={!canSend || recording || (!!editing && saving)}
              aria-label={sendLabel}
            />
          </Tooltip>
        )}
      </div>
    </div>
  );
  const entryForm = (
    <form
      ref={form}
      data-dirty={dirty || recording}
      className={editing ? s.inlineEdit : s.compose}
      onSubmit={(e) => {
        e.preventDefault();
        if (!editing) void save();
        else if (dirty && !saving) void save("autosave");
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
                setMeta(prev => ({ ...prev, replyTo: undefined, work: editing ? prev.work : undefined }));
                focusComposer();
              }}
            />
          </div>
        )}
        <Editor
          key={epoch}
          inline={!!editing}
          autofocus={editing ? pageFocus !== "read" : !phone}
          cursorRef={editing ? undefined : composerCursor}
          initialCursor={editing && typeof pageFocus === "number" ? pageFocus : undefined}
          insertRef={insertRich}
          mediaRef={insertMedia}
          pickMedia={pickMedia}
          media={{
            files: [...(meta.files ?? []), ...files],
            images: meta.images,
            adjust: adjustImage,
            removable: true,
          }}
          placeholder={placeholder}
          disabled={busy}
          quickSend={!phone && stream && !editing}
          body={body}
          doc={meta.doc}
          change={changeDocument}
        />
        {[...(meta.files ?? []), ...files].map(file => {
          const id = mediaId(file);
          if (containsMedia(meta.doc, id)) return null;
          return (
            <Preview key={id} file={file} layout={meta.images?.[id]}
              adjust={layout => adjustImage(id, layout)}
              remove={saving ? undefined : () => removeAttachment(file)} />
          );
        })}
        {!editing && actions}
      </fieldset>
    </form>
  );
  const composerPanel = (
    <div className={s.bottom} style={view === "Graph" ? { display: "none" } : undefined}>
      {!tool && toast}
      {entryForm}
      <ScrollArea className={s.feedback}>
        <div role="status">
          {recoveryError && <span>Couldn’t update recovery. Copy your text before reloading</span>}
          {recovery && recovery.length > 0 && (
            <>
              <span>{recovery[0].work === undefined ? "Unsent" : spaceOf(recovery[0])}{recovery.length > 1 ? ` · ${recovery.length} unsaved` : ""}</span>
              <Button variant="soft" size="sm" onClick={restore}>
                Restore unsaved text
              </Button>
              <Button size="sm" onClick={removeOffer}>
                Discard unsaved text
              </Button>
            </>
          )}
          {busy && "Saving…"}
        </div>
      </ScrollArea>
    </div>
  );
  function reader(item: Entry, modal: boolean) {
    return (
      <EntryReader
        key={item.id}
        item={item}
        destination={returns[hash] ?? page}
        close={modal ? () => setReading(null) : backFromEntry}
        openPage={modal ? () => openEntryPage(item) : undefined}
        edit={() => edit(item)}
        editor={!modal && editing ? {
          form: entryForm,
          actions: <fieldset disabled={busy} inert={busy}>{actions}</fieldset>,
          name: noteTitle(meta) || (item.meta?.draft ? undefined : body.trim().split("\n")[0]),
          override: meta.draftName,
          rename: draftName => setMeta(prev => ({ ...prev, draftName })),
          retry: () => save("autosave"),
          restore: () => beginEdit(editing),
          locked: busy || recording || !!finishing || (saving && !hasContent),
          error: saveError,
          empty: !hasContent,
          saving: saving || dirty,
        } : undefined}
      >
        <Connections
          item={item}
          entries={items}
          suggestions={suggestions}
          changes={theme.components}
          open={modal ? setReading : openEntryPage}
          editingId={modal || dirty || saving ? editing?.id : undefined}
          saveLink={async next => {
            const currentPage = !modal && item.id === next.id;
            if (currentPage) setBusy(true);
            try {
              await persist(next);
              if (currentPage) {
                setEditing(next);
                pageDraft.setMeta({ ...next.meta, work: !!next.meta?.work });
              }
            } finally {
              if (currentPage) setBusy(false);
            }
            if (modal && item.id === next.id) setReading(next);
          }}
        />
      </EntryReader>
    );
  }
  return (
    <Controls changes={theme.components} style={theme.style}>
      <main ref={shell} className={s.shell} data-collapsed={collapsed} style={theme.style}>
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
          phoneControls={phone && (selectionTools ?? (
            <Menu label="Workspace" changes={theme.components} style={theme.style}
              trigger={<button className={s.phoneSpace} aria-label={"Workspace, " + space}>
                {space}<Icon name="chevron-right" size={14} />
              </button>}
              actions={spaces.map(label => ({ label, run: () => changeSpace(label) }))} />
          ))}
          selectMessages={stream && !tool && !busy && !recording && !editing && !replyId ? () => select([]) : undefined}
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
          onLogout={onLogout && (() => {
            if (busy || recording) return;
            if (editing && (dirty || saving) && hasContent && !saveError) setFinishing("logout");
            else if (!editing || (!saving && mayLeave())) onLogout();
          })}
        />
        {!tool && <title>{demo ? "Workbench demo" : "Workbench"}</title>}
        {photo.picker}
        {shared && <SharedCapture url={shared} close={() => setShared(undefined)} persist={persist}
          saved={entry => {
            setShared(undefined);
            if (entry.meta?.memory) {
              location.hash = "taste";
              notify("Saved to Taste");
            } else {
              setSpace("Personal");
              go("Stream");
              notify("Sent to Stream");
              requestAnimationFrame(() => document.getElementById("message-" + entry.id)?.scrollIntoView({ block: "nearest" }));
            }
          }} />}
        {deletion && <DeleteDialog
          rows={deletion.page && editing && hasContent ? [{ ...editing, body, meta }] : deletion.rows}
          attachments={deletion.page ? !!(files.length || meta.files?.length || editing?.meta?.files?.length) : undefined}
          busy={busy || saving} close={() => setDeletion(null)} confirm={confirmDeletion} />}
        {entryPage ? (
          <>
            <title>{pageItem?.meta?.draft ? "Draft · Workbench" : "Entry · Workbench"}</title>
            {toast}
            {pageItem ? editing && reader(pageItem, false) : (
              <div className={s.tool}>
                <p>This entry is unavailable</p>
                <Button variant="outline" onClick={backFromEntry}>Back to {returns[hash] ?? page}</Button>
              </div>
            )}
          </>
        ) : tool && (
          <div className={s.tool}>
            {toast}
            {archive ? <Archive demoRows={demo ? demoArchive : undefined} restore={restoreArchived} busy={busy} /> :
            profile ? <Profile entries={memories} photo={photo.src} demo={demo} persist={persist} notify={notify} /> :
            taste ? <Taste requestDelete={(item, after) => setDeletion({ rows: [item], after })} notes={items} entries={memories} demo={demo} persist={persist} notify={notify} /> :
              changelog ? <Changelog key={hash} feed={feed} target={hash.slice("#changelog/".length)} /> : <SystemTool theme={theme} sounds={sounds} />}
          </div>
        )}
        <div className={s.canvas} hidden={tool} data-stream={stream}>
          {!phone && <header className={s.top}>
            <span>
              {view}
              {demo ? " · Demo" : local ? " · Local preview" : ""}
            </span>
            {selectionTools ?? <div className={s.bulk}>
            {stream&&<Button size="sm" disabled={busy||recording||!!editing||!!replyId} onClick={()=>select([])}>Select</Button>}
            <SpaceTabs
              label="Workspace"
              edits={theme.components.tabs}
              value={space}
              change={changeSpace}
            /></div>}
          </header>}
          {view === "Graph" ? (
            <ThoughtMap scan={space==="Clueso"?undefined:related} key={space} entries={scoped} previews={previews} suggestions={suggestions}
              changes={theme.components} open={setReading} />
          ) : <ScrollArea className={s.scroll} viewport={scroll}>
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
                  {scoped.some(i=>i.meta?.attention)&&section("Needs your attention",scoped.filter(i=>i.meta?.attention),"","Attention")}
                  {cloud&&!demo&&space!=="Clueso"&&<Morning entries={scoped} open={setReading} disabled={busy||recording||!!editing} dismiss={dismissReview}/>}
                  {scoped.some(i=>i.meta?.draft&&!i.meta.attention)&&section("Finish writing",scoped.filter(i=>i.meta?.draft&&!i.meta.attention),"","Drafts")}
                  {scoped.some(i=>i.meta?.queued)&&section("Up next",scoped.filter(i=>i.meta?.queued),"","Queue")}
                  {space!=="Clueso" && related.status && <div role="status">{related.status} {related.status.startsWith("Couldn")&&<Button size="sm" onClick={related.retry}>Retry</Button>}</div>}
                  {roots.length>0&&<section className={s.section}>
                    <h2>Related thoughts <Button size="sm" onClick={()=>go("Graph")}>Open graph</Button></h2>
                    {suggestions.filter(m=>m.evidence&&roots.some(e=>e.id===m.a||e.id===m.b)).slice(0,3).map(m=>{
                      const a=scoped.find(e=>e.id===m.a&&e.revision===m.ra),b=scoped.find(e=>e.id===m.b&&e.revision===m.rb);
                      if(!a||!b||!m.evidence)return null;
                      return <div className={s.pair} key={m.a+m.b}>
                      {[a,b].map((entry,index)=><button key={entry.id} onClick={()=>setReading(entry)}>
                        <Icon name={index?"arrow-turn-left":"note"} size={14}/>
                        <span>{index===0 && m.topic && `Shared topic · ${m.topic} · `}{m.evidence?.[index]}</span>
                      </button>)}</div>
                    })}
                    {!suggestions.some(m=>m.evidence)&&section("Suggested connections",roots,"")}
                  </section>}
                  {section("Pick up where you left off",scoped.filter(i=>!i.meta?.attention&&!i.meta?.queued&&!i.meta?.draft),
                    scoped.length?"Open Stream to see all your thoughts":"Send a message below to get started","All")}
                </>
              ) : stream ? (
                <Stream
                  previews={previews}
                  suggestions={suggestions}
                  items={scoped}
                  showSpace={space === "All"}
                  disabled={busy || recording || !!selection}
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
          </ScrollArea>}
          {!editing && composerPanel}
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
        {reading && reader(reading, true)}
      </main>
    </Controls>
  );
}
