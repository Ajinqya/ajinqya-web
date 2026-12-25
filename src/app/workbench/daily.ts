import type { JSONContent } from "@tiptap/react";
import type { Entry } from "./store";
import type { Results } from "../../lib/luna";

export type Todo = {
  title: string;
  sourceId?: string;
  suggestion?: string;
  day?: string;
  due?: string;
  estimate?: number;
  completed?: string;
  minutes?: number;
  reflection?: string;
  event?: { start: string; end: string; url: string };
};
export type Task = Entry & { meta: { todo: Todo } };
export const isTask = (entry: Entry): entry is Task => !!entry.meta?.todo;
export const feedbackGroup = "Workbench feedback";
export function asFeedback(entry: Entry, feedback: boolean): Entry {
  const collections = (entry.meta?.collections ?? []).filter((name) => name !== feedbackGroup);
  if (feedback) collections.push(feedbackGroup);
  return {
    ...entry,
    revision: entry.revision + 1,
    meta: { ...entry.meta, collections, feedback, reviewed: true },
  };
}
export const india = "Asia/Kolkata";
const indiaDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: india,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const dayOf = (date: Date) => indiaDate.format(date);
export const indiaTime = (day: string, time: string) => Date.parse(day + "T" + time + ":00+05:30");
export function greetings(hour: number) {
  if (hour < 5 || hour >= 23) return ["Ah, the night shift.", "One last idea?", "Still here, Ajinkya?"];
  if (hour < 12)
    return ["Rise and design, Ajinkya.", "Morning, Ajinkya. What’s brewing?", "What are we making today?"];
  if (hour < 17)
    return ["How’s it coming along, Ajinkya?", "Time for a little tinkering?", "What’s taking shape?"];
  return [
    "Still cooking something up?",
    "Evening, Ajinkya. What clicked today?",
    "What’s worth picking up tomorrow?",
  ];
}
export function belongsToday(todo: Todo, day: string) {
  if (todo.completed) return dayOf(new Date(todo.completed)) === day;
  return !!((todo.day && todo.day <= day) || (todo.due && todo.due.slice(0, 10) <= day));
}
export function estimateNote(todo: Todo) {
  if (!todo.minutes || !todo.estimate) return "";
  const difference = todo.minutes - todo.estimate;
  return difference
    ? Math.abs(difference) + " min " + (difference > 0 ? "longer" : "less") + " than planned"
    : "Right on estimate";
}
export type Prompt = {
  luna?: boolean;
  source: Entry;
  text: string;
  action: "Answer" | "Create to-do" | "Save as feedback";
};
const listMarker = /^(?:[-*+•–]|\d+[.)])\s+/;
const taskPrefix = /^(?:(?:i need to|i have to|remember to|remind me to)\s+|to-?do:\s*)/i;
export function proposedTasks(text: string) {
  const action = text.replace(taskPrefix, "");
  return action
    .split(/\s+and\s+(?=get back to |reply to |follow up with |send (?:it|the) )/i)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .filter(Boolean);
}
export function taskKey(title: string) {
  return title
    .trim()
    .replace(/\s+/g, " ")
    .replace(listMarker, "")
    .replace(/^\[ \]\s*/, "")
    .replace(taskPrefix, "")
    .replace(/[.!]+$/, "")
    .toLowerCase();
}

// Tiptap's plain text loses list markers. Walk paragraphs once, keeping nested items separate.
function visitParagraphs(node: JSONContent, read: (text: string, listed: boolean) => void, listed = false) {
  if (node.type === "codeBlock" || node.type === "blockquote" || node.attrs?.checked === true) return;
  if (node.type === "paragraph") {
    read(
      (node.content ?? []).map((part) => (part.type === "hardBreak" ? "\n" : (part.text ?? ""))).join(""),
      listed,
    );
    return;
  }
  for (const child of node.content ?? []) {
    visitParagraphs(child, read, node.type === "listItem" || node.type === "taskItem");
  }
}

const actionStart =
  /^(?:follow up |finish |schedule |cancel |reply to |review |send |write |draft |book |call |email |check |order |submit |update |prepare |fix |test |share |ask |buy |pay |pick up |design |create )/i;

function knownTasks(source: Entry, tasks: Task[]) {
  const seen = new Set<string>();
  for (const {
    meta: { todo },
  } of tasks) {
    if (todo.sourceId !== source.id) continue;
    seen.add(taskKey(todo.title));
    if (todo.suggestion) seen.add(taskKey(todo.suggestion));
  }
  return seen;
}

export function suggestTodos(source: Entry, tasks: Task[]) {
  const seen = knownTasks(source, tasks);
  const result: string[] = [];
  function read(text: string, listed: boolean) {
    for (const line of text.split(/\r?\n/)) {
      const raw = line.trim();
      const item = raw.replace(listMarker, "");
      if (/^\[[xX]\]/.test(item)) continue;
      const explicit = listed || item !== raw || /^\[ \]/.test(item);
      const content = item.replace(/^\[ \]\s*/, "");
      const sentences = content.split(/(?<=[.!?])\s+/);
      for (const [index, sentence] of sentences.entries()) {
        if (
          !sentence ||
          sentence.endsWith("?") ||
          /^(?:i need to be able to|workbench should)\b/i.test(sentence)
        )
          continue;
        if (!(explicit && index === 0) && !taskPrefix.test(sentence) && !actionStart.test(sentence))
          continue;
        for (const title of proposedTasks(sentence)) {
          const key = taskKey(title);
          if (!key || title.length > 500 || seen.has(key)) continue;
          seen.add(key);
          result.push(title);
        }
      }
    }
  }
  if (source.meta?.doc?.content?.length) visitParagraphs(source.meta.doc, read);
  else read(source.body, false);
  return result;
}

export function dailyPrompt(entries: Entry[], tasks: Task[]): Prompt | undefined {
  return dailyPrompts(entries, tasks)[0];
}

// One suggestion per source. Browsing the list never changes a thought.
export function dailyPrompts(entries: Entry[], tasks: Task[]): Prompt[] {
  const prompts: Prompt[] = [];
  const covered = new Set<string>();
  for (const e of entries)
    if (e.meta?.replyTo && !e.meta.draft && e.meta.question) covered.add(e.meta.replyTo);
  const bySource = new Map<string, Task[]>();
  for (const task of tasks) {
    const id = task.meta.todo.sourceId;
    if (id) bySource.set(id, [...(bySource.get(id) ?? []), task]);
  }
  for (const source of entries) {
    const m = source.meta;
    const existing = bySource.get(source.id) ?? [];
    if (
      covered.has(source.id) ||
      m?.draft ||
      m?.reviewed ||
      m?.replyTo ||
      m?.feedback ||
      m?.memory ||
      m?.todo
    )
      continue;
    const prompt = promptFor(source, existing);
    if (prompt) prompts.push(prompt);
  }
  return prompts;
}
export function dailyCandidates(items: Entry[], tasks: Task[], local: Prompt[]) {
  const skip = new Set(tasks.map((t) => t.meta.todo.sourceId));
  for (const item of items) {
    if (item.meta?.replyTo && item.meta.question && !item.meta.draft) skip.add(item.meta.replyTo);
  }
  for (const prompt of local) if (prompt.action === "Save as feedback") skip.add(prompt.source.id);
  const priorities = new Set(local.map((p) => p.source.id));
  return items
    .filter((item) => !skip.has(item.id) && !item.meta?.reviewed)
    .sort((a, b) => Number(priorities.has(b.id)) - Number(priorities.has(a.id)));
}

export function withDailySuggestions(
  local: Prompt[],
  candidates: Entry[],
  batch?: {
    selection: Pick<Entry, "id" | "revision">[];
    result: Results["daily"];
  },
): Prompt[] {
  if (!batch) return local;
  const next: Prompt[] = [];
  for (const item of batch.result.suggestions) {
    const ref = batch.selection[item.number - 1];
    const source = candidates.find((e) => e.id === ref?.id && e.revision === ref.revision);
    if (!source || next.some((p) => p.source.id === source.id)) continue;
    next.push({
      source,
      text: item.text.trim(),
      luna: true,
      action: item.kind === "question" ? "Answer" : "Create to-do",
    });
  }
  return [...next, ...local.filter((p) => !next.some((n) => n.source.id === p.source.id))];
}

export function freshTitles(titles: string[], source: Entry, tasks: Task[], existing: string[]) {
  const known = knownTasks(source, tasks);
  for (const name of existing) known.add(taskKey(name));
  return titles.filter((title) => {
    const key = taskKey(title);
    if (!key || known.has(key)) return false;
    known.add(key);
    return true;
  });
}

function promptFor(source: Entry, existing: Task[]): Prompt | undefined {
  const seen = knownTasks(source, existing);
  for (const line of source.body.split(/\n+|(?<=[.!?])\s+/)) {
    const text = line.trim().replace(/^(?:[-*]|\d+\.)\s+/, "");
    if (!text || /^\[[xX]\]/.test(text)) continue;
    if (
      !existing.length &&
      /^(?:i (?:want|need) to )?(?:build|make|ship) .*prototype.*(?:each|every|per|a) month/i.test(text)
    )
      return {
        source,
        text: "What should someone be able to do from start to finish with this month’s prototype?",
        action: "Answer",
      };
    const project = text.match(/^(?:i (?:want|need) to )?(?:launch|build|ship) (.+)/i)?.[1];
    if (!existing.length && project) {
      const subject = project
        .split(/,|;|\s+(?:so (?:that )?i|that (?:i|we)|because|which|in order to)\s+/i)[0]
        .trim()
        .replace(/[.?!]$/, "");
      const question =
        subject && subject.length <= 75
          ? "What needs to work in the first version of " + subject + "?"
          : "What’s the first thing you want to be able to do with it?";
      return { source, text: question, action: "Answer" };
    }
    if (/^(?:i need to be able to|workbench feedback|workbench should)/i.test(text)) {
      if (!existing.length) return { source, text, action: "Save as feedback" };
      continue;
    }
    if (
      /^(?:\[ \] |remember to |remind me |i need to |todo:|follow up |finish |schedule |cancel |reply to )/i.test(
        text,
      )
    ) {
      const parts = proposedTasks(text.replace(/^\[ \]\s+/, ""));
      const next = parts.find((part) => !seen.has(taskKey(part)));
      if (next) return { source, text: next, action: "Create to-do" };
    }
  }
}
export function tasteFor(memories: Entry[], context: string, day: string) {
  const words = new Set(context.toLowerCase().match(/[\p{L}\d]{4,}/gu));
  const visuals = memories.filter(
    (e) => e.meta?.memory && !e.meta.memory.page && /^(image|video)\//.test(e.meta.files?.[0]?.type ?? ""),
  );
  const scored = visuals
    .map((entry) => {
      const m = entry.meta!.memory!;
      const text = [m.title, m.observation, ...(entry.meta?.collections ?? [])].join(" ").toLowerCase();
      return { entry, score: [...words].filter((w) => text.includes(w)).length };
    })
    .sort((a, b) => b.score - a.score);
  if (!scored.length) return;
  const best = scored.filter((s) => s.score === scored[0].score);
  return best[Math.floor(indiaTime(day, "12:00") / 86400000) % best.length]?.entry;
}
export type Range = { start: string; end: string };
export function available(day: string, minutes: number, busy: Range[], now: number, due?: string) {
  const slots: Range[] = [];
  const end = Math.min(
    indiaTime(day, "19:00"),
    due ? indiaTime(due.slice(0, 10), due.slice(11, 16)) : Infinity,
  );
  const duration = minutes * 60000;
  if (!Number.isFinite(duration) || duration <= 0) return slots;
  for (let t = indiaTime(day, "09:00"); t + duration <= end; t += 15 * 60000) {
    if (t < now || busy.some((b) => Date.parse(b.start) < t + duration && Date.parse(b.end) > t)) continue;
    slots.push({ start: new Date(t).toISOString(), end: new Date(t + duration).toISOString() });
  }
  return slots;
}

// A suggestion is a possible calendar block, never a change to the user's planned day.
export function nextBlock(tasks: Task[], day: string, now: number, busy: Range[], skipped: string[] = []) {
  const openings = new Map<number, Range | undefined>();
  const candidates = tasks.flatMap((task) => {
    const todo = task.meta.todo;
    if (
      todo.completed ||
      todo.event ||
      !todo.title.trim() ||
      skipped.includes(task.id) ||
      (todo.day && todo.day > day)
    )
      return [];
    const minutes = todo.estimate ?? 30;
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 600) return [];
    // The first free start for a duration is shared. A deadline can only rule it out.
    if (!openings.has(minutes)) openings.set(minutes, available(day, minutes, busy, now + 1)[0]);
    const slot = openings.get(minutes);
    if (
      !slot ||
      (todo.due && !(Date.parse(slot.end) <= indiaTime(todo.due.slice(0, 10), todo.due.slice(11, 16))))
    )
      return [];
    return [{ task, slot, minutes, priority: belongsToday(todo, day) ? 0 : 1 }];
  });
  return candidates.sort(
    (a, b) =>
      a.priority - b.priority ||
      a.slot.start.localeCompare(b.slot.start) ||
      (a.task.meta.todo.due ?? "z").localeCompare(b.task.meta.todo.due ?? "z") ||
      b.minutes - a.minutes,
  )[0];
}

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
export function calendarLink(title: string, range: Range) {
  return (
    "https://calendar.google.com/calendar/r/eventedit?" +
    new URLSearchParams({
      action: "TEMPLATE",
      text: title,
      dates: stamp(range.start) + "/" + stamp(range.end),
      stz: india,
      etz: india,
    })
  );
}
export function calendarFile(id: string, title: string, range: Range) {
  const summary = title
    .replaceAll("\\", "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Workbench//Today//EN",
    "BEGIN:VEVENT",
    "UID:" + id + "@ajinqya.com",
    "DTSTAMP:" + stamp(new Date().toISOString()),
    "DTSTART:" + stamp(range.start),
    "DTEND:" + stamp(range.end),
    "SUMMARY:" + summary,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
