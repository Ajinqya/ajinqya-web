import type { Entry } from "./store";

export const kinds = [
  "Visual",
  "Typeface",
  "Film",
  "Song",
  "Video",
  "Article",
  "Other",
] as const;
export type Kind = (typeof kinds)[number];

export function kindOf(item: Entry): Kind {
  const saved = item.meta?.memory?.category;
  return (
    saved ??
    inferKind(item.meta?.memory?.url ?? "", item.meta?.files?.[0]?.type)
  );
}
export function inferKind(url: string, type?: string): Kind {
  if (type?.startsWith("video/")) return "Video";
  if (type?.startsWith("image/")) return "Visual";
  if (URL.canParse(url)) {
    const host = new URL(url).hostname;
    if (/(^|\.)(spotify\.com|music\.apple\.com)$/.test(host)) return "Song";
    if (/(^|\.)(youtube\.com|youtu\.be)$/.test(host)) return "Video";
    if (/(^|\.)(pinterest\.com|pin\.it|instagram\.com)$/.test(host))
      return "Visual";
  }
  return "Other";
}

export function planImport(files: File[], entries: Entry[]) {
  const known = new Set(entries.map((e) => e.meta?.memory?.importKey));
  const ready: { file: File; collection: string; key: string }[] = [];
  const skipped: string[] = [];
  for (const file of files) {
    const parts = (file.webkitRelativePath || file.name).split("/");
    if (parts.some((part) => part.startsWith("."))) continue;
    const collection = parts.at(-2) || "Imported";
    const key = JSON.stringify([
      collection,
      file.name,
      file.size,
      file.lastModified,
    ]);
    const reason =
      !/^(image|video)\//.test(file.type) || !file.size
        ? "Unsupported file"
        : file.size > 20 * 1024 * 1024
          ? "Over 20 MB"
          : known.has(key)
            ? "Already imported"
            : "";
    if (reason) skipped.push(file.name + " · " + reason);
    else {
      known.add(key);
      ready.push({ file, collection, key });
    }
  }
  return { ready, skipped };
}

export const orders = [
  "Newest first",
  "Oldest first",
  "Recently updated",
  "Title A–Z",
] as const;
export function referenceTitle(item: Entry) {
  const memory = item.meta!.memory!;
  const title = memory.title.trim();
  if (title && title !== item.meta?.files?.[0]?.name) return title;
  if (URL.canParse(memory.url)) {
    const host = new URL(memory.url).hostname.replace(/^www\./, "");
    if (host) return host;
  }
  return item.meta?.collections?.[0] || "Untitled";
}

export function compareReferences(order: (typeof orders)[number]) {
  const byTitle = new Intl.Collator("en", {
    numeric: true,
    sensitivity: "base",
  });
  return (a: Entry, b: Entry) => {
    const created = (a.meta?.created ?? a.updated).localeCompare(
      b.meta?.created ?? b.updated,
    );
    if (order === "Title A–Z")
      return byTitle.compare(referenceTitle(a), referenceTitle(b)) || -created;
    if (order === "Recently updated") return b.updated.localeCompare(a.updated);
    return order === "Oldest first" ? created : -created;
  };
}
