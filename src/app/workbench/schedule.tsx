import { useEffect, useState } from "react";
import {
  available,
  calendarFile,
  calendarLink,
  dayOf,
  india,
  indiaTime,
  type Range,
  type Task,
  type Todo,
} from "./daily";
import { calendar, connectCalendar, googleClient, loadCalendar } from "./calendar-client";
import { Button } from "./button";
import d from "./daily.module.css";

const clock = new Intl.DateTimeFormat("en-IN", { timeZone: india, hour: "numeric", minute: "2-digit" });
export function timeLabel(slot: Range) {
  return clock.format(new Date(slot.start)) + " – " + clock.format(new Date(slot.end)) + " IST";
}

export function Schedule({
  task,
  todo,
  save,
  locked,
  setLocked,
  demo,
}: {
  task: Task;
  todo: Todo;
  save: (todo: Todo) => Promise<void>;
  locked: boolean;
  setLocked: (value: boolean) => void;
  demo: boolean;
}) {
  const today = dayOf(new Date());
  const [day, setDay] = useState(todo.day && todo.day >= today ? todo.day : today);
  const [accounts, setAccounts] = useState<string[]>([]);
  const [dest, destination] = useState("");
  const [restored, restore] = useState(false);
  const [ready, setReady] = useState(false);
  const [choice, choose] = useState("");
  const [error, fail] = useState("");
  const [result, show] = useState<{ key: string; slots: Range[] }>();
  const [manual, change] = useState("");
  const duration = todo.estimate || 30;
  const key = [day, duration, todo.due, ...accounts].join("/");
  const slots = result?.key === key ? result.slots : undefined;
  const slot = slots?.find((s) => s.start === choice);
  const start = manual ? indiaTime(day, manual) : 0;
  const [opened] = useState(Date.now);
  const canExport = start > opened && duration > 0 && duration <= 1440;
  const canConnect = googleClient && !demo;
  useEffect(() => {
    if (!canConnect) return;
    let active = true;
    calendar("list")
      .then(({ accounts }) => {
        if (!active) return;
        setAccounts(accounts);
        destination(accounts.length === 1 ? accounts[0] : "");
        restore(true);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [canConnect]);
  async function run(action: () => Promise<void>) {
    if (locked) return;
    setLocked(true);
    fail("");
    try {
      await action();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Couldn’t connect. Try again");
    } finally {
      setLocked(false);
    }
  }
  async function connect() {
    const { accounts, email } = await calendar("connect", { code: await connectCalendar() });
    setAccounts(accounts);
    destination(email);
    show(undefined);
    choose("");
  }
  async function disconnect(email: string) {
    const { accounts } = await calendar("disconnect", { email });
    setAccounts(accounts);
    if (email === dest) destination(accounts.length === 1 ? accounts[0] : "");
    show(undefined);
    choose("");
  }
  async function check() {
    show(undefined);
    choose("");
    const { busy } = await calendar("find", {
      accounts,
      range: {
        start: new Date(indiaTime(day, "00:00")).toISOString(),
        end: new Date(indiaTime(day, "00:00") + 86400000).toISOString(),
      },
    });
    show({ key, slots: available(day, duration, busy, Date.now(), todo.due) });
  }
  async function reserve() {
    if (!slot || !todo.title.trim()) return;
    const { event } = await calendar("book", {
      accounts,
      destination: dest,
      id: task.id,
      title: todo.title.trim(),
      range: slot,
    });
    try {
      await save({ ...todo, day, event });
    } catch {
      show(undefined);
      fail("Event created. Reload to check the to-do before booking again");
    }
  }
  const manualSlot = canExport
    ? {
        start: new Date(start).toISOString(),
        end: new Date(start + duration * 60000).toISOString(),
      }
    : undefined;
  return (
    <div className={d.fields}>
      <div className={d.line}>
        <label>
          Date in IST
          <input
            type="date"
            required
            value={day}
            min={today}
            onChange={(e) => {
              setDay(e.target.value);
              choose("");
            }}
          />
        </label>
        <small>{duration} min</small>
      </div>
      {canConnect ? (
        <>
          {!restored ? (
            !error && <p role="status">Checking saved calendars…</p>
          ) : (
            <>
              <p>
                {accounts.length > 1
                  ? "Choose where to add the event. Find time checks all connected calendars."
                  : accounts.length
                    ? "Find time checks your primary calendar."
                    : "Connect once to check your primary calendar whenever you schedule a to-do."}
              </p>
              {accounts.map((email) => (
                <div key={email} className={d.line}>
                  <label>
                    <input
                      type="radio"
                      name="destination"
                      checked={email === dest}
                      onChange={() => destination(email)}
                    />{" "}
                    {email}
                  </label>
                  <Button aria-label={"Disconnect " + email} onClick={() => run(() => disconnect(email))}>
                    Disconnect
                  </Button>
                </div>
              ))}
              <div className={d.line}>
                {ready ? (
                  <Button variant="outline" onClick={() => run(connect)}>
                    {accounts.length ? "Add or reconnect an account" : "Connect Google Calendar"}
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() =>
                      run(async () => {
                        await loadCalendar();
                        setReady(true);
                      })
                    }
                  >
                    {accounts.length ? "Manage connections" : "Load Google Calendar"}
                  </Button>
                )}
                {!!accounts.length && (
                  <Button
                    variant="outline"
                    disabled={!day || day < today || duration > 1440 || duration <= 0}
                    onClick={() => run(check)}
                  >
                    Find time
                  </Button>
                )}
              </div>
              {slots &&
                (slots.length ? (
                  <>
                    <label>
                      Available across connected calendars
                      <select value={choice} onChange={(e) => choose(e.target.value)}>
                        <option value="">Choose a time</option>
                        {slots.map((s) => (
                          <option key={s.start} value={s.start}>
                            {timeLabel(s)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {slot && !dest && <p>Choose a calendar above to add the event</p>}
                    {slot && dest && (
                      <>
                        <p>
                          “{todo.title}” on {dest} · {day} · {timeLabel(slot)}
                        </p>
                        <Button variant="solid" disabled={!todo.title.trim()} onClick={() => run(reserve)}>
                          Add to Google Calendar
                        </Button>
                      </>
                    )}
                  </>
                ) : (
                  <p>No free time between 9 am and 7 pm before the deadline. Try another day</p>
                ))}
            </>
          )}
        </>
      ) : (
        <p>
          {demo ? "Calendar connections are off in the demo" : "Google Calendar isn’t configured"}. Pick a
          time to prepare an event. Availability hasn’t been checked.
        </p>
      )}
      {(!canConnect || restored || error) && !accounts.length && (
        <div className={d.line}>
          <label>
            Start time
            <input type="time" value={manual} onChange={(e) => change(e.target.value)} />
          </label>
          {manualSlot && todo.title.trim() && (
            <>
              <a href={calendarLink(todo.title, manualSlot)} target="_blank" rel="noreferrer">
                Review in Google Calendar
              </a>
              <a
                href={
                  "data:text/calendar;charset=utf-8," +
                  encodeURIComponent(calendarFile(task.id, todo.title, manualSlot))
                }
                download="workbench.ics"
              >
                Download calendar file
              </a>
            </>
          )}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
