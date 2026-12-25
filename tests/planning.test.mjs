import assert from "node:assert/strict";
import test from "node:test";
import { nextBlock, indiaTime } from "../src/app/workbench/daily.ts";

const day = "2026-12-25";
const clock = (time) => indiaTime(day, time);
const block = (from, to) => ({
  start: new Date(clock(from)).toISOString(),
  end: new Date(clock(to)).toISOString(),
});
const task = (id, changes = {}) => ({ id, meta: { todo: { title: id, day, ...changes } } });
const busy = [block("09:00", "10:30"), block("11:15", "12:00")];

test("Today picks one fitting task across both calendars, preserves inputs and honours Maybe later", () => {
  const tasks = [
    task("Later", { day: "2026-12-26" }),
    task("Long", { estimate: 60 }),
    task("Small"),
    task("Urgent", { estimate: 45, due: day + "T11:15" }),
    task("Done", { completed: "done" }),
    task("Booked", { event: busy[0] }),
  ];
  const initial = structuredClone(tasks);
  const plan = (skip) => nextBlock(tasks, day, clock("09:05"), busy, skip);
  assert.equal(plan().task.id, "Urgent");
  assert.deepEqual(plan().slot, block("10:30", "11:15"));
  assert.equal(plan(["Urgent"]).task.id, "Small");
  assert.equal(plan(["Urgent"]).minutes, 30);
  assert.deepEqual(plan(["Urgent", "Small"]).slot, block("12:00", "13:00"));
  assert.equal(plan(["Urgent", "Small", "Long"]), undefined);
  assert.deepEqual(tasks, initial);
});
test("Preserve day and deadline choices, prefer planned tasks and fall back to undated tasks", () => {
  const due = task("Deadline", { day: undefined, due: day + "T11:00" });
  const unscheduled = task("Any time", { day: undefined, estimate: 15 });
  const after = task("Tomorrow", { day: "2026-12-26" });
  assert.equal(nextBlock([unscheduled, due, after], day, clock("09:00"), busy).task.id, "Deadline");
  assert.equal(nextBlock([unscheduled, due, after], day, clock("10:30"), busy).task.id, "Any time");
  assert.equal(
    nextBlock([task("Yesterday", { day: "2026-12-24" }), unscheduled], day, clock("10:00"), busy).task.id,
    "Yesterday",
  );
  for (const changes of [
    { due: day + "T10:59" },
    { estimate: -1 },
    { estimate: 0 },
    { estimate: 1.2 },
    { estimate: 601 },
    { title: " " },
  ])
    assert.equal(nextBlock([task("invalid", changes)], day, clock("09:00"), busy), undefined);
  assert.equal(nextBlock([due], day, clock("10:00"), [block("09:00", "19:00")]), undefined);
  assert.equal(nextBlock([unscheduled], day, clock("18:45"), []), undefined);
});
test("Every quarter-hour start and several estimates agree with an independent minute grid", () => {
  const mins = (t) => clock("09:00") + 60000 * t;
  for (let now = -15; now <= 600; now += 15) {
    for (const estimate of [1, 14, 15, 16, 30, 45, 90, 155, 600]) {
      let first;
      for (let start = 0; start + estimate <= 600; start += 15) {
        if (start <= now) continue;
        if (
          Array.from({ length: estimate }, (_, i) => start + i).every(
            (i) => i >= 90 && (i < 135 || i >= 180),
          )
        ) {
          first = mins(start);
          break;
        }
      }
      const plan = nextBlock([task("Check", { estimate })], day, mins(now), busy);
      assert.equal(plan && Date.parse(plan.slot.start), first);
      if (plan) assert.equal(Date.parse(plan.slot.end) - first, estimate * 60000);
    }
  }
});
