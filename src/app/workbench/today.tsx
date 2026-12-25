import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { AccordionPanel } from "./accordion";
import { Button } from "./button";
import { Modal } from "./modal";
import { PlanReview, useDailyPlan, type Suggestion } from "./planning";
import { Schedule, timeLabel } from "./schedule";
import {
  type Task,
  type Todo,
  type Prompt,
  dayOf,
  dailyPrompts,
  dailyCandidates,
  withDailySuggestions,
  belongsToday,
  estimateNote,
  greetings,
  india,
  tasteFor,
} from "./daily";
import type { Entry } from "./store";
import { useLunaResult } from "./luna-client";
import { LunaStatus } from "./luna-settings";
import { Preview } from "./media";
import { Tooltip } from "./controls";
import s from "./workspace.module.css";
import d from "./daily.module.css";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: india,
  weekday: "long",
  day: "numeric",
  month: "long",
});
const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: india,
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
});
const hourFormat = new Intl.DateTimeFormat("en-GB", { timeZone: india, hour: "2-digit", hourCycle: "h23" });
function Heading({ onDay, invite }: { onDay: (day: string) => void; invite?: () => void }) {
  const [now, tick] = useState(() => new Date());
  const pool = greetings(Number(hourFormat.format(now)));
  const [greeting, change] = useState(pool[0]);
  const period = pool[0];
  useEffect(() => {
    let timer: number;
    function update() {
      clearTimeout(timer);
      const current = new Date();
      tick(current);
      onDay(dayOf(current));
      timer = window.setTimeout(update, 1000 - current.getMilliseconds());
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [onDay]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const key = "workbench:greeting";
      const choices = greetings(Number(hourFormat.format(new Date())));
      try {
        const options = choices.filter((g) => g !== sessionStorage.getItem(key));
        const next = options[Math.floor(Math.random() * options.length)];
        sessionStorage.setItem(key, next);
        change(next);
      } catch {
        change(choices[0]);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [period]);
  return (
    <div className={s.title}>
      <div className={s.greeting}>
        <time suppressHydrationWarning className={d.clock}>
          {dateFormat.format(now).replace(" ", ", ")} · {timeFormat.format(now)} IST
        </time>
        <h1 suppressHydrationWarning className="text-balance">
          {greeting}
        </h1>
      </div>
      {invite && (
        <Button size="lg" variant="outline" onClick={invite}>
          Use Luna
        </Button>
      )}
    </div>
  );
}
function Visual({ entry, open }: { entry: Entry; open: () => void }) {
  const file = entry.meta!.files![0];
  const label = "Open in Taste · " + entry.meta!.memory!.title;
  return (
    <div className={d.art}>
      <Preview
        file={file}
        expanded
        hideFilename
        imagePreview={(url) => (
          <button type="button" aria-label={label} onClick={open}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" />
          </button>
        )}
      />
      {file.type.startsWith("video/") && (
        <Tooltip label="Open in Taste">
          <Button aria-label={label} onClick={open} leading={<Icon name="arrow-up-right" size={16} />} />
        </Tooltip>
      )}
    </div>
  );
}
export function newTodo(title = "", source?: Entry): Task {
  const now = new Date();
  return {
    id: crypto.randomUUID(),
    kind: "note",
    updated: now.toISOString(),
    body: "To-do",
    revision: 0,
    meta: {
      work: source?.meta?.work,
      todo: {
        title: title.slice(0, 500),
        day: dayOf(now),
        sourceId: source?.id,
        suggestion: source ? title : undefined,
      },
    },
  };
}
export function TaskEditor({
  task,
  close,
  remove,
  save,
  demo,
  source,
  open,
}: {
  task: Task;
  close: () => void;
  remove: () => void;
  save: (todo: Todo) => Promise<void>;
  demo: boolean;
  source?: Entry;
  open: (entry: Entry) => void;
}) {
  const [todo, edit] = useState(task.meta.todo);
  const [calendar, schedule] = useState(false);
  const [locked, lock] = useState(false);
  const [error, fail] = useState("");
  const update = (value: Partial<Todo>) => edit((old) => ({ ...old, ...value }));
  const valid =
    !!todo.title.trim() &&
    (todo.estimate === undefined ||
      (Number.isInteger(todo.estimate) && todo.estimate > 0 && todo.estimate <= 1440));
  return (
    <Modal title={task.revision ? "Edit to-do" : "Add to-do"} busy={locked} close={close}>
      <form
        className={d.fields}
        onSubmit={async (e) => {
          e.preventDefault();
          if (locked || !valid) return;
          lock(true);
          try {
            await save(todo);
          } catch {
            fail("Couldn’t save. Reload to check for changes");
          } finally {
            lock(false);
          }
        }}
      >
        <fieldset disabled={locked}>
          <label>
            To-do
            <input
              required
              maxLength={500}
              value={todo.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </label>
          {source && (
            <Button
              size="lg"
              onClick={() => {
                close();
                open(source);
              }}
            >
              View original thought
            </Button>
          )}
          <div className={d.line}>
            <label>
              Planned day
              <input
                type="date"
                value={todo.day ?? ""}
                onChange={(e) => update({ day: e.target.value || undefined })}
              />
            </label>
            <label>
              Deadline in IST
              <input
                type="datetime-local"
                value={todo.due ?? ""}
                onChange={(e) => update({ due: e.target.value || undefined })}
              />
            </label>
            <label>
              Estimate in minutes
              <input
                type="number"
                min="1"
                max="1440"
                value={todo.estimate ?? ""}
                onChange={(e) => update({ estimate: e.target.valueAsNumber || undefined })}
              />
            </label>
          </div>
          {todo.event && demo ? (
            <span>Sample event · {timeLabel(todo.event)}</span>
          ) : todo.event ? (
            <a href={todo.event.url} target="_blank" rel="noreferrer">
              View event · {dayOf(new Date(todo.event.start))} · {timeLabel(todo.event)}
            </a>
          ) : (
            !todo.completed && (
              <Button
                size="lg"
                variant="outline"
                aria-expanded={calendar}
                onClick={() => schedule(!calendar)}
              >
                {calendar ? "Hide calendar" : "Schedule"}
              </Button>
            )
          )}
          {calendar && valid && <Schedule {...{ todo, task, save, demo, locked, setLocked: lock }} />}
          {error && <p role="alert">{error}</p>}
          <div className={d.end}>
            {!!task.revision && (
              <Button size="lg" onClick={remove}>
                Delete to-do
              </Button>
            )}
            <Button size="lg" variant="solid" type="submit" disabled={!valid}>
              {task.revision ? "Save" : "Add to-do"}
            </Button>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
function Reflection({
  task,
  save,
  close,
  disabled,
}: {
  task: Task;
  save: (todo: Todo) => void;
  close: () => void;
  disabled: boolean;
}) {
  const [todo, set] = useState(task.meta.todo);
  return (
    <form
      className={d.fields}
      onSubmit={(e) => {
        e.preventDefault();
        save(todo);
      }}
    >
      <label>
        What felt rewarding?
        <textarea
          value={todo.reflection ?? ""}
          rows={2}
          onChange={(e) => set({ ...todo, reflection: e.target.value })}
        />
      </label>
      <div className={d.line}>
        <label>
          Actual minutes
          <input
            type="number"
            min={1}
            value={todo.minutes ?? ""}
            onChange={(e) => set({ ...todo, minutes: e.target.valueAsNumber || undefined })}
          />
        </label>
        <small>
          {todo.estimate ? todo.estimate + " min planned" + (todo.minutes ? " · " : "") : ""}
          {estimateNote(todo)}
        </small>
        <Button size="lg" disabled={disabled} onClick={close}>
          Close
        </Button>
        <Button size="lg" variant="outline" disabled={disabled} type="submit">
          Save reflection
        </Button>
      </div>
    </form>
  );
}
export function Today({
  demo,
  luna,
  allContent,
  invite,
  attached,
  items,
  memories,
  tasks,
  edit,
  save,
  open,
  taste,
  attach,
  skip,
  disabled,
}: {
  demo: boolean;
  luna?: string;
  allContent: boolean;
  invite?: () => void;
  attached?: string;
  items: Entry[];
  memories: Entry[];
  tasks: Task[];
  edit: (t: Task) => void;
  save: (task: Task, todo: Todo) => Promise<boolean>;
  open: (entry: Entry) => void;
  taste: (id: string) => void;
  attach: (prompt: Prompt, from?: DOMRect) => void;
  skip: (entry: Entry) => void;
  disabled: boolean;
}) {
  const [day, setDay] = useState(() => dayOf(new Date()));
  const [all, setAll] = useState(false);
  const [reflect, setReflect] = useState("");

  const [review, setReview] = useState<Suggestion>();
  const plan = useDailyPlan(day, tasks, demo, !all);
  const pick = plan.suggestion;
  const recommended = pick?.task.id;
  const rows = useMemo(
    () =>
      tasks
        .filter((t) => all || t.id === recommended || belongsToday(t.meta.todo, day))
        .sort(
          (a, b) =>
            Number(b.id === recommended) - Number(a.id === recommended) ||
            Number(!!a.meta.todo.completed) - Number(!!b.meta.todo.completed),
        ),
    [tasks, all, day, recommended],
  );
  const local = useMemo(() => dailyPrompts(items, tasks), [items, tasks]);
  const candidates = useMemo(() => dailyCandidates(items, tasks, local), [items, tasks, local]);
  const daily = useLunaResult(luna, "daily", day, candidates, allContent);
  const prompts = useMemo(
    () => withDailySuggestions(local, candidates, daily.data),
    [local, candidates, daily.data],
  );
  const [position, move] = useState(0);
  const index = Math.min(position, Math.max(0, prompts.length - 1));
  const prompt = prompts[index];
  const sources = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const reference = useMemo(
    () =>
      tasteFor(
        memories,
        rows.map((t) => t.meta.todo.title).join(" ") + " " + (prompt?.source.body ?? ""),
        day,
      ),
    [memories, rows, prompt, day],
  );
  const [expanded, expand] = useState(false);
  const recent = tasks
    .filter(
      (t) =>
        t.meta.todo.completed &&
        Date.parse(t.meta.todo.completed) >= Date.parse(day + "T00:00+05:30") - 6 * 86400000,
    )
    .sort((a, b) => Date.parse(b.meta.todo.completed!) - Date.parse(a.meta.todo.completed!));
  const weekly = useLunaResult(expanded ? luna : undefined, "weekly", day, recent, allContent);
  return (
    <>
      <Heading onDay={setDay} invite={invite} />
      <section className={d.block}>
        <div className={d.heading}>
          <h2>{all ? "All to-dos" : "Today"}</h2>
          {tasks.length > 0 && (
            <Button size="lg" onClick={() => setAll(!all)}>
              {all ? "Today" : "All to-dos"}
            </Button>
          )}
          <Button
            size="lg"
            variant="outline"
            disabled={disabled}
            leading={<Icon name="plus" size={14} />}
            onClick={() => edit(newTodo())}
          >
            Add to-do
          </Button>
        </div>
        {plan.failure && (
          <div className={d.line}>
            <small role="status">{plan.failure}</small>
            <Button size="lg" onClick={plan.retry}>
              Retry
            </Button>
          </div>
        )}
        {review && (
          <PlanReview
            plan={review}
            demo={demo}
            save={save}
            close={(recheck) => {
              setReview(undefined);
              if (recheck) plan.retry();
            }}
          />
        )}
        {!rows.length && (
          <p className={d.empty}>{all ? "Add your first to-do" : "Nothing planned for today"}</p>
        )}
        {rows.map((task) => {
          const t = task.meta.todo;
          const source = t.sourceId ? sources.get(t.sourceId) : undefined;
          return (
            <div key={task.id} className={d.row}>
              <div
                className={d.task}
                data-suggested={task.id === recommended}
                data-complete={!!t.completed}
              >
                <input
                  type="checkbox"
                  checked={!!t.completed}
                  aria-label={t.title}
                  disabled={disabled}
                  onChange={async () => {
                    if (
                      await save(task, {
                        ...t,
                        completed: t.completed ? undefined : new Date().toISOString(),
                      })
                    )
                      setReflect(t.completed ? "" : task.id);
                  }}
                />
                <button className={d.name} disabled={disabled} onClick={() => edit(task)}>
                  <span>{t.title}</span>
                  {t.event && (
                    <small>
                      {dayOf(new Date(t.event.start))} · {timeLabel(t.event)}
                    </small>
                  )}
                  {all && t.completed && <small>Completed · {dayOf(new Date(t.completed))}</small>}
                  {!t.completed && all && <small>{t.day || "Unscheduled"}</small>}
                </button>
                {t.completed ? (
                  <Button
                    size="lg"
                    aria-expanded={reflect === task.id}
                    aria-controls={"reflect-" + task.id}
                    onClick={() => setReflect(reflect === task.id ? "" : task.id)}
                  >
                    Reflect
                  </Button>
                ) : (
                  t.due && <small>Due {t.due.replace("T", " ")}</small>
                )}
                {source && (
                  <Button
                    size="lg"
                    aria-label="View original thought"
                    leading={<Icon name="note" size={16} />}
                    onClick={() => open(source)}
                  />
                )}
              </div>
              {pick && pick.task.id === task.id && (
                <div className={d.plan}>
                  <div>
                    <span>{timeLabel(pick.slot)}</span>
                    <small>
                      {demo
                        ? pick.morning
                          ? "Sample morning · 2 calendars"
                          : "2 sample calendars"
                        : pick.accounts.length === 1
                          ? "Free on your calendar"
                          : "Free across " + pick.accounts.length + " calendars"}{" "}
                      · {pick.minutes} min{t.estimate ? "" : " suggested"}
                    </small>
                  </div>
                  <Button size="lg" variant="outline" disabled={disabled} onClick={() => setReview(pick)}>
                    Schedule
                  </Button>
                  <Button size="lg" disabled={disabled} onClick={() => plan.later(task.id)}>
                    Maybe later
                  </Button>
                </div>
              )}
              <AccordionPanel id={"reflect-" + task.id} open={!!t.completed && reflect === task.id}>
                {t.completed && (
                  <Reflection
                    key={task.revision}
                    task={task}
                    disabled={disabled}
                    close={() => setReflect("")}
                    save={async (next) => {
                      if (await save(task, next)) setReflect("");
                    }}
                  />
                )}
              </AccordionPanel>
            </div>
          );
        })}
        {plan.skipped && !pick && (
          <Button size="lg" onClick={plan.reset}>
            Show suggestions again
          </Button>
        )}
        {!!recent.length && (
          <details
            className={d.week}
            open={expanded}
            onToggle={(event) => expand(event.currentTarget.open)}
          >
            <summary>Completed in the past 7 days · {recent.length}</summary>
            <LunaStatus state={weekly} label="Luna is looking back at your week…" />
            {weekly.data && (
              <div className={d.insight}>
                <small>
                  Weekly reflection · Luna · {weekly.data.selection.length} {allContent ? "" : "Personal "}
                  {weekly.data.selection.length === 1 ? "to-do" : "to-dos"}
                </small>
                <p>{weekly.data.result.summary}</p>
                <strong>{weekly.data.result.question}</strong>
              </div>
            )}
            {recent.map(({ id, meta: { todo: t } }) => (
              <div key={id}>
                <strong>{t.title}</strong>
                <small>
                  {t.minutes ? t.minutes + " min" + (t.estimate ? " · " : "") : ""}
                  {estimateNote(t)}
                </small>
                <p>{t.reflection}</p>
              </div>
            ))}
          </details>
        )}
      </section>
      <LunaStatus state={daily} label="Luna is reviewing today’s thoughts…" />
      {prompt && prompt.source.id !== attached && (
        <section className={d.block}>
          <div className={d.line}>
            <button className={d.origin} onClick={() => open(prompt.source)}>
              <Icon name="note" size={14} />
              From your thoughts
              {prompt.luna && <small>· Luna</small>}
            </button>
            <div className={d.pager}>
              {prompts.length > 1 && (
                <>
                  <Button
                    size="lg"
                    aria-label="Previous suggestion"
                    leading={<Icon name="chevron-left" />}
                    onClick={() => move((index + prompts.length - 1) % prompts.length)}
                  />
                  <small>
                    {index + 1} of {prompts.length}
                  </small>
                  <Button
                    size="lg"
                    aria-label="Next suggestion"
                    leading={<Icon name="chevron-right" />}
                    onClick={() => move((index + 1) % prompts.length)}
                  />
                </>
              )}
              <Button size="lg" disabled={disabled} onClick={() => skip(prompt.source)}>
                Dismiss
              </Button>
            </div>
          </div>
          <div className={d.line}>
            <p className={d.question} aria-live="polite">
              {prompt.text}
            </p>
            <Button
              size="lg"
              variant="outline"
              disabled={disabled}
              onClick={(e) => {
                if (prompt.action === "Create to-do") edit(newTodo(prompt.text, prompt.source));
                else
                  attach(
                    prompt,
                    e.detail ? e.currentTarget.previousElementSibling?.getBoundingClientRect() : undefined,
                  );
              }}
            >
              {prompt.action}
            </Button>
          </div>
        </section>
      )}
      {reference && <Visual key={reference.id} entry={reference} open={() => taste(reference.id)} />}
    </>
  );
}
