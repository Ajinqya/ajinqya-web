import type { Entry } from "./store";

export function homeTitle(hour: number) {
  if (hour < 5 || hour >= 23) return "What’s on your mind?";
  return (
    "Good " +
    (hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening") +
    ", Ajinkya."
  );
}

type Share = { link: string } | { error: "missing" | "multiple" };

export function parseShare(hash: string): Share {
  const missing = { error: "missing" } as const;
  if (!hash.startsWith("#capture=") || hash.length > 12000) return missing;
  let text = hash.slice(9).trim();
  // Decode only the transport wrapper. Escapes inside the URL belong to the post.
  for (let i = 0; i < 3 && !/https?:\/\//i.test(text); i++) {
    try {
      const decoded = decodeURIComponent(text);
      if (decoded === text) break;
      text = decoded.trim();
    } catch {
      return missing;
    }
  }

  // A share sheet can supply a caption and more than one representation of a Reel.
  const links = new Map<string, string>();
  const candidates =
    text.match(/https?:\/\/[^\s<>"\u200b\u200e\u200f]+/gi) ?? [];
  for (const candidate of candidates) {
    try {
      const url = new URL(candidate);
      if (url.username || url.password || candidate.includes("\\"))
        return missing;
      const reel =
        /^(?:www\.|m\.)?instagram\.com$/i.test(url.host) &&
        /^\/reels?\/([\w-]+)\/?$/.exec(url.pathname);
      const social =
        /^(?:(?:www\.|m\.|mobile\.)?(?:x\.com|twitter\.com|youtube\.com|youtu\.be|pin\.it|instagram\.com)|(?:[a-z]{2,3}\.)?pinterest\.(?:com|co\.uk|com\.au|com\.mx|com\.br|[a-z]{2})|music\.youtube\.com|(?:open\.)?spotify\.com|spotify\.link|spotify\.app\.link|t\.co)$/i.test(
          url.host,
        );
      if (!social && candidates.length === 1 && candidate !== text)
        return missing;
      const key = reel ? "reel:" + reel[1] : url.href;
      if (!links.has(key)) links.set(key, candidate);
    } catch {
      return missing;
    }
  }
  if (links.size > 1) return { error: "multiple" };
  const link = links.values().next().value;
  return link ? { link } : missing;
}

export function sharedLink(hash: string) {
  const result = parseShare(hash);
  return "link" in result ? result.link : undefined;
}

export const browserCaptureSearch = "?via=chrome";

// Only restore an internal destination. The link stays in the fragment
// and never becomes part of the Google redirect URL.
export function loginDestination(path: string) {
  if (["#graph", "#taste", "#profile", browserCaptureSearch].includes(path))
    return path;
  const hash = path.startsWith(browserCaptureSearch)
    ? path.slice(browserCaptureSearch.length)
    : path;
  return sharedLink(hash) ? path : undefined;
}

export type Suggestion = {
  a: string;
  b: string;
  words: string[];
  topic?: string;
  recurring?: string[];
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
