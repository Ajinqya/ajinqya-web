import type { Entry } from "./store";
import type { Task } from "./daily";

export type Turn = {
  question: string;
  answer: string;
  sources: Entry[];
  local?: "completed" | "pending" | "all";
};

// Keep complete recent pairs in order, shortening long answers before dropping older pairs.
// Historical references use a different numbering scheme from the next answer.
export function chatHistory(turns: Turn[], allContent: boolean) {
  const pairs: { question: string; answer: string }[] = [];
  for (const turn of turns.slice(-6).reverse()) {
    if (turn.local && !allContent) break;
    // A local task list can be longer than the source budget. Send its count only.
    const answer = (turn.local ? turn.answer.split("\n")[0] : turn.answer)
      .replace(/\s*\[\d+\]/g, "")
      .trim()
      .slice(0, 4000);
    if (!answer) break;
    const pair = { question: turn.question, answer };
    if (JSON.stringify([pair, ...pairs]).length > 12000) break;
    pairs.unshift(pair);
  }
  return pairs;
}

const taskWords = /\b(?:tasks?|to[ -]?dos?)\b/i;
const pendingWords =
  /\b(?:pending|open|incomplete|unfinished|outstanding|left|remaining|not (?:done|completed))\b/i;
const completedWords = /\b(?:done|completed?|finished)\b/i;

// Answer simple status questions from all saved tasks before applying a retrieval limit.
// A project, date or other qualifier must never silently become an unfiltered total.
export function taskAnswer(question: string, tasks: Task[], previous?: Turn): Turn | undefined {
  const text = question
    .trim()
    .toLowerCase()
    .replace(/[?.!,]/g, "");
  const refersBack =
    previous?.local &&
    /^(?:(?:and |what about )?(?:the )?(?:completed|done|open|pending)(?: ones)?|which ones|list them|what are they|show (?:me )?them)$/.test(
      text,
    );
  if (!taskWords.test(text) && !refersBack) return;
  const query =
    refersBack && !pendingWords.test(text) && !completedWords.test(text) ? previous.local! : text;
  const remainder = query
    .replace(
      /\b(?:tasks?|to[ -]?dos?|pending|open|incomplete|unfinished|outstanding|left|remaining|not (?:done|completed)|done|completed?|finished|ones|and|what|about|the|how|many|number|of|count|total|are|is|there|on|my|list|do|i|have|any|still|show|me|all|which|please|them|they|currently|right|now|in|workbench)\b/g,
      "",
    )
    .trim();
  if (
    remainder ||
    (pendingWords.test(query.replace(/not (?:done|completed)/g, "")) && completedWords.test(query))
  )
    return;
  const completed = !pendingWords.test(query) && completedWords.test(query);
  const both = /\b(?:all|total)\b/.test(query) && !pendingWords.test(query) && !completed;
  const sources = tasks.filter((t) => !t.meta.draft && (both || !!t.meta.todo.completed === completed));
  const count = sources.length;
  const label = both ? "" : completed ? "completed " : "pending ";
  const answer = "You have **" + count + " " + label + (count === 1 ? "to-do" : "to-dos") + "**.";
  const list = !/\b(?:how many|number|count|total)\b/.test(text) && count > 0;
  const lines = sources
    .slice(0, 12)
    .map(
      (item, i) => "- " + item.meta.todo.title.replace(/\s+/g, " ").slice(0, 160) + " [" + (i + 1) + "]",
    );
  if (count > 12) lines.push("Expand To-dos to see all " + count + ".");
  return {
    question,
    answer: list ? answer + "\n\n" + lines.join("\n") : answer,
    sources,
    local: both ? "all" : completed ? "completed" : "pending",
  };
}

// Search again each turn. Keep the previous subject available for short questions,
// even when the new question doesn't repeat a project name.
export function chooseSources(
  question: string,
  ranked: Entry[],
  eligible: Map<string, Entry>,
  previous: Turn | undefined,
  budget: number,
) {
  const prior = previous?.sources.filter((e) => eligible.get(e.id)?.revision === e.revision) ?? [];
  const followUp =
    /\b(?:it|its|them|those|these|that|this|they|he|she|him|her|ones|first|second|last|more|next|earlier|above)\b/i.test(
      question,
    );
  const pending = [...eligible.values()].filter((e) => e.meta?.todo && !e.meta.todo.completed);
  const aboutTasks =
    taskWords.test(question) ||
    /\b(?:prioriti(?:es|ze)|priority|do first|work on|focus on|what should i do)\b/i.test(question);
  const focus = aboutTasks
    ? pending.sort((a, b) => (a.meta!.todo!.due || "z").localeCompare(b.meta!.todo!.due || "z"))
    : [];
  const candidates = [
    ...ranked.slice(0, 3),
    ...(followUp ? prior.slice(0, 3) : []),
    ...focus,
    ...ranked.slice(3),
    ...(followUp || !ranked.length ? prior : []),
  ];
  const selected = new Map<string, Entry>();
  for (const entry of candidates) {
    const item = eligible.get(entry.id);
    if (!item || selected.has(item.id) || item.body.length > budget) continue;
    selected.set(item.id, item);
    budget -= item.body.length;
    if (selected.size === 8) break;
  }
  return [...selected.values()];
}
