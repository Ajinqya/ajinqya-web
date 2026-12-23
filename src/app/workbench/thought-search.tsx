import { useEffect, useMemo, useRef, useState } from "react";
import { lunaText, textLimit } from "@/lib/personal-context";
import { Answer } from "./answer";
import { Input } from "./input";
import { Modal } from "./modal";
import { Button } from "./button";
import { useControlChanges } from "./controls";
import { ScrollArea } from "./scroll-area";
import { cloud, type Entry } from "./store";
import type { Suggestion } from "./thoughts";
import { noteTitle } from "./entry-views";
import { dayOf, type Task } from "./daily";
import { chatHistory, chooseSources, taskAnswer, type Turn } from "./search-chat";
import { findThoughts, interpret, matchesFeedbackCommand } from "./find-thoughts";
import d from "./daily.module.css";

export type Compare = (
  query: string,
  signal: AbortSignal,
  workspace?: Entry[],
) => Promise<Map<string, number>>;
export function useMatches(
  entries: Entry[],
  query: string,
  links: Suggestion[],
  compare: Compare,
  workspace?: Entry[],
) {
  const [batch, set] = useState<{ query: string; values?: Map<string, number>; failed?: boolean }>();
  const comparison = useRef<Promise<Map<string, number> | undefined> | undefined>(undefined);
  const day = dayOf(new Date());
  const text = interpret(query, day).text;
  useEffect(() => {
    if (text.length < 3) return;
    const controller = new AbortController();
    comparison.current = new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 280);
      controller.signal.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
    }).then(async () => {
      if (controller.signal.aborted) return;
      try {
        const values = await compare(text, controller.signal, workspace);
        if (!controller.signal.aborted) {
          set({ query: text, values });
          return values;
        }
      } catch {
        if (!controller.signal.aborted) set({ query: text, failed: true });
      }
    });
    return () => {
      controller.abort();
      comparison.current = undefined;
    };
  }, [text, compare, workspace]);
  const latest = batch?.query === text ? batch : undefined;
  const results = useMemo(
    () => (query.trim() ? findThoughts(entries, query, day, links, latest?.values) : entries),
    [entries, query, day, links, latest?.values],
  );
  return {
    results,
    async rankForQuestion() {
      if (latest || !comparison.current) return results;
      // A model download must never block local keyword results indefinitely.
      const values = await Promise.race([
        comparison.current,
        new Promise<undefined>((resolve) => setTimeout(resolve, 2200)),
      ]);
      return values ? findThoughts(entries, query, day, links, values) : results;
    },
    failed: latest?.failed,
    pending: text.length >= 3 && !latest,
    compared: !!latest?.values?.size,
  };
}

export function ThoughtSearch({
  items,
  memories,
  tasks,
  allContent,
  links,
  compare,
  open,
  close,
  feedback,
  openAIConfigured,
  demo,
}: {
  items: Entry[];
  memories: Entry[];
  tasks: Task[];
  allContent: boolean;
  links: Suggestion[];
  compare: Compare;
  open: (e: Entry) => void;
  close: () => void;
  feedback: () => void;
  openAIConfigured: boolean;
  demo: boolean;
}) {
  const changes = useControlChanges();
  const [query, set] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const previous = turns.at(-1);
  const [draft, setDraft] = useState("");
  const question = (previous ? draft : query).trim();
  const feedbackMatch = !previous && matchesFeedbackCommand(query);
  const local = useMemo(() => taskAnswer(question, tasks, previous), [question, tasks, previous]);
  const index = useMemo(
    () => new Map([...items, ...tasks, ...memories].map((e) => [e.id, e])),
    [items, tasks, memories],
  );
  const eligible = useMemo(() => {
    const map = new Map<string, Entry>();
    for (const entry of index.values()) {
      const text = lunaText(entry, "search", 0, allContent);
      if (text) map.set(entry.id, { ...entry, body: text });
    }
    return map;
  }, [index, allContent]);
  const searchable = useMemo(
    () =>
      allContent
        ? [...index.values()].map((e) => {
            const candidate = eligible.get(e.id);
            return candidate
              ? { ...candidate, meta: { ...candidate.meta, todo: undefined, memory: undefined } }
              : e;
          })
        : items,
    [index, eligible, items, allContent],
  );
  const { results, failed, pending, compared, rankForQuestion } = useMatches(
    searchable,
    local ? "" : question,
    links,
    compare,
    allContent ? searchable : undefined,
  );
  function visit(item: Entry) {
    const original = index.get(item.id);
    if (original) open(original);
  }
  const row = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const latest = useRef<HTMLElement>(null);
  useEffect(() => {
    if (viewport.current) viewport.current.scrollTop = latest.current?.offsetTop ?? 0;
    row.current?.querySelector("input")?.focus();
  }, [previous]);
  const [problem, fail] = useState("");
  const [busy, wait] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const available = !demo && !!cloud && openAIConfigured;
  const canAsk = !busy && !!question && !feedbackMatch && (available || !!local);
  function back() {
    setTurns([]);
    setDraft("");
    fail("");
  }
  function append(turn: Turn) {
    setTurns([...turns, turn]);
    setDraft("");
    fail("");
  }
  async function ask() {
    if (!canAsk) return;
    if (local) return append(local);
    if (!cloud) return;
    const controller = new AbortController();
    request.current = controller;
    wait(true);
    fail("");
    try {
      const sources = chooseSources(question, await rankForQuestion(), eligible, previous, textLimit);
      if (controller.signal.aborted) return;
      const history = chatHistory(turns, allContent);
      if (!sources.length && !history.length)
        return fail(
          allContent
            ? "I couldn’t find matching saved text. Try a project name or another phrase."
            : "No matching Personal text. To search Work too, enable all saved text in Account.",
        );
      const token = (await cloud.auth.getSession()).data.session?.access_token;
      if (!token) throw Error();
      const result = await fetch("/api/ask", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "openai",
          scope: allContent ? "all" : undefined,
          question,
          history,
          selection: sources.map(({ id, revision }) => ({ id, revision })),
        }),
        signal: controller.signal,
      });
      if (!result.ok)
        return fail(
          result.status === 503
            ? "OpenAI isn’t configured. Local results are still available"
            : result.status === 429
              ? "OpenAI reached a usage limit. Check your API credits."
              : result.status === 409
                ? "A thought changed. Reload Workbench and ask again"
                : "Couldn’t get an answer. Try again",
        );
      const { answer } = await result.json();
      append({ question, answer, sources });
    } catch {
      fail("Couldn’t reach OpenAI. Check your connection and try again");
    } finally {
      wait(false);
    }
  }
  return (
    <Modal title="Search thoughts" className={d.searchDialog} close={close}>
      <div className={d.searchRow} ref={row} aria-busy={busy}>
        <Input
          changes={changes}
          leading={previous ? null : "Search"}
          aria-label={previous ? "Ask a follow-up" : "Search thoughts"}
          placeholder={previous ? "Ask a follow-up…" : "Search thoughts or run a command…"}
          value={previous ? draft : query}
          readOnly={busy}
          maxLength={2000}
          onChange={(e) => {
            if (previous) setDraft(e.target.value);
            else set(e.target.value);
            fail("");
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || busy) return;
            if (e.key === "Enter") {
              e.preventDefault();
              if (e.repeat) return;
              if (feedbackMatch) feedback();
              else if (previous || local || e.metaKey || e.ctrlKey) void ask();
              else if (results.length) visit(results[0]);
            }
            if (e.key === "ArrowDown" && !previous) {
              e.preventDefault();
              viewport.current?.querySelector<HTMLButtonElement>("section button")?.focus();
            }
          }}
        />
        <Button variant="outline" size="lg" disabled={!canAsk} onClick={ask}>
          {busy ? "Asking…" : "Ask OpenAI"}
        </Button>
      </div>
      {problem && <p role="alert">{problem}</p>}
      <ScrollArea className={d.searchBody} viewport={viewport} thumb="auto">
        {previous ? (
          <div className={d.chat} aria-live="polite">
            {turns.map((turn, i) => {
              const titles = turn.sources.map(
                (e) =>
                  e.meta?.todo?.title ||
                  e.meta?.memory?.title ||
                  noteTitle(e.meta) ||
                  e.body.trim().split("\n")[0],
              );
              return (
                <article key={i} ref={turn === previous ? latest : null}>
                  <h3>{turn.question}</h3>
                  <Answer text={turn.answer} titles={titles} visit={(j) => visit(turn.sources[j])} />
                  {turn.sources.length > 0 && (
                    <details className={d.references}>
                      <summary>
                        {turn.local ? "To-dos" : "Sources"} · {turn.sources.length}
                      </summary>
                      {turn.sources.map((e, j) => (
                        <button key={e.id} type="button" onClick={() => visit(e)}>
                          <span>{j + 1}</span>
                          <span>{titles[j]}</span>
                        </button>
                      ))}
                    </details>
                  )}
                </article>
              );
            })}
          </div>
        ) : local ? (
          <section>
            <button type="button" className={d.command} onClick={ask}>
              {local.answer.split("\n")[0].replaceAll("**", "")}
            </button>
            {local.sources.map((task) => (
              <button key={task.id} onClick={() => visit(task)}>
                <span>{task.meta?.todo?.title}</span>
              </button>
            ))}
          </section>
        ) : (
          <section
            onKeyDown={(e) => {
              if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
              e.preventDefault();
              const current = e.target as HTMLElement;
              const next =
                e.key === "ArrowDown" ? current.nextElementSibling : current.previousElementSibling;
              if (next instanceof HTMLButtonElement) next.focus();
              else if (e.key === "ArrowUp") row.current?.querySelector("input")?.focus();
            }}
          >
            {!demo && query.trim() && !feedbackMatch && !failed && (
              <small className={d.searchMode} role="status">
                {pending
                  ? "Comparing thoughts on this device…"
                  : compared
                    ? "Text and on-device AI results"
                    : "Local text and link results"}
              </small>
            )}
            {question && !feedbackMatch && (
              <small className={d.searchHint}>
                {demo || !cloud
                  ? "Local results · OpenAI requires a signed-in workspace"
                  : !openAIConfigured
                    ? "OpenAI isn’t configured"
                    : allContent
                      ? "Ask sends relevant matches from all saved text to OpenAI"
                      : "Ask sends relevant Personal text to OpenAI"}
              </small>
            )}
            {failed && !feedbackMatch && <p>Local model unavailable. Showing text matches and links</p>}
            {feedbackMatch && (
              <button type="button" className={d.command} onClick={feedback}>
                Give feedback
              </button>
            )}
            {!results.length && !feedbackMatch && !pending && (
              <p>No matching thoughts. Try a project name or a word you remember</p>
            )}
            {(query.trim() ? results : items).map((e) => (
              <button key={e.id} onClick={() => visit(e)}>
                <span>{noteTitle(e.meta) || e.body.split("\n")[0]}</span>
              </button>
            ))}
          </section>
        )}
      </ScrollArea>
      {previous && (
        <footer className={d.searchFooter}>
          <Button size="lg" disabled={busy} onClick={back}>
            Back to results
          </Button>
          <small role="status">
            {busy ? "Searching…" : "Ask sends recent messages and relevant matches to OpenAI"}
          </small>
        </footer>
      )}
    </Modal>
  );
}
