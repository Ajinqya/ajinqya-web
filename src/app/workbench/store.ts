import { createClient } from "@supabase/supabase-js";
import type { Task } from "./daily";
import type { JSONContent } from "@tiptap/react";
import { set, get, del } from "idb-keyval";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const cloud =
  url && key
    ? createClient(url, key, {
        auth: { flowType: "pkce" },
      })
    : null;

export const local = process.env.NODE_ENV === "development" && !url && !key;
export type ImageLayout = { align?: "left" | "center" | "right"; caption?: string; width?: number };
export type Attachment = { id?: string; path: string; name: string; type: string };
export type EntryMeta = {
  memory?: { point?: {x:number;y:number}; category?: import("./taste-model").Kind; importKey?: string; title: string; url: string; observation: string; page?: "Taste" | "Writing" | "Speaking"; sourceId?: string };
  links?: string[];
  hiddenLinks?: string[];
  reviewed?: boolean;
  todo?: import("./daily").Todo;
  question?: string;
  feedback?: boolean;
  replyTo?: string;
  created?: string;
  collections?: string[];
  work?: boolean;
  autoSpace?: boolean;
  attention?: boolean;
  queued?: boolean;
  source?: string;
  draft?: boolean;
  draftName?: string;
  nameOnly?: boolean;
  doc?: JSONContent;
  files?: Attachment[];
  images?: Record<string, ImageLayout>;
};
export type Entry = {
  meta?: EntryMeta;
  id: string;
  body: string;
  kind: "inbox" | "note";
  updated: string;
  revision: number;
};
const prefix = "workbench:entry:";
const conflict =
  "This entry changed elsewhere. Copy your changes before you reload";
const bucket = cloud?.storage.from("workbench-files");

const localPhoto = "workbench:profile-photo";
export type PhotoRef = { id: string; key: string | null };

function photoRef(user: { id: string; user_metadata: Record<string, unknown> }): PhotoRef {
  const key = user.user_metadata.workbench_photo;
  // Metadata is editable. It can only name a single photo in this account's folder.
  return { id: user.id, key: typeof key === "string" &&
    /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(key) ? key : null };
}

export async function profilePhoto(): Promise<PhotoRef> {
  if (local) return { id: "Workbench", key: (await get(localPhoto)) ? localPhoto : null };
  const session = (await cloud?.auth.getSession())?.data.session;
  if (!session) throw Error("Signed out");
  return photoRef(session.user);
}

export async function readPhoto({ id, key }: PhotoRef) {
  if (!key) return null;
  if (local) return get<Blob>(localPhoto);
  if (!bucket) throw Error("Unavailable");
  const { data, error } = await bucket.download(`avatars/${id}/${key}`);
  if (error) throw error;
  return data;
}

export async function savePhoto(previous: PhotoRef, photo: Blob | null) {
  if (local) {
    if (photo) await set(localPhoto, photo);
    else await del(localPhoto);
    return { ...previous, key: photo ? localPhoto : null };
  }
  if (!cloud || !bucket) throw Error("Unavailable");
  const { data: { user } } = await cloud.auth.getUser();
  if (!user || user.id !== previous.id || photoRef(user).key !== previous.key)
    throw Error("Account or photo changed");

  const folder = `avatars/${user.id}/`;
  const key = photo ? crypto.randomUUID() : null;
  if (photo) {
    const { error } = await bucket.upload(folder + key, photo, { contentType: photo.type });
    if (error) throw error;
  }
  // Publish the reference before retiring the old file. A lost response may
  // mean the update succeeded, so never delete either file on an ambiguous error.
  const { error } = await cloud.auth.updateUser({ data: { workbench_photo: key } });
  if (error) {
    if (key && error.status && error.status >= 400 && error.status < 500)
      await bucket.remove([folder + key]).catch(() => {});
    throw error;
  }
  if (previous.key) {
    const removed = await bucket.remove([folder + previous.key]).catch(() => null);
    if (!removed || removed.error) return { id: user.id, key, cleanupFailed: true };
  }
  return { id: user.id, key };
}

async function upload(file: File) {
  const path = crypto.randomUUID();
  if (local) await set(path, file);
  else {
    if (!bucket) throw Error("Unavailable");
    const { error } = await bucket.upload(path, file);
    if (error) throw error;
  }
  return { path, name: file.name, type: file.type };
}

export async function download(file: Attachment): Promise<Blob> {
  if (file.path.startsWith("blob:")) return (await fetch(file.path)).blob();
  if (local) {
    const blob = await get<Blob>(file.path);
    if (!blob) throw Error("Missing attachment");
    return blob;
  }
  if (!bucket) throw Error("Unavailable");
  const { data, error } = await bucket.download(file.path);
  if (error) throw error;
  return data;
}

export async function removeFiles(files: Attachment[]) {
  if (!files.length) return;
  if (local) await Promise.all(files.map((f) => del(f.path)));
  else if (bucket) {
    const { error } = await bucket.remove(files.map((f) => f.path));
    if (error) throw error;
  }
}

// Only roll back files created by this attempt. A lost response may be a
// successful commit, so in that case the references take priority over cleanup.
export async function withUploads(
  files: File[], demo: boolean, commit: (uploaded: Attachment[]) => Promise<Entry>,
) {
  const uploaded: Attachment[] = [];
  try {
    for (const file of files) {
      uploaded.push(demo
        ? { name: file.name, type: file.type, path: URL.createObjectURL(file) }
        : await upload(file));
    }
    return await commit(uploaded);
  } catch (error) {
    if (!(error instanceof UnconfirmedWrite)) {
      if (demo) uploaded.forEach(file => URL.revokeObjectURL(file.path));
      else await removeFiles(uploaded).catch(() => {});
    }
    throw error;
  }
}

// A Chrome window signals only an ID. The receiving desk reads the committed row
// from its own storage, so no private note content travels on the channel.
export function announceCapture(entry: Entry) {
  try {
    const channel = new BroadcastChannel("workbench:chrome");
    channel.postMessage(entry.id);
    channel.close();
  } catch {
    // A notification failure must not turn a successful write into a retry.
  }
}

export async function readCapture(id: string): Promise<Entry | null> {
  if (local) {
    const row = JSON.parse(localStorage.getItem(prefix + id) ?? "null");
    return row && !row.deleted_at ? row : null;
  }
  if (!cloud) throw Error("Storage unavailable");
  const { data, error } = await cloud.from("entries").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listEntries(): Promise<Entry[]> {
  if (local) {
    return localEntries().filter((e): e is Entry => !("deleted_at" in e));
  }
  const db = cloud;
  if (!db) throw Error("Storage unavailable");
  return readPages<Entry>(after => {
    const page = db.from("entries").select("*").order("id").limit(500);
    return after ? page.gt("id", after) : page;
  });
}

// Keep the popup independent of note bodies and files. Only ask for
// collection names in the space the user is saving to.
export async function captureCollections(): Promise<string[]> {
  const names = new Set<string>();
  function collect(groups: unknown) {
    if (!Array.isArray(groups)) return;
    for (const name of groups) if (typeof name === "string" && name.trim()) names.add(name);
  }
  if (local) {
    for (const { meta } of await listEntries()) {
      if (!meta?.work && !meta?.memory)
        collect(meta?.collections);
    }
  } else {
    const db = cloud;
    if (!db) throw Error("Storage unavailable");
    const rows = await readPages<{ id: string; collections: unknown }>(after => {
      const page = db.from("entries").select("id,collections:meta->collections")
        .not("meta->collections", "is", null)
        .or("meta->>work.is.null,meta->>work.eq.false")
        .is("meta->memory", null)
        .order("id").limit(500);
      return after ? page.gt("id", after) : page;
    });
    for (const row of rows) collect(row.collections);
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

async function readPages<T extends { id: string }>(
  read: (after?: string) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const items: T[] = [];
  for (;;) {
    // Offset pages shift when another device adds or removes an earlier row.
    const last = items.at(-1);
    const { data, error } = await read(last?.id);
    if (error) throw error;
    if (!data) throw Error("Storage unavailable");
    if (!data.length) return items;
    if (last && data[0].id <= last.id) throw Error("Entry list did not advance");
    items.push(...data);
  }
}

// A lost response can mean the database committed the attachment references.
export class UnconfirmedWrite extends Error {}

export async function changeEntry(next: Entry) {
  const previous = next.revision - 1;
  if (local) {
    const k = prefix + next.id;
    function write() {
      const current = localStorage.getItem(k);
      if ((current ? JSON.parse(current).revision : 0) !== previous)
        throw Error(conflict);
      localStorage.setItem(k, JSON.stringify(next));
    }
    return navigator.locks ? navigator.locks.request(k, write) : write();
  }
  if (!cloud) throw Error("Storage unavailable");
  const uncertain = new UnconfirmedWrite(
    "Couldn't confirm the change. Reload and check the entry before trying again",
  );
  const lostResponse = (): never => { throw uncertain; };
  const table = cloud.from("entries");
  const query =
    previous === 0
      ? table.insert(next)
      : table.update(next)
          .eq("id", next.id)
          .eq("revision", previous);
  let { error, data } = await Promise.resolve(query.select("id")).catch(lostResponse);
  if (error?.code === "PGRST204" && error.message.includes("meta")) {
    const meta = next.meta;
    if (
      meta?.memory ||
      meta?.doc ||
      meta?.files?.length ||
      meta?.draft ||
      meta?.links ||
      meta?.hiddenLinks ||
      meta?.reviewed || meta?.todo || meta?.question || meta?.feedback ||
      meta?.replyTo ||
      meta?.collections?.length ||
      meta?.work ||
      meta?.attention ||
      meta?.queued
    )
      throw Error("Update Workbench storage first. Your text is still here.");
    const plain = { ...next };
    delete plain.meta;
    const retry = cloud.from("entries");
    ({ error, data } = await Promise.resolve((
      previous === 0
        ? retry.insert(plain)
        : retry.update(plain).eq("id", next.id).eq("revision", previous)
    ).select("id")).catch(lostResponse));
  }
  if (error?.code === "23505") throw Error(conflict);
  if (error || !data) throw uncertain;
  if (!data.length) throw Error(conflict);
}

// A reviewed list is one insert. Keep the draft IDs on retry so a lost
// response can never turn the same confirmation into duplicate tasks.
export async function insertTasks(drafts: Task[], demo: boolean) {
  const updated = new Date().toISOString();
  const rows = drafts.map(({id,meta,body,kind}) => ({
    id, body, kind, updated, revision: 1,
    meta: { ...meta, todo: { ...meta.todo, title: meta.todo.title.trim() } },
  }));
  if (!rows.length || demo) return rows;
  if (local) {
    const written: string[] = [];
    try {
      for (const row of rows) {
        const key = prefix + row.id;
        if (localStorage.getItem(key) !== null) throw Error(conflict);
        localStorage.setItem(key, JSON.stringify(row));
        written.push(key);
      }
    } catch (error) {
      for (const key of written) localStorage.removeItem(key);
      throw error;
    }
  } else {
    if (!cloud) throw Error("Storage unavailable");
    const { error, data } = await cloud.from("entries").insert(rows).select("id");
    if (error || data?.length !== rows.length) throw new UnconfirmedWrite();
  }
  return rows;
}

export class ArchiveUnavailable extends Error {}
export type Archived = { id: string; deleted_at: string; snapshot: Entry };
export const expiresAt = (row: Archived) => Date.parse(row.deleted_at) + 30 * 86400000;

function localEntries(): (Entry | Archived)[] {
  return Object.keys(localStorage).filter(k => k.startsWith(prefix))
    .map(k => JSON.parse(localStorage.getItem(k)!)).filter(Boolean);
}

function withEntryLock<T>(id: string, work: (key: string) => Promise<T>) {
  const key = prefix + id;
  return navigator.locks ? navigator.locks.request(key, () => work(key)) : work(key);
}

export async function archiveEntries(entries: Entry[], demo: boolean): Promise<Archived[]> {
  if (!entries.length) return [];
  const deleted_at = new Date().toISOString();
  const rows = entries.map(snapshot => ({ id: snapshot.id, deleted_at, snapshot }));
  if (demo) return rows;
  if (local) {
    // Acquire in ID order and verify the entire selection before writing.
    if (new Set(rows.map(row => row.id)).size !== rows.length) throw Error(conflict);
    const ordered = rows.toSorted((a, b) => a.id.localeCompare(b.id));
    const commit = async (index: number): Promise<void> => {
      const row = ordered[index];
      if (!row) {
        const written: Archived[] = [];
        try {
          for (const item of rows) {
            localStorage.setItem(prefix + item.id, JSON.stringify(item));
            written.push(item);
          }
        } catch (error) {
          for (const item of written) localStorage.setItem(prefix + item.id, JSON.stringify(item.snapshot));
          throw error;
        }
        return;
      }
      await withEntryLock(row.id, async key => {
        const current = JSON.parse(localStorage.getItem(key) ?? "null");
        if (current?.revision !== row.snapshot.revision) throw Error(conflict);
        row.snapshot = current;
        await commit(index + 1);
      });
    };
    await commit(0);
    return rows;
  }
  if (!cloud) throw Error("Storage unavailable");
  const { error, data } = await cloud.rpc("archive_workbench_entries", {
    targets: entries.map(({ id, revision }) => ({ id, revision })),
  });
  // Never fall back to a hard delete on an older database.
  if (error?.code === "PGRST202") throw new ArchiveUnavailable();
  if (error || data !== entries.length) throw Error(conflict);
  return rows;
}

export async function listArchive(): Promise<Archived[]> {
  if (local) return localEntries().filter((e): e is Archived => "deleted_at" in e);
  if (!cloud) throw Error("Storage unavailable");
  const rows: Archived[] = [];
  for (;;) {
    const page = cloud.from("workbench_archive").select("*").order("id").limit(500);
    const last = rows.at(-1);
    const { data, error } = await (last ? page.gt("id", last.id) : page);
    if (error || !data || (last && data.length && data[0].id <= last.id)) throw Error("Archive unavailable");
    if (!data.length) return rows;
    rows.push(...data);
  }
}

export async function restoreEntry(row: Archived, demo: boolean): Promise<Entry> {
  if (cloud && !demo) {
    const { data, error } = await cloud.rpc("restore_workbench_entry", {
      target: row.id, deleted: row.deleted_at,
    });
    if (error || !data) throw Error(conflict);
    return data;
  }
  const restored = { ...row.snapshot, revision: row.snapshot.revision + 2 };
  if (demo && Date.now() < expiresAt(row)) return restored;
  if (!local || demo) throw Error(conflict);
  return withEntryLock(row.id, async key => {
    const current: Archived = JSON.parse(localStorage.getItem(key) ?? "null");
    if (current?.deleted_at !== row.deleted_at || current.snapshot.revision !== row.snapshot.revision || !(Date.now() < expiresAt(current))) throw Error(conflict);
    const next = { ...current.snapshot, revision: current.snapshot.revision + 2 };
    localStorage.setItem(key, JSON.stringify(next));
    return next;
  });
}

export async function purgeArchive() {
  if (!local) {
    if (!cloud || !bucket) return;
    const queue = cloud.from("workbench_expired_files");
    const { data, error } = await queue.select("path").limit(100);
    if (error) throw error;
    const paths = data.map(row => row.path).filter(path => /^[0-9a-f-]{36}$/i.test(path));
    if (!paths.length) return;
    const removed = await bucket.remove(paths);
    if (removed.error) throw removed.error;
    const ack = await cloud.from("workbench_expired_files").delete().in("path", paths);
    if (ack.error) throw ack.error;
    return;
  }
  for (const row of await listArchive()) {
    if (!(expiresAt(row) <= Date.now())) continue;
    await withEntryLock(row.id, async key => {
      const current: Archived = JSON.parse(localStorage.getItem(key) ?? "null");
      if (current?.deleted_at !== row.deleted_at || !(expiresAt(current) <= Date.now())) return;
      // Never let a malformed attachment path erase profile or shared files.
      const used = new Set(localEntries().filter(e => e.id !== row.id)
        .flatMap(e => ("snapshot" in e ? e.snapshot : e).meta?.files?.map(file => file.path) ?? []));
      await removeFiles((current.snapshot.meta?.files ?? []).filter(file =>
        /^[0-9a-f-]{36}$/i.test(file.path) && !used.has(file.path)));
      localStorage.removeItem(key);
    });
  }
}
