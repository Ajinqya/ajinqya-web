import type { Entry } from "../app/workbench/store";

export const contextLimit = 24;
export const textLimit = 24000;

export function personalText(entry: Entry) {
  const meta = entry.meta;
  return !!meta &&
    (meta.work === false || meta.work === undefined) &&
    !meta.draft && !meta.replyTo &&
    (meta.files === undefined || (Array.isArray(meta.files) && meta.files.length === 0)) &&
    typeof entry.body === "string" && !!entry.body.trim();
}

export function eligible(entry: Entry, collection: string) {
  return !!collection && Array.isArray(entry.meta?.collections) &&
    entry.meta.collections.includes(collection) && personalText(entry);
}

type Selection = { id: string; revision: number };

export function staleSelection(entries: Entry[], selected: Selection[]) {
  return new Set(selected.filter(item => !entries.some(entry =>
    entry.id === item.id && entry.revision === item.revision && personalText(entry)
  )).map(item => item.id));
}

export function validSelection(list: Selection[]) {
  return Array.isArray(list) && list.length > 0 && list.length <= contextLimit &&
    list.every(item => typeof item?.id === "string" &&
      /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(item.id) &&
      Number.isSafeInteger(item.revision) && item.revision > 0) &&
    new Set(list.map(item => item.id)).size === list.length;
}

// Never forward raw database rows, rich text, user identifiers or file metadata.
export function reviewedNotes(rows: Entry[], selection: Selection[], collection?: string) {
  if (!validSelection(selection) || !Array.isArray(rows) || rows.length !== selection.length)
    return null;
  const notes = [];
  let length = 0;
  for (const item of selection) {
    const row = rows.find(r => r.id === item.id);
    if (!row || row.revision !== item.revision || !personalText(row)) return null;
    if (collection !== undefined && !eligible(row, collection)) return null;
    length += row.body.length;
    if (length > textLimit) return null;
    notes.push({ text: row.body, queued: row.meta?.queued === true, updated: row.updated });
  }
  return notes;
}

export function snapshot(rows: Entry[], selection: Selection[], collection: string) {
  const notes = reviewedNotes(rows, selection, collection);
  return collection && notes ? { collection, notes } : null;
}
