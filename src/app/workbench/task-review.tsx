import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Button } from "./button";
import { Tooltip } from "./controls";
import { Modal } from "./modal";
import { ScrollArea } from "./scroll-area";
import { LunaStatus } from "./luna-settings";
import { useLunaResult } from "./luna-client";
import { suggestTodos, taskKey, dayOf, freshTitles, type Task } from "./daily";
import type { Entry } from "./store";
import { newTodo } from "./today";
import s from "./workspace.module.css";
import d from "./daily.module.css";

export function TaskReview({
  luna,
  allContent,
  source,
  tasks,
  save,
  close,
}: {
  luna?: string;
  allContent: boolean;
  source: Entry;
  tasks: Task[];
  save: (rows: Task[]) => Promise<void>;
  close: () => void;
}) {
  const ai = useLunaResult(luna, "todos", dayOf(new Date()), [source], allContent);
  const [local] = useState(() => {
    const titles = suggestTodos(source, tasks);
    return (titles.length ? titles : [""]).map((title) => newTodo(title, source));
  });
  // Late results must never overwrite an edit, reinsert a removed row or
  // silently change which rows a user is in the process of saving.
  const [edited, setEdited] = useState<Task[]>();
  const [reviewed, setReviewed] = useState(false);
  const extras = useMemo(
    () =>
      freshTitles(
        ai.data?.result.titles ?? [],
        source,
        tasks,
        [...local, ...(edited ?? [])].map((row) => row.meta.todo.title),
      ),
    [ai.data, source, tasks, local, edited],
  );
  const automatic = useMemo(() => {
    if (edited || local[0].meta.todo.title || !extras.length) return;
    return extras.map((title, index) => {
      const row = newTodo(title, source);
      // Keep the first field mounted so focus and keyboard input survive.
      return index === 0 ? { ...row, id: local[0].id } : row;
    });
  }, [edited, local, extras, source]);
  const rows = edited ?? automatic ?? local;
  function change(next: Task[]) {
    setEdited(next);
    if (automatic || (ai.data && !extras.length)) setReviewed(true);
  }
  function addSuggestions() {
    const existing = rows.filter((row) => row.meta.todo.title.trim());
    setEdited([...existing, ...extras.map((title) => newTodo(title, source))]);
    setReviewed(true);
    focus(existing.length);
  }
  const [busy, setBusy] = useState(false);
  const [error, report] = useState("");
  const list = useRef<HTMLFieldSetElement>(null);
  const filled = rows.filter((row) => row.meta.todo.title.trim());
  const keys = filled.map((row) => taskKey(row.meta.todo.title));
  const duplicate = new Set(keys).size !== keys.length;
  const valid = filled.length > 0 && !duplicate && keys.every(Boolean);

  function focus(index: number) {
    requestAnimationFrame(() => list.current?.querySelectorAll("textarea")[index]?.focus());
  }
  return (
    <Modal title="Review to-dos" busy={busy} close={close}>
      <form
        className={[d.fields, d.reviewForm].join(" ")}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valid || busy) return;
          setEdited(rows);
          setBusy(true);
          report("");
          try {
            await save(filled);
          } catch {
            report("Couldn’t confirm the save. Check Today before trying again");
            setBusy(false);
          }
        }}
      >
        <LunaStatus state={ai} label="Luna is looking for to-dos…" />
        {!ai.pending && (
          <p>
            {automatic
              ? "Review Luna’s suggestions before adding them to Today."
              : rows.some((row) => row.meta.todo.suggestion)
                ? "Edit or remove suggestions before adding them to Today."
                : extras.length && !reviewed
                  ? "Luna found more in this thought."
                  : "No suggestions left. You can write your own to-do."}
          </p>
        )}
        {ai.data &&
          !automatic &&
          !reviewed &&
          (extras.length ? (
            <div className={d.line}>
              <Button size="lg" variant="outline" disabled={busy} onClick={addSuggestions}>
                {extras.length === 1
                  ? "Review 1 Luna suggestion"
                  : "Review " + extras.length + " Luna suggestions"}
              </Button>
            </div>
          ) : (
            <small>Luna found no additional to-dos</small>
          ))}
        {rows.length > 0 && (
          <ScrollArea className={s.dialogList} thumb="auto">
            <fieldset ref={list} disabled={busy} className={d.review}>
              {rows.map(({ id, meta: { todo } }, index) => (
                <div className={d.line} key={id}>
                  <textarea
                    rows={1}
                    aria-label={"To-do " + (index + 1)}
                    maxLength={500}
                    placeholder="What needs doing?"
                    value={todo.title}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                      e.preventDefault();
                      if (e.metaKey || e.ctrlKey) e.currentTarget.form?.requestSubmit();
                      else if (todo.title.trim()) {
                        if (index === rows.length - 1) change([...rows, newTodo("", source)]);
                        focus(index + 1);
                      }
                    }}
                    onChange={(e) => {
                      const title = e.target.value.replace(/[\r\n]+/g, " ");
                      change(
                        rows.map((row) =>
                          row.id !== id
                            ? row
                            : {
                                ...row,
                                meta: { ...row.meta, todo: { ...todo, title } },
                              },
                        ),
                      );
                    }}
                  />
                  <Tooltip label="Remove to-do">
                    <Button
                      size="lg"
                      aria-label={"Remove to-do " + (index + 1)}
                      leading={<Icon name="x" size={16} />}
                      onClick={() => {
                        change(rows.filter((row) => row.id !== id));
                        focus(Math.min(index, rows.length - 2));
                      }}
                    />
                  </Tooltip>
                </div>
              ))}
            </fieldset>
          </ScrollArea>
        )}
        {duplicate && <p role="alert">Remove or change duplicate to-dos</p>}
        {error && <p role="alert">{error}</p>}
        <div className={d.line}>
          <Button
            size="lg"
            disabled={busy}
            variant="outline"
            leading={<Icon name="plus" size={16} />}
            onClick={() => {
              change([...rows, newTodo("", source)]);
              focus(rows.length);
            }}
          >
            Add row
          </Button>
          <Button variant="solid" type="submit" size="lg" disabled={!valid || busy}>
            {busy ? "Saving…" : "Add to Today"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
