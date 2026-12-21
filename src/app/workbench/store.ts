import { createClient } from "@supabase/supabase-js";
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
  memory?: { title: string; url: string; observation: string; page?: "Taste" | "Writing" | "Speaking"; sourceId?: string };
  links?: string[];
  hiddenLinks?: string[];
  reviewed?: boolean;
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

export async function listEntries(): Promise<Entry[]> {
  if (local) {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith(prefix))
      .map((k) => JSON.parse(localStorage.getItem(k)!));
  }
  if (!cloud) throw Error("Storage unavailable");
  const items: Entry[] = [];
  for (;;) {
    // Offset pages shift when another device adds or removes an earlier row.
    const page = cloud.from("entries").select("*").order("id").limit(500);
    const last = items.at(-1);
    const { data, error } = await (last ? page.gt("id", last.id) : page);
    if (error) throw error;
    if (!data.length) return items;
    if (last && data[0].id <= last.id) throw Error("Entry list did not advance");
    items.push(...data);
  }
}

// A lost response can mean the database committed the attachment references.
export class UnconfirmedWrite extends Error {}

export async function changeEntry(next: Entry, remove = false) {
  const previous = next.revision - 1;
  if (local) {
    const k = prefix + next.id;
    function write() {
      const current = localStorage.getItem(k);
      if ((current ? JSON.parse(current).revision : 0) !== previous)
        throw Error(conflict);
      if (remove) localStorage.removeItem(k);
      else localStorage.setItem(k, JSON.stringify(next));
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
      : (remove ? table.delete() : table.update(next))
          .eq("id", next.id)
          .eq("revision", previous);
  let { error, data } = await Promise.resolve(query.select("id")).catch(lostResponse);
  if (error?.code === "PGRST204" && error.message.includes("meta") && !remove) {
    const meta = next.meta;
    if (
      meta?.memory ||
      meta?.doc ||
      meta?.files?.length ||
      meta?.draft ||
      meta?.links ||
      meta?.hiddenLinks ||
      meta?.reviewed ||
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
