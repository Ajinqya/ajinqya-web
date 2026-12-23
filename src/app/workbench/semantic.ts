import type { Entry } from "./store";
import type { Suggestion } from "./thoughts";

type Passage = { text: string; vector: Float32Array };
type Indexed = { entry: Entry; passages: Passage[] };

export function passagesFor(entry: Entry, includeWork = false) {
  if (entry.meta?.draft || (entry.meta?.work && !includeWork)) return [];
  let text = entry.body;
  for (const file of entry.meta?.files ?? [])
    text = text.replaceAll(file.name, " ");
  const chunks = text
    .replace(/https?:\/\/\S+/gu, " ")
    .split(/\n+|(?<=[.!?])\s+/u)
    .flatMap((line) => line.match(/(?:\S+\s*){1,48}/gu) ?? [])
    .map((s) => s.trim())
    .filter((s) => {
      const words = s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
      return (
        new Set(words).size >= 3 &&
        !/^(test|testing|hello|hey|random)\b/i.test(s)
      );
    });
  return [...new Set(chunks)].slice(0, 64);
}

// A shared, uncommon subject helps short observations in otherwise different notes.
const generic = new Set(
  "about their which where would should could something really these other because think maybe before after thing people trying anyone myself actually literally something everything through having couple little pretty started enough someone talking working happening happened things thinking minutes completely instead going application understanding".split(
    " ",
  ),
);
function subjects(text: string) {
  return new Set(
    (text.toLowerCase().match(/[\p{L}]{5,}/gu) ?? []).filter(
      (w) => !generic.has(w),
    ),
  );
}

export function rankConnections(notes: Indexed[]): Suggestion[] {
  const candidates = [];
  const frequency = new Map<string, number>();
  const terms = new Map<Passage, Set<string>>();
  for (const { passages } of notes) {
    const words = new Set<string>();
    for (const p of passages) {
      const tokens = subjects(p.text);
      terms.set(p, tokens);
      for (const t of tokens) words.add(t);
    }
    for (const w of words) frequency.set(w, (frequency.get(w) ?? 0) + 1);
  }
  for (let i = 0; i < notes.length; i++) {
    const { entry: a, passages: left } = notes[i];
    for (let j = i + 1; j < notes.length; j++) {
      const { entry: b, passages: right } = notes[j];
      if (
        a.meta?.work ||
        b.meta?.work ||
        a.meta?.draft ||
        b.meta?.draft ||
        a.id === b.id ||
        a.meta?.hiddenLinks?.includes(b.id) ||
        b.meta?.hiddenLinks?.includes(a.id) ||
        a.meta?.links?.includes(b.id) ||
        b.meta?.links?.includes(a.id) ||
        a.meta?.replyTo === b.id ||
        b.meta?.replyTo === a.id
      )
        continue;
      let score = 0;
      let words: string[] = [];
      let recurring: string[] | undefined;
      let topic: string | undefined;
      let topicScore = 0;
      let evidence: [string, string] = ["", ""];
      for (const u of left)
        for (const v of right) {
          let similarity = 0;
          for (let k = 0; k < u.vector.length; k++)
            similarity += u.vector[k] * v.vector[k];
          const shared = [...terms.get(u)!].filter(
            (w) => terms.get(v)!.has(w) && frequency.get(w) === 2,
          );
          // Keep weaker matches distinct and rank them after semantic pairs.
          const subject = shared.find((word) => word.length >= 6);
          if (similarity >= 0.43 && similarity > score) {
            score = similarity;
            // Graph labels favor distinctive pairs. Collections need a third related note.
            recurring = [...terms.get(u)!].filter(
              (w) => terms.get(v)!.has(w) && (frequency.get(w) ?? 0) >= 3,
            );
            topic = undefined;
            words = shared;
            evidence = [u.text, v.text];
          } else if (
            !score &&
            subject &&
            similarity >= 0.08 &&
            similarity > topicScore
          ) {
            topicScore = similarity;
            topic = subject;
            words = shared;
            evidence = [u.text, v.text];
          }
        }
      if (score || topic)
        candidates.push({
          score: score || topicScore,
          match: {
            topic,
            a: a.id,
            b: b.id,
            ra: a.revision,
            rb: b.revision,
            words,
            recurring,
            evidence,
          },
        });
    }
  }
  const counts = new Map<string, number>();
  const result: Suggestion[] = [];
  for (const { match } of candidates.sort((a, b) => b.score - a.score)) {
    const ids = [match.a, match.b];
    if (ids.some((id) => (counts.get(id) ?? 0) >= 4)) continue;
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    result.push(match);
  }
  return result;
}

export async function findRelated(
  entries: Entry[],
  signal: AbortSignal,
  embed: (text: string) => Promise<Float32Array>,
) {
  const notes: Indexed[] = [];
  let lastYield = performance.now();
  for (const entry of entries) {
    const passages: Passage[] = [];
    for (const text of passagesFor(entry)) {
      signal.throwIfAborted();
      passages.push({ text, vector: await embed(text) });
      if (performance.now() - lastYield > 32) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        lastYield = performance.now();
      }
    }
    if (passages.length) notes.push({ entry, passages });
  }
  signal.throwIfAborted();
  return rankConnections(notes);
}
