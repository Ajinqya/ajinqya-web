import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const cloud = url && key ? createClient(url, key, {
  auth: { flowType: "pkce" },
}) : null;

export const local = process.env.NODE_ENV === "development" && !url && !key;
export type Entry = { id: string; body: string; kind: "inbox" | "note"; updated: string; revision: number };
const prefix = "workbench:entry:";
const conflict = "This entry changed elsewhere. Copy your edits, then reload before saving.";

export async function listEntries(): Promise<Entry[]> {
  if (local) {
    return Object.keys(localStorage).filter(k => k.startsWith(prefix))
      .map(k => JSON.parse(localStorage.getItem(k)!));
  }
  if (!cloud) throw Error("Storage unavailable");
  const items: Entry[] = [];
  for (;;) {
    const { data, error } = await cloud.from("entries").select("*").order("id")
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
    if ((current ? JSON.parse(current).revision : 0) !== previous) throw Error(conflict);
    if (remove) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(next));
    return;
  }
  if (!cloud) throw Error("Storage unavailable");
  const table = cloud.from("entries");
  const query = previous === 0 ? table.insert(next)
    : (remove ? table.delete() : table.update(next)).eq("id", next.id).eq("revision", previous);
  const { error, data } = await query.select("id");
  if (error) throw error;
  if (!data.length) throw Error(conflict);
}
