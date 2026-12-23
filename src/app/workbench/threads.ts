import type { Entry } from "./store";

export function threadIndex(items: Entry[]) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const roots = new Map<string, Entry>();
  const comments = new Map<string, Entry[]>();
  // Old replies can themselves have replies. Keep IDs intact for search and deep links.
  for (const item of items) {
    if (roots.has(item.id)) continue;
    let cursor = item;
    const path = new Set<string>();
    while (!cursor.meta?.draft && cursor.meta?.replyTo) {
      const known = roots.get(cursor.id);
      if (known) {
        cursor = known;
        break;
      }
      if (path.has(cursor.id)) {
        // Malformed cycles still need a visible entry point.
        cursor = byId.get([...path].sort()[0])!;
        break;
      }
      path.add(cursor.id);
      const parent = byId.get(cursor.meta.replyTo);
      if (!parent || parent.meta?.draft || !!parent.meta?.work !== !!cursor.meta.work) break;
      cursor = parent;
    }
    roots.set(cursor.id, cursor);
    for (const id of path) roots.set(id, cursor);
  }
  const visible = items.filter((item) => {
    const root = roots.get(item.id)!;
    if (item.id === root.id) return true;
    if (!comments.has(root.id)) comments.set(root.id, []);
    comments.get(root.id)!.push(item);
    return false;
  });
  for (const group of comments.values())
    group.sort(
      (a, b) =>
        Date.parse(a.meta?.created ?? a.updated) - Date.parse(b.meta?.created ?? b.updated) ||
        a.id.localeCompare(b.id),
    );
  function grouped(matches: Entry[]) {
    return Array.from(new Set(matches.map((item) => roots.get(item.id) ?? item)));
  }
  return { roots, comments, visible, grouped };
}

export function threadComment(parent: Entry, text: string, id: string, created: string): Entry {
  if (!text.trim() || parent.meta?.draft) throw Error("A comment needs a saved thought and some text");
  return {
    id,
    kind: "inbox",
    body: text.trim(),
    updated: created,
    revision: 1,
    meta: { replyTo: parent.id, work: !!parent.meta?.work, created },
  };
}

export function replyLabel(count: number) {
  return count === 1 ? "1 reply" : count + " replies";
}
