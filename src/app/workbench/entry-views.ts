import type { Entry, EntryMeta } from "./store";

function firstHeading(node: EntryMeta["doc"]): string | undefined {
  if (!node) return;
  if (node.type === "heading" && node.attrs?.level === 1) {
    return node.content?.map(child => child.type === "hardBreak" ? " " : child.text ?? "")
      .join("").trim() || undefined;
  }
  for (const child of node.content ?? []) {
    const heading = firstHeading(child);
    if (heading) return heading;
  }
}

// Only explicit names are stored. Derived titles follow edits, reordering and undo.
export function noteTitle(meta?: EntryMeta) {
  return meta?.draftName || firstHeading(meta?.doc);
}

const headerLimit = 60;
const characters = new Intl.Segmenter(undefined, { granularity: "grapheme" });

const words = new Intl.Segmenter(undefined, { granularity: "word" });

export function headerTitle(title = "", fits?: (text: string) => boolean) {
  if (title.length <= headerLimit && (!fits || fits(title))) return title;
  const ends = [0];
  for (const { index, segment } of characters.segment(title)) {
    ends.push(index + segment.length);
    if (ends.length > headerLimit + 1) break;
  }
  if (ends.length <= headerLimit + 1 && (!fits || fits(title))) return title;

  // Reserve room for the ellipsis, even when the header shrinks on mobile.
  let low = 0;
  let high = Math.min(ends.length - 2, headerLimit - 1);
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (!fits || fits(title.slice(0, ends[mid]) + "…")) low = mid;
    else high = mid - 1;
  }
  const cut = ends[low];
  const word = words.segment(title).containing(cut);
  // Only fall back to a grapheme boundary for a single oversized word.
  const end = word?.isWordLike && word.index > 0 && word.index < cut ? word.index : cut;
  return title.slice(0, end).trimEnd() + "…";
}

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

export type Recovery = Pick<Entry, "body"> & Pick<EntryMeta, "doc" | "work" | "question" | "feedback"> & {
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
      item.meta?.draftName ?? "",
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

export function containsMedia(doc: EntryMeta["doc"], id: string): boolean {
  return !!doc && ((doc.type === "workbenchMedia" && doc.attrs?.id === id) ||
    !!doc.content?.some(child => containsMedia(child, id)));
}
