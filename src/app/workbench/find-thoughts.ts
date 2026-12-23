import type { Entry } from "./store";
import type { Suggestion } from "./thoughts";
// Commands never depend on a matching thought or a model download.
export function matchesFeedbackCommand(query: string) {
  const input = query
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, " ");
  return [
    "give feedback",
    "feedback",
    "workbench feedback",
    "send feedback",
    "report a bug",
    "report bug",
    "bug report",
    "suggest an improvement",
  ].some((command) => command.startsWith(input));
}
type SearchOptions = { start?: number; end?: number; work?: boolean };
const filler =
  /\b(?:please|find|show|me|i|my|all|anything|everything|on|about|associated|with|for|from|that|this|the|and|or|of|a|an|to|in|related|thoughts?|projects?|notes?|what|did|have|was|which|decide|we|you|is|are|it|said|how|when|were|do)\b/gi;
export function interpret(query: string, day: string) {
  const options: SearchOptions = {};
  const midnight = Date.parse(day + "T00:00+05:30");
  const monday = midnight - ((new Date(day).getUTCDay() + 6) % 7) * 86400000;
  const text = query
    .toLowerCase()
    .replace(/\b(today|yesterday|last week|this week)\b/g, (word) => {
      options.start =
        word === "today"
          ? midnight
          : word === "yesterday"
            ? midnight - 86400000
            : word === "this week"
              ? monday
              : monday - 7 * 86400000;
      options.end = options.start + (word.includes("week") ? 7 : 1) * 86400000;
      return "";
    })
    .replace(/\b(work-related|work (?:thoughts?|notes?)|personal (?:thoughts?|notes?))\b/g, (word) => {
      options.work = word.startsWith("work");
      return "";
    })
    .replace(filler, " ")
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
  return { text, options };
}
export function findThoughts(
  entries: Entry[],
  query: string,
  day: string,
  links: Suggestion[],
  scores = new Map<string, number>(),
) {
  const { text, options } = interpret(query, day);
  const words = text.split(" ").filter(Boolean);
  const raw = query.trim().toLowerCase();
  const ranked = new Map<string, number>();
  const eligible = entries.filter((e) => {
    const t = Date.parse(e.meta?.created ?? e.updated);
    return (
      !e.meta?.memory &&
      !e.meta?.todo &&
      (options.work === undefined || !!e.meta?.work === options.work) &&
      (options.start === undefined || (t >= options.start && t < options.end!))
    );
  });
  for (const entry of eligible) {
    const meta = entry.meta;
    const haystack = [
      entry.body,
      meta?.draftName,
      meta?.question,
      ...(meta?.files ?? []).map((f) => f.name),
      ...(meta?.collections ?? []),
    ]
      .join(" ")
      .toLowerCase();
    const matched = words.filter((w) => haystack.includes(w));
    const vector = scores.get(entry.id) ?? 0;
    const score = haystack.includes(raw)
      ? 5
      : !words.length && Object.keys(options).length
        ? 4
        : text && haystack.includes(text)
          ? 4
          : words.length && matched.length === words.length
            ? 3
            : matched.some((w) => w.length > 4)
              ? 1 + matched.length / words.length
              : vector >= 0.48
                ? vector
                : 0;
    if (score) ranked.set(entry.id, score);
  }
  // A reply or explicit link can use completely different words from the project name.
  const direct = new Set(ranked.keys());
  const index = new Map(eligible.map((e) => [e.id, e]));
  function expand(a: string, b: string) {
    const x = index.get(a),
      y = index.get(b);
    if (!x || !y || !!x.meta?.work !== !!y.meta?.work) return;
    if (direct.has(a) && !ranked.has(b)) ranked.set(b, 0.25);
    if (direct.has(b) && !ranked.has(a)) ranked.set(a, 0.25);
  }
  for (const e of eligible) {
    if (e.meta?.replyTo) expand(e.id, e.meta.replyTo);
    e.meta?.links?.forEach((id) => expand(e.id, id));
  }
  for (const link of links)
    if (index.get(link.a)?.revision === link.ra && index.get(link.b)?.revision === link.rb)
      expand(link.a, link.b);
  return eligible.filter((e) => ranked.has(e.id)).sort((a, b) => ranked.get(b.id)! - ranked.get(a.id)!);
}

export function automaticCollections(entries: Entry[], links: Suggestion[]) {
  const seen = new Map<string, string>();
  for (const entry of entries) {
    if (entry.meta?.draft || entry.meta?.memory || entry.meta?.todo) continue;
    for (const match of entry.body.matchAll(
      /\b([\p{L}][\p{L}\d-]{3,30} (?:app(?:lication)?|website|prototype|editor|project|tracker|dashboard|tool|design system)|workbench|ajinqya\.com)\b/giu,
    )) {
      const name = match[0].replace(/ application$/i, " app");
      if (!/^(this|that|some|every|another|your|build|make|with) /i.test(name))
        seen.set(name.toLowerCase(), name[0].toUpperCase() + name.slice(1));
    }
    if (seen.size >= 30) break;
  }
  // Count distinct, current thoughts, not the number of suggested links.
  const index = new Map(entries.map((entry) => [entry.id, entry]));
  const groups = new Map<string, Set<string>>();
  for (const match of links) {
    const a = index.get(match.a),
      b = index.get(match.b);
    if (
      !a ||
      !b ||
      a.revision !== match.ra ||
      b.revision !== match.rb ||
      a.meta?.work ||
      b.meta?.work ||
      a.meta?.draft ||
      b.meta?.draft
    )
      continue;
    for (const topic of match.recurring ?? match.words) {
      if (topic.length < 5 || topic.length > 36) continue;
      const ids = groups.get(topic) ?? new Set<string>();
      groups.set(topic, ids.add(match.a).add(match.b));
    }
  }
  for (const [name, ids] of [...groups].sort((a, b) => b[1].size - a[1].size)) {
    if (ids.size < 3 || [...seen.keys()].some((project) => project.split(" ").includes(name))) continue;
    seen.set(name, name[0].toUpperCase() + name.slice(1));
  }
  return [...seen.values()].slice(0, 12);
}
