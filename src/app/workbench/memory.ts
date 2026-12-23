import type { Entry } from "./store";

// Stable IDs make simultaneous first saves conflict instead of duplicating a page.
export const pageIds = {
  Taste: "beef6470-59d7-4e5d-8a35-508518aa64bc",
  Writing: "c9239715-e0a2-49c8-aa32-3ec9390d56aa",
  Speaking: "293a8073-aea4-47ed-9835-a7037e0ab422",
} as const;
export type StylePage = keyof typeof pageIds;

// A reminder to review is not itself an observation.
const tasteTag = /(^|\s)#taste\b/gi;

export function hasTasteTag(note: string) {
  return /(?:^|\s)#taste\b/i.test(note);
}

export function toggleTasteTag(note: string) {
  return hasTasteTag(note)
    ? note.replace(tasteTag, "").trim()
    : [note.trimEnd(), "#taste"].filter(Boolean).join("\n");
}

export function reviewObservation(entry: Entry) {
  if (entry.meta?.source !== "Chrome") return entry.body;
  return entry.body.replace(/^https?:\/\/\S+\s*/i, "").replace(tasteTag, "").trim();
}

export function hasObservation(note: string) {
  return !!note.replace(/https?:\/\/\S+|(?:^|\s)#[^\s]+/gi, "").trim();
}

export function suggestions(notes: Entry[], memories: Entry[]) {
  const kept = new Set(memories.map((item) => item.meta?.memory?.sourceId));
  return notes
    .filter(
      ({ id, body, meta }) =>
        !kept.has(id) &&
        !meta?.memory &&
        !meta?.draft &&
        !meta?.work &&
        !meta?.replyTo &&
        body.trim() &&
        (meta?.collections?.some((name) => ["memory","taste"].includes(name.toLowerCase())) ||
          /(?:^|\s)#(?:memory|taste)\b|\bi (?:really )?(?:love|like|prefer|dislike|hate|don't like|don’t like)\b/i.test(
            body,
          )),
    )
    .sort((a, b) => b.updated.localeCompare(a.updated));
}

export function styleEntry(
  page: StylePage,
  markdown: string,
  previous?: Entry,
): Entry {
  const updated = new Date().toISOString();
  return {
    id: previous?.id ?? pageIds[page],
    updated,
    revision: (previous?.revision ?? 0) + 1,
    kind: "note",
    body: "Memory",
    meta: {
      created: previous?.meta?.created ?? updated,
      work: false,
      memory: { page, title: page, url: "", observation: markdown },
    },
  };
}
