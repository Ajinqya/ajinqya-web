import { useEffect, useState } from "react";
import { calendar, googleClient } from "./calendar-client";
import { cloud } from "./store";
import { dayOf, indiaTime, nextBlock, type Range, type Task, type Todo } from "./daily";
import { timeLabel } from "./schedule";
import { Button } from "./button";
import { Modal } from "./modal";
import d from "./daily.module.css";

type Snapshot = { morning?: boolean; day: string; accounts: string[]; busy: Range[] };
export type Suggestion = NonNullable<ReturnType<typeof nextBlock>> & Snapshot;

function sample(day: string, now: number, opened: number): Snapshot {
  const minute = 60000;
  const start = indiaTime(day, "09:00");
  const morning = now > indiaTime(day, "17:00");
  const baseline = dayOf(new Date(opened)) === day ? opened : start;
  const free = morning
    ? indiaTime(day, "10:30")
    : Math.max(start + 15 * minute, Math.ceil((baseline + 5 * minute) / (15 * minute)) * 15 * minute);
  return {
    day,
    morning,
    accounts: ["Personal", "Work"],
    busy: [
      { start: new Date(start).toISOString(), end: new Date(free).toISOString() },
      {
        start: new Date(free + 45 * minute).toISOString(),
        end: new Date(free + 75 * minute).toISOString(),
      },
    ],
  };
}

export function useDailyPlan(day: string, tasks: Task[], demo: boolean, enabled: boolean) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [failure, fail] = useState("");
  const [now, tick] = useState(Date.now);
  const [revision, refresh] = useState(0);
  const [later, skip] = useState<{ day: string; ids: string[] }>({ day, ids: [] });
  const skipped = later.day === day ? later.ids : [];
  const [initial] = useState(Date.now);
  const dataSample = demo ? sample(day, now, initial) : undefined;
  const time = dataSample?.morning ? indiaTime(day, "09:00") : now;
  const pending =
    enabled &&
    tasks.some(({ meta: { todo } }) => !todo.completed && !todo.event && (!todo.day || todo.day <= day));
  const active = pending && time < indiaTime(day, "19:00") && !!cloud && !!googleClient && !demo;
  useEffect(() => {
    if (demo) {
      const timer = window.setInterval(() => tick(Date.now()), 15000);
      return () => clearInterval(timer);
    }
    if (!active) return;
    let version = 0;
    let last = 0;
    async function update(force = false) {
      if (document.hidden) return;
      const current = Date.now();
      tick(current);
      if (!force && current - last < 300000) return;
      last = current;
      const attempt = ++version;
      try {
        const { accounts } = await calendar("list");
        if (attempt !== version) return;
        const range = {
          start: new Date(indiaTime(day, "09:00")).toISOString(),
          end: new Date(indiaTime(day, "19:00")).toISOString(),
        };
        const { busy } = accounts.length ? await calendar("find", { accounts, range }) : { busy: [] };
        if (attempt !== version) return;
        setSnapshot({ day, accounts, busy });
        fail("");
      } catch (error) {
        if (attempt !== version) return;
        setSnapshot(undefined);
        fail(error instanceof Error ? error.message : "Couldn’t check your calendars");
      }
    }
    const changed = () => {
      setSnapshot(undefined);
      void update(true);
    };
    const visible = () => void update();
    const timer = window.setInterval(visible, 15000);
    const start = window.setTimeout(changed, 0);
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("workbench:calendars", changed);
    return () => {
      version++;
      clearTimeout(start);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("workbench:calendars", changed);
    };
  }, [day, active, revision, demo]);
  const data = demo ? dataSample : active ? snapshot : undefined;
  const ready = pending && data?.day === day && data.accounts.length > 0;
  const block = ready
    ? nextBlock(
        tasks,
        day,
        time,
        [...data.busy, ...tasks.flatMap((t) => (t.meta.todo.event ? [t.meta.todo.event] : []))],
        skipped,
      )
    : undefined;
  const suggestion = block && data ? { ...data, ...block } : undefined;
  return {
    suggestion,
    failure: active ? failure : "",
    retry: () => refresh((v) => v + 1),
    later: (id: string) => skip({ day, ids: [...skipped, id] }),
    reset: () => skip({ day, ids: [] }),
    skipped: ready && skipped.length > 0,
  };
}

export function PlanReview({
  plan,
  demo,
  close,
  save,
}: {
  plan: Suggestion;
  demo: boolean;
  close: (recheck?: boolean) => void;
  save: (task: Task, todo: Todo) => Promise<boolean>;
}) {
  const { task, slot, accounts, day } = plan;
  const todo = task.meta.todo;
  const [destination, select] = useState(accounts.length === 1 ? accounts[0] : "");
  const [busy, lock] = useState(false);
  const [error, fail] = useState("");
  async function confirm() {
    if (busy || !destination || error) return;
    lock(true);
    try {
      if (!demo && (Date.parse(slot.start) <= Date.now() || dayOf(new Date()) !== day))
        throw Error("That time has passed. Close this window to check again");
      const { event } = demo
        ? { event: { ...slot, url: "" } }
        : await calendar("book", { accounts, range: slot, id: task.id, title: todo.title, destination });
      if (!(await save(task, { ...todo, day, event }))) {
        fail("Event created. Reload and check Google Calendar before trying again");
        return;
      }
      close();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Couldn’t confirm the booking. Check your calendar");
    } finally {
      lock(false);
    }
  }
  return (
    <Modal title={demo ? "Sample booking" : "Schedule to-do"} busy={busy} close={() => close(!!error)}>
      <div className={d.fields}>
        <strong className={d.planTitle}>{todo.title}</strong>
        <span>
          {plan.morning ? "Sample morning" : "Today"} · {timeLabel(slot)}
        </span>
        <fieldset disabled={busy || !!error} className={d.fields}>
          <legend>Which calendar?</legend>
          {accounts.map((email) => (
            <div key={email} className={d.line}>
              <label>
                <input
                  type="radio"
                  name="plan-calendar"
                  checked={email === destination}
                  onChange={() => select(email)}
                />
                {email}
              </label>
            </div>
          ))}
        </fieldset>
        {demo && <small>Preview only. Your Google calendars won’t change.</small>}
        {error && <p role="alert">{error}</p>}
        <div className={d.end}>
          <Button size="lg" disabled={busy} onClick={() => close(!!error)}>
            {error ? "Check again" : "Cancel"}
          </Button>
          {!error && (
            <Button size="lg" variant="solid" disabled={busy || !destination} onClick={confirm}>
              {demo ? "Add to sample calendar" : "Add to Google Calendar"}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
