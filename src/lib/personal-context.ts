import type { Mode } from "./luna";
import type { Entry } from "../app/workbench/store";

export const contextLimit = 24;
export const textLimit = 24000;

export function personalText(entry: Entry) {
  const meta = entry.meta;
  return !!meta &&
    (meta.work === false || meta.work === undefined) &&
    !meta.draft && !meta.replyTo && !meta.memory && !meta.todo &&
    (meta.files === undefined || (Array.isArray(meta.files) && meta.files.length === 0)) &&
    typeof entry.body === "string" && !!entry.body.trim();
}

// Full-workspace access is explicit and limited to Luna. Never widen personalText,
// which also controls sharing with other providers and external tools.
export function lunaText(entry: Entry, mode: Mode | "search", now: number, all=false) {
  const m = entry.meta;
  if (!all && mode==="search")return personalText(entry)?entry.body:undefined;
  if (!m || m.draft || m.nameOnly || (m.work!==undefined && typeof m.work!=="boolean") ||
     (m.files!==undefined && !Array.isArray(m.files)))return;
  if (all && mode!=="weekly") {
    if (mode==="daily" && (m.reviewed || m.feedback || m.question))return;
    if (m.memory || m.todo) {
      if(mode!=="search")return;
      if (m.todo && !m.memory && typeof m.todo.title === "string" && m.todo.title.trim()) {
        return [
          m.todo.title,
          m.todo.completed ? "Completed to-do" : "Pending to-do",
          m.todo.day && "Planned: " + m.todo.day,
          m.todo.due && "Due: " + m.todo.due,
          m.todo.reflection,
        ].filter(value => typeof value === "string" && value.trim()).join("\n");
      }
      if (!m.memory) return;
      const fields = [m.memory.title,m.memory.observation];
      return fields.filter(v=>typeof v==="string"&&v.trim()).join("\n")||undefined;
    }
    if(typeof entry.body!=="string" || !entry.body.trim())return;
    // Attachment-only notes can have filenames as their synthetic body.
    if(m.files?.length && entry.body===m.files.map(f=>f.name).join("\n"))return;
    return m.question && typeof m.question==="string" ? m.question+"\n"+entry.body : entry.body;
  }
  if (m.feedback || m.question || m.collections?.includes("Workbench feedback")) return;
  if (mode !== "weekly") {
    if (!personalText(entry) || (mode === "daily" && m.reviewed)) return;
    return entry.body;
  }
  const task = m.todo;
  if (!task || (!all && m.work !== undefined && m.work !== false) || m.draft || m.replyTo || m.memory ||
      (m.files !== undefined && (!Array.isArray(m.files) || m.files.length)) ||
      typeof task.title !== "string" || !task.title.trim() || typeof task.completed !== "string") return;
  const completed = Date.parse(task.completed);
  const indiaDay = (time:number) => Math.floor((time + 19800000) / 86400000);
  if(!Number.isFinite(completed) || completed>now || indiaDay(now)-indiaDay(completed)>6) return;
  return JSON.stringify({
    title:task.title,
    estimatedMinutes: Number.isFinite(task.estimate) ? task.estimate : undefined,
    actualMinutes: Number.isFinite(task.minutes) ? task.minutes : undefined,
    reflection:typeof task.reflection === "string" ? task.reflection : undefined,
  });
}

export function eligible(entry: Entry, collection: string) {
  return !!collection && Array.isArray(entry.meta?.collections) &&
    entry.meta.collections.includes(collection) && personalText(entry);
}

type Selection = { id: string; revision: number };

export function lunaSources(rows: Entry[], selected: Selection[], mode: Mode | "search", now: number, all=false) {
  if (!validSelection(selected) || rows.length !== selected.length ||
      (mode === "todos" && selected.length !== 1) || ((mode === "daily" || mode==="search") && selected.length > 8)) return null;
  let length = 0;
  const notes = [];
  for(const {id,revision} of selected) {
    const entry = rows.find(row=>row.id===id && row.revision===revision);
    const text = entry && lunaText(entry,mode,now,all);
    if (!text) return null;
    length += text.length;
    if(length>textLimit)return null;
    notes.push({text});
  }
  return notes;
}

export function staleSelection(entries: Entry[], selected: Selection[]) {
  return new Set(selected.filter(item => !entries.some(entry =>
    entry.id === item.id && entry.revision === item.revision && personalText(entry)
  )).map(item => item.id));
}

export function validSelection(list: Selection[]) {
  return Array.isArray(list) && list.length > 0 && list.length <= contextLimit &&
    list.every(item => typeof item?.id === "string" &&
      /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(item.id) &&
      Number.isSafeInteger(item.revision) && item.revision > 0) &&
    new Set(list.map(item => item.id)).size === list.length;
}

// Never forward raw database rows, rich text, user identifiers or file metadata.
export function reviewedNotes(rows: Entry[], selection: Selection[], collection?: string) {
  if (!validSelection(selection) || !Array.isArray(rows) || rows.length !== selection.length)
    return null;
  const notes = [];
  let length = 0;
  for (const item of selection) {
    const row = rows.find(r => r.id === item.id);
    if (!row || row.revision !== item.revision || !personalText(row)) return null;
    if (collection !== undefined && !eligible(row, collection)) return null;
    length += row.body.length;
    if (length > textLimit) return null;
    notes.push({ text: row.body, queued: row.meta?.queued === true, updated: row.updated });
  }
  return notes;
}

export function snapshot(rows: Entry[], selection: Selection[], collection: string) {
  const notes = reviewedNotes(rows, selection, collection);
  return collection && notes ? { collection, notes } : null;
}
