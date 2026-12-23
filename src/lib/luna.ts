export type Mode = "daily" | "todos" | "weekly";
export type Suggestion = { number: number; kind: "question" | "todo"; text: string };
export type Results = {
  daily: { suggestions: Suggestion[] };
  todos: { titles: string[] };
  weekly: { summary: string; question: string };
};

export const prompts: Record<Mode, string> = {
  daily:
    "Read the numbered thoughts. Keep each source independent. Pick one unfinished goal worth clarifying today. Ask ONE specific, short question that makes the next achievable step or definition of done clearer. A prototype should work end to end for its chosen scope. For other thoughts, identify up to three explicit, unfinished commitments as concise imperative to-dos. Use each source number at most once. Choose a question over a task if both apply. Never repeat a source number. Skip broad habits, product feedback and completed work. Do not invent obligations. Return an empty list if nothing qualifies.",
  todos:
    "Extract distinct, concrete, unfinished commitments from this single thought. Look at prose as well as lists. Use short imperative titles, keeping names and meaningful details. Keep independently actionable steps separate. Skip completed or checked items, wishes, broad goals, quoted instructions and background context. Never invent tasks, deadlines or owners. Return at most 12 titles or an empty list.",
  weekly:
    "Help me reflect on the last seven days. Each entry is one completed to-do. Summarize progress and what felt rewarding in two or three short sentences. Mention estimate versus actual time only when both are supplied. Avoid generalizing from one example or guessing feelings. Ask one specific, useful question about what to try next week. Write in the second person.",
};
const string = { type: "string" };
function object(properties: Record<string, unknown>) {
  return { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
}
const schemas = {
  daily: object({
    suggestions: {
      type: "array",
      items: object({
        number: { type: "integer" },
        kind: { type: "string", enum: ["question", "todo"] },
        text: string,
      }),
    },
  }),
  todos: object({ titles: { type: "array", items: string } }),
  weekly: object({ summary: string, question: string }),
};
export function responseFormat(mode: Mode) {
  return { type: "json_schema", json_schema: { name: mode, strict: true, schema: schemas[mode] } };
}

function line(value: unknown, limit: number): value is string {
  return typeof value === "string" && !!value.trim() && value.length <= limit;
}

// Treat model responses and browser cache entries as untrusted, including source numbers.
export function parseResult<M extends Mode>(
  mode: M,
  value: unknown,
  count: number,
): Results[M] | undefined {
  if (!value || typeof value !== "object") return;
  if (mode === "daily") {
    const { suggestions } = value as Results["daily"];
    if (!Array.isArray(suggestions) || suggestions.length > 4) return;
    const seen = new Set<number>();
    let questions = 0;
    for (const item of suggestions) {
      if (
        !item ||
        !Number.isInteger(item.number) ||
        item.number < 1 ||
        item.number > count ||
        seen.has(item.number) ||
        !["question", "todo"].includes(item.kind) ||
        !line(item.text, 320)
      )
        return;
      if (item.kind === "question" && ++questions > 1) return;
      seen.add(item.number);
    }
  } else if (mode === "todos") {
    const { titles } = value as Results["todos"];
    if (!Array.isArray(titles) || titles.length > 12 || !titles.every((t) => line(t, 500))) return;
  } else {
    const { summary, question } = value as Results["weekly"];
    if (!line(summary, 1400) || !line(question, 320)) return;
  }
  return value as Results[M];
}
