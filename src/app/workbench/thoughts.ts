import type { Entry } from "./store";

export function homeTitle(hour: number) {
  if (hour < 5 || hour >= 23) return "What’s on your mind?";
  return (
    "Good " +
    (hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening") +
    ", Ajinkya."
  );
}

export function sharedLink(hash: string) {
  if (!hash.startsWith("#capture=") || hash.length > 12000) return;
  try {
    const text = decodeURIComponent(hash.slice(9)).trim();
    const url = new URL(text);
    if (
      /^https?:\/\//i.test(text) &&
      !url.username &&
      !url.password &&
      !/\s/.test(text)
    )
      return text;
  } catch {
    return;
  }
}

export type Suggestion = {
  a: string;
  b: string;
  words: string[];
  topic?: string;
  evidence?: [string, string];
  ra: number;
  rb: number;
};

export function connections(
  root: Entry,
  entries: Entry[],
  suggestions: Suggestion[],
) {
  if (root.meta?.draft) return [];
  return entries
    .filter(
      (e) =>
        e.id !== root.id &&
        !e.meta?.draft &&
        !!e.meta?.work === !!root.meta?.work,
    )
    .map((entry) => {
      const reply =
        root.meta?.replyTo === entry.id
          ? "In reply to"
          : entry.meta?.replyTo === root.id
            ? "Reply"
            : "";
      const owner = root.meta?.links?.includes(entry.id)
        ? root
        : entry.meta?.links?.includes(root.id)
          ? entry
          : undefined;
      const match = suggestions.find(
        (s) =>
          (s.a === root.id &&
            s.ra === root.revision &&
            s.b === entry.id &&
            s.rb === entry.revision) ||
          (s.b === root.id &&
            s.rb === root.revision &&
            s.a === entry.id &&
            s.ra === entry.revision),
      );
      return {
        entry,
        owner,
        reason: reply || (owner ? "Linked" : ""),
        words: match?.words,
        ...(match?.evidence
          ? {
              topic: match.topic,
              excerpt: match.evidence[match.a === root.id ? 1 : 0],
            }
          : {}),
      };
    });
}

// Show one recent starting point per pair. The preview reveals the other end.
export function suggestedRoots(entries: Entry[], matches: Suggestion[]) {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const ids = new Set<string>();
  for (const match of matches) {
    const a = byId.get(match.a);
    const b = byId.get(match.b);
    if (!a || !b || a.meta?.work || b.meta?.work) continue;
    const node = connections(a, [b], [match])[0];
    if (node?.words && !node.reason) {
      ids.add(a.updated >= b.updated ? a.id : b.id);
    }
  }
  return entries.filter((entry) => ids.has(entry.id)).slice(0, 3);
}
