import type { Entry, EntryMeta } from "./store";

export function dictatedText(before: string, text: string, after: string) {
  return (
    (/\S$/.test(before) ? " " : "") +
    text.trim() +
    (/^\S/.test(after) ? " " : "")
  );
}

export const filters = [
  "All",
  "Drafts",
  "Links",
  "Files",
  "Attention",
  "Queue",
] as const;
export type Filter = (typeof filters)[number];

function linkedUrl(node: EntryMeta["doc"]): string | undefined {
  for (const mark of node?.marks ?? []) {
    const href = mark.attrs?.href;
    if (mark.type === "link" && typeof href === "string" &&
        /^https?:\/\//i.test(href) && URL.canParse(href)) return href;
  }
  for (const child of node?.content ?? []) {
    const href = linkedUrl(child);
    if (href) return href;
  }
}

export const urlOf = (item: Entry) =>
  linkedUrl(item.meta?.doc) ?? item.body.match(/https?:\/\/[^\s]+/i)?.[0];

export type Recovery = Pick<Entry, "body"> & Pick<EntryMeta, "doc" | "work"> & {
  formatting?: boolean;
  note?: boolean;
  replyId?: string;
  newId?: string;
};

export function readRecovery(raw: string | null): Recovery[] {
  if (!raw) return [];
  const data = JSON.parse(raw);
  // Older tabs stored one object.
  const list = Array.isArray(data) ? data : [data];
  if (list.some(item => typeof item?.body !== "string")) throw Error("Invalid recovery");
  return list;
}

// Only the current composer can replace its own text. Earlier offers survive.
export function recoveryText(pending: Recovery[], current?: Recovery) {
  const list = current?.body.trim() ? [current, ...pending] : pending;
  return list.length ? JSON.stringify(list) : null;
}

export const spaceOf = (meta?: EntryMeta) =>
  meta?.work ? "Clueso" : "Personal";

export function replyMove(hasContent: boolean, work: boolean, parent: Entry) {
  if (!hasContent || work === !!parent.meta?.work) return null;
  return spaceOf(parent.meta);
}

export const created = (item: Entry) => item.meta?.created ?? item.updated;

export function matches(item: Entry, filter: Filter) {
  switch (filter) {
    case "Attention":
      return item.meta?.attention;
    case "Queue":
      return item.meta?.queued;
    case "Drafts":
      return item.meta?.draft;
    case "Links":
      return !!urlOf(item);
    case "Files":
      return !!item.meta?.files?.length;
    case "All":
      return true;
  }
}

export function searchEntries(items: Entry[], query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return items;
  return items.filter((item) =>
    [
      item.body,
      ...(item.meta?.files ?? []).map((f) => f.name),
      ...(item.meta?.collections ?? []),
    ].some((value) => value.toLowerCase().includes(term)),
  );
}

export function streamDays(items: Entry[]) {
  const ordered = items
    .filter((item) => !item.meta?.draft)
    .sort((a, b) => Date.parse(created(a)) - Date.parse(created(b)));
  const days: Entry[][] = [];
  let last = "";
  for (const item of ordered) {
    const day = new Date(created(item)).toDateString();
    if (last !== day) days.push([]);
    days[days.length - 1].push(item);
    last = day;
  }
  return days;
}

export function clusterMessages(day: Entry[]) {
  const clusters: Entry[][] = [];
  for (const item of day) {
    const last = clusters.at(-1);
    const previous = last?.at(-1);
    if (
      last &&
      previous &&
      !item.meta?.replyTo &&
      spaceOf(previous.meta) === spaceOf(item.meta) &&
      Date.parse(created(item)) - Date.parse(created(previous)) < 5 * 60_000
    ) {
      last.push(item);
    } else {
      clusters.push([item]);
    }
  }
  return clusters;
}

export function collectionNames(items: Entry[]) {
  return [...new Set(items.flatMap((i) => i.meta?.collections ?? []))].sort(
    (a, b) => a.localeCompare(b),
  );
}
