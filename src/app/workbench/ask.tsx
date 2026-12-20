import { useEffect, useRef, useState, type FormEvent } from "react";
import { contextLimit, personalText, staleSelection, textLimit } from "@/lib/personal-context";
import type { Changes } from "@/lib/workbench-foundations";
import { Button } from "./button";
import { ScrollArea } from "./scroll-area";
import { Input } from "./input";
import { cloud, type Entry } from "./store";
import s from "./ask.module.css";

type Props = { entries: Entry[]; changes: Changes; demo: boolean };

const problems: Record<number, string> = {
  401: "Sign in again to ask a question",
  403: "Check that you’re signed in with your personal Workbench account",
  409: "An entry changed. Reload Workbench and review your selection again",
  429: "Groq has reached its usage limit. Try again later",
  503: "Groq isn’t configured for this workspace",
};

export function AskWorkbench(props: Props) {
  const [open, setOpen] = useState(false);
  if (!props.demo && !cloud) return null;
  return (
    <section className={s.panel} aria-label="Ask Workbench">
      <Button size="sm" variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Close question" : "Ask Workbench"}
      </Button>
      {open && <Question {...props} />}
    </section>
  );
}

function Question({ entries, changes, demo }: Props) {
  const [question, setQuestion] = useState("");
  const [choosing, setChoosing] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Entry[]>([]);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  const query = search.trim().toLowerCase();
  const matches = entries.filter(entry => personalText(entry) &&
    (!query || entry.body.toLowerCase().includes(query)) &&
    !selected.some(item => item.id === entry.id)).slice(0, 12);
  const length = selected.reduce((total, entry) => total + entry.body.length, 0);
  const stale = staleSelection(entries, selected);

  function select(next: Entry[]) {
    setSelected(next);
    setAnswer("");
    setError("");
  }

  async function ask(event: FormEvent) {
    event.preventDefault();
    if (!cloud || demo || stale.size || active.current || !question.trim()) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setChoosing(false);
    setAnswer("");
    setError("");
    try {
      const token = (await cloud.auth.getSession()).data.session?.access_token;
      if (!token) return setError(problems[401]);
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "groq", question,
          selection: selected.map(({ id, revision }) => ({ id, revision })),
        }),
        redirect: "error",
        signal: controller.signal,
      });
      if (!response.ok) {
        setError(problems[response.status] ?? "Couldn’t get an answer from Groq. Try again");
        return;
      }
      setAnswer((await response.json()).answer);
    } catch {
      if (!controller.signal.aborted) setError("Check your connection and try again");
    } finally {
      active.current = null;
      setBusy(false);
    }
  }

  return (
    <div className={s.body}>
      <form onSubmit={ask} className={s.row}>
        <Input changes={changes} className={s.field} autoFocus
          aria-label="Question" placeholder="What should I work on next?"
          maxLength={2000} value={question} disabled={busy}
          onChange={event => { setQuestion(event.target.value); setError(""); }} />
        {busy ? (
          <Button variant="outline" onClick={() => active.current?.abort()}>Cancel</Button>
        ) : (
          <Button type="submit" variant="solid" disabled={demo || stale.size > 0 || !question.trim()}>Ask Groq</Button>
        )}
      </form>
      <small>
        {demo ? "Preview only. Questions and entries stay here." :
          "Each question starts fresh. Groq receives your question and only the entries listed below, including update times and queue status. Answers aren’t saved."}
      </small>
      {!!selected.length && (
        <ScrollArea className={s.list}><ol aria-label="Selected entries">
          {selected.map((entry, index) => (
            <li key={entry.id}>
              <small>[{index + 1}]</small>
                {stale.has(entry.id)
                  ? <span role="alert">An entry changed. Remove it and review your selection again</span>
                  : <span>{entry.body}</span>}
              <Button size="sm" disabled={busy} aria-label={`Remove entry ${index + 1}`}
                onClick={() => select(selected.filter(item => item !== entry))}>Remove</Button>
            </li>
          ))}
        </ol></ScrollArea>
      )}
      <div className={s.row}>
        <Button size="sm" variant="outline" aria-expanded={choosing} disabled={busy}
          onClick={() => setChoosing(!choosing)}>
          {choosing ? "Done" : "Add Personal entries"}
        </Button>
        <small>{selected.length ? `${selected.length} selected` : "No entries selected"}</small>
      </div>
      {choosing && (
        <>
          <Input changes={changes} className={s.field} aria-label="Find Personal entries"
            placeholder="Search Personal entries" value={search}
            onChange={event => setSearch(event.target.value)} />
          <small>Up to {contextLimit} entries and 24,000 characters. Drafts, replies and entries with files stay private.</small>
          {matches.length ? (
            <ScrollArea className={s.list}><ul aria-label="Available Personal entries">
              {matches.map((entry, index) => (
                <li key={entry.id}>
                  <span>{entry.body}</span>
                  <Button size="sm" variant="outline" aria-label={`Add entry ${index + 1}`}
                    disabled={selected.length >= contextLimit || length + entry.body.length > textLimit}
                    onClick={() => select([...selected, entry])}>Add</Button>
                </li>
              ))}
            </ul></ScrollArea>
          ) : <small>No other Personal entries match</small>}
        </>
      )}
      {busy && <small role="status">Waiting for Groq…</small>}
      {error && <small role="alert">{error}</small>}
      {answer && (
        <div className={s.answer} role="status">
          <small>Groq · GPT-OSS 20B</small>
          <p>{answer}</p>
        </div>
      )}
    </div>
  );
}
