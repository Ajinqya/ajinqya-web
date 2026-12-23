import test from "node:test";
import assert from "node:assert/strict";
import { taskAnswer, chooseSources, chatHistory } from "../src/app/workbench/search-chat.ts";
import { passagesFor } from "../src/app/workbench/semantic.ts";
import { findThoughts } from "../src/app/workbench/find-thoughts.ts";

const entry = (id, body, meta = {}) => ({ id, body, meta, revision: 1, updated: "2026-12-22T06:25:00Z" });
const tasks = Array.from({ length: 16 }, (_, i) =>
  entry("t" + i, "To-do", {
    work: i % 2 === 0,
    todo: { title: "Call " + i, completed: i >= 14 ? "2026-12-19" : undefined },
  }),
);

test("pending questions count the whole task list across streams, including unscheduled items", () => {
  const question = "how many tasks are pending";
  const result = taskAnswer(question, [
    ...tasks,
    entry("z", "Draft", { draft: true, todo: { title: "hidden" } }),
  ]);
  assert.equal(result.answer, "You have **14 pending to-dos**.");
  assert.equal(result.sources.length, 14);
  assert.equal(taskAnswer("How many open to-dos?", []).sources.length, 0);
  assert.equal(taskAnswer("How many to dos are not done?", tasks).sources.length, 14);
  assert.equal(taskAnswer("How many tasks have I completed?", tasks).sources.length, 2);
  assert.equal(taskAnswer("How many tasks in total?", tasks).sources.length, 16);
  const done = taskAnswer("And completed?", tasks, result);
  assert.equal(done.sources.length, 2);
  assert.equal(taskAnswer("Which ones?", tasks, done).sources.length, 2);
  assert.equal(taskAnswer("Which ones?", tasks, result).sources.length, 14);
  for (const q of [
    "How many tasks are pending on Moonshot?",
    "How many tasks did I finish yesterday?",
    "Which tasks are due tomorrow?",
    "What should I do first?",
    "work tasks",
  ])
    assert.equal(taskAnswer(q, tasks), undefined);
});

test("history preserves order, removes old citation numbers and never contains raw sources", () => {
  const turns = Array.from({ length: 10 }, (_, i) => ({
    question: "Question " + i,
    answer: "Answer [1].",
    sources: tasks,
  }));
  const history = chatHistory(turns, true);
  assert.equal(history.length, 6);
  assert.deepEqual(history[0], { question: "Question 4", answer: "Answer." });
  assert.equal(history.at(-1).question, "Question 9");
  assert.ok(
    JSON.stringify(
      chatHistory(
        turns.map((turn) => ({ ...turn, answer: "a".repeat(5000) })),
        true,
      ),
    ).length <= 12000,
  );
  assert.deepEqual(chatHistory([taskAnswer("pending tasks", tasks)], false), []);
  assert.deepEqual(chatHistory([], true), []);
});

test("new queries find previously unseen Work text, use context and respect the current revision and budget", () => {
  const old = entry("personal", "The weekend painting project");
  const work = entry("work", "Complete the dictation prototype next week", { work: true });
  assert.deepEqual(passagesFor(work), []);
  assert.deepEqual(passagesFor(work, true), [work.body]);
  const entries = [old, work, ...tasks];
  const eligible = new Map(entries.map((e) => [e.id, e]));
  const previous = { question: "Painting?", answer: "The weekend.", sources: [old] };
  const results = findThoughts(entries, "dictation", "2026-12-22", []);
  assert.deepEqual(chooseSources("dictation", results, eligible, previous, 24000), [work]);
  assert.deepEqual(chooseSources("compare that to dictation", results, eligible, previous, 24000), [
    work,
    old,
  ]);
  assert.deepEqual(chooseSources("why?", [], eligible, previous, 24000), [old]);
  assert.deepEqual(
    chooseSources(
      "what about that?",
      [],
      eligible,
      { ...previous, sources: [{ ...old, revision: 0 }] },
      24000,
    ),
    [],
  );
  assert.equal(chooseSources("what should I do first?", [], eligible, undefined, 24000).length, 8);
  assert.deepEqual(chooseSources("dictation", results, eligible, undefined, 3), []);
  assert.deepEqual(chooseSources("dictation", results, new Map(), previous, 24000), []);
});
