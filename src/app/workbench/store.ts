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
export type Attachment = { path: string; name: string; type: string };
export type EntryMeta = {
  replyTo?: string;
  created?: string;
  collections?: string[];
  work?: boolean;
  attention?: boolean;
  queued?: boolean;
  source?: string;
  draft?: boolean;
  doc?: JSONContent;
  files?: Attachment[];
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
  "This entry changed elsewhere. Copy your edits, then reload before saving.";
const bucket = cloud?.storage.from("workbench-files");

export async function upload(file: File) {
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

export async function listEntries(): Promise<Entry[]> {
  if (local) {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith(prefix))
      .map((k) => JSON.parse(localStorage.getItem(k)!));
  }
  if (!cloud) throw Error("Storage unavailable");
  const items: Entry[] = [];
  for (;;) {
    const { data, error } = await cloud
      .from("entries")
      .select("*")
      .order("id")
      .range(items.length, items.length + 499);
    if (error) throw error;
    items.push(...data);
    if (data.length < 500) return items;
  }
}

export async function changeEntry(next: Entry, remove = false) {
  const previous = next.revision - 1;
  if (local) {
    const k = prefix + next.id;
    const current = localStorage.getItem(k);
    if ((current ? JSON.parse(current).revision : 0) !== previous)
      throw Error(conflict);
    if (remove) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(next));
    return;
  }
  if (!cloud) throw Error("Storage unavailable");
  const table = cloud.from("entries");
  const query =
    previous === 0
      ? table.insert(next)
      : (remove ? table.delete() : table.update(next))
          .eq("id", next.id)
          .eq("revision", previous);
  let { error, data } = await query.select("id");
  if (error?.code === "PGRST204" && error.message.includes("meta") && !remove) {
    const meta = next.meta;
    if (
      meta?.doc ||
      meta?.files?.length ||
      meta?.draft ||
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
    ({ error, data } = await (
      previous === 0
        ? retry.insert(plain)
        : retry.update(plain).eq("id", next.id).eq("revision", previous)
    ).select("id"));
  }
  if (error) throw error;
  if (!data?.length) throw Error(conflict);
}
