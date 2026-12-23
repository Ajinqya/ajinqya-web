import assert from "node:assert/strict";
import test from "node:test";
import {
  asFeedback,
  available,
  belongsToday,
  calendarFile,
  calendarLink,
  dailyPrompt,
  dailyPrompts,
  dailyCandidates,
  withDailySuggestions,
  freshTitles,
  dayOf,
  estimateNote,
  greetings,
  indiaTime,
  tasteFor,
  suggestTodos,
} from "../src/app/workbench/daily.ts";
import { threadIndex, threadComment } from "../src/app/workbench/threads.ts";
import {
  findThoughts,
  automaticCollections,
  matchesFeedbackCommand,
} from "../src/app/workbench/find-thoughts.ts";
import { findRelated } from "../src/app/workbench/semantic.ts";
import { book, conflicts } from "../src/app/workbench/calendar-client.ts";
import { personalText } from "../src/lib/personal-context.ts";

const date = "2026-12-22";
const at = (time) => new Date(indiaTime(date, time)).toISOString();
const note = (id, body, meta = {}) => ({ id, body, meta, revision: 1, updated: at("13:00") });
test("Feedback is a command even without any matching thoughts or a model", () => {
  for (const query of ["", "give", "Give Feed", " GIVE   FEEDBACK ", "feedback", "report a bug", "bug"]) {
    assert.equal(matchesFeedbackCommand(query), true);
    assert.deepEqual(findThoughts([], query, date, []), []);
  }
  for (const query of ["product feedback", "my notes", "guitar", "feedback from last week"])
    assert.equal(matchesFeedbackCommand(query), false);
});
test("Home can browse actions, questions and feedback without dismissing them or clipping a sentence", () => {
  const entries = [
    note(
      "p",
      "Build an audio player so that I can use it anywhere on my site and share recordings in my writing.",
    ),
    note("t", "- [x] Already done\n- [ ] Finish a sketch"),
    note("f", "Workbench should let me write"),
    note("d", "Launch an instrument", { draft: true }),
    note("r", "Launch an instrument", { reviewed: true }),
  ];
  const snapshot = structuredClone(entries);
  const prompts = dailyPrompts(entries, []);
  assert.deepEqual(
    prompts.map((p) => p.action),
    ["Answer", "Create to-do", "Save as feedback"],
  );
  assert.equal(prompts[0].text, "What needs to work in the first version of an audio player?");
  assert.equal(prompts[1].text, "Finish a sketch");
  assert.deepEqual(entries, snapshot);
});
test("Thread keeps the question, original thought, and nested replies in chronological order on reload", () => {
  const original = note("base", "Build one prototype a month.");
  const question = dailyPrompt([original], []).text;
  const answer = threadComment(original, "It has to work", "first", at("13:15"));
  answer.meta.question = question;
  const followUp = threadComment(answer, "An entire workflow", "next", at("14:45"));
  answer.updated = at("18:00");
  for (const ordering of [
    [followUp, answer, original],
    [original, answer, followUp],
    [answer, original, followUp],
  ]) {
    const loaded = JSON.parse(JSON.stringify(ordering));
    const index = threadIndex(loaded);
    assert.deepEqual(index.visible, [original]);
    assert.deepEqual(index.grouped(loaded), [original]);
    assert.deepEqual(index.comments.get("base"), [answer, followUp]);
    assert.equal(index.comments.get("base")[0].meta.question, question);
    assert.equal(index.roots.get("next").id, "base");
    assert.equal(dailyPrompt(loaded, []), undefined);
    assert.equal(personalText(answer), false);
    const hits = findThoughts(loaded, "start to finish", date, []);
    assert.equal(hits[0].id, "first");
    assert.deepEqual(index.grouped(hits), [original]);
  }
  assert.equal(original.body, "Build one prototype a month.");
});
test("Grouping never hides a draft, detached reply or cross-workspace record", () => {
  const parent = note("p", "Work", { work: true });
  const reply = threadComment(parent, "A second thought", "c", at("14:00"));
  const draft = note("d", "Not ready", { work: true, draft: true, replyTo: "p" });
  const personal = note("other", "Personal", { replyTo: "p" });
  assert.equal(reply.meta.work, true);
  assert.deepEqual(threadIndex([parent, reply, draft, personal]).visible, [parent, draft, personal]);
  assert.deepEqual(threadIndex([reply]).visible, [reply]);
  assert.deepEqual(threadIndex([reply, parent]).visible, [parent]);
  assert.throws(() => threadComment(draft, "x", "1", at("11:00")));
  assert.throws(() => threadComment(parent, " ", "1", at("11:00")));
  const cycle = threadIndex([note("a", "A", { replyTo: "b" }), note("b", "B", { replyTo: "a" })]);
  assert.equal(cycle.visible.length, 1);
  assert.equal(cycle.comments.get(cycle.visible[0].id).length, 1);
});
test("IST date, greeting periods, deadlines, carryover and completed tasks", () => {
  assert.equal(dayOf(new Date("2026-12-21T18:29:59Z")), "2026-12-21");
  assert.equal(dayOf(new Date("2026-12-21T18:30:00Z")), date);
  for (let h = 0; h < 24; h++) {
    assert.ok(new Set(greetings(h)).size >= 2);
    assert.equal(
      greetings(h)[0],
      h < 5 || h >= 23
        ? "Ah, the night shift."
        : h < 12
          ? "Rise and design, Ajinkya."
          : h < 17
            ? "How’s it coming along, Ajinkya?"
            : "Still cooking something up?",
    );
  }
  for (const [task, want] of [
    [{}, false],
    [{ day: "2026-12-21" }, true],
    [{ day: "2026-12-23" }, false],
    [{ due: date + "T15:00" }, true],
    [{ completed: at("00:00") }, true],
    [{ day: date, completed: "2026-12-21T17:00Z" }, false],
  ])
    assert.equal(belongsToday(task, date), want);
  assert.equal(estimateNote({ minutes: 8, estimate: 10 }), "2 min less than planned");
  assert.equal(estimateNote({ minutes: 18, estimate: 10 }), "8 min longer than planned");
  assert.equal(estimateNote({ minutes: 10, estimate: 10 }), "Right on estimate");
  assert.equal(estimateNote({ minutes: 10 }), "");
});
test("Separate completing a step, answering a goal and dismissing a suggestion from editing the source", () => {
  const chore = note("a", "I need to review the sketch and get back to the team.");
  const goal = note("b", "Build one prototype a month.");
  const feedback = note("c", "I need to be able to resize the note");
  const tasks = [];
  for (const title of ["Review the sketch", "Get back to the team."]) {
    assert.equal(dailyPrompt([chore, goal], tasks).text, title);
    tasks.push(
      note("todo" + title, "To-do", { todo: { title, sourceId: chore.id, completed: at("09:00") } }),
    );
  }
  const prompt = dailyPrompt([chore, goal], tasks);
  assert.equal(prompt.action, "Answer");
  assert.equal(prompt.source, goal);
  const reply = note("answer", "It has to work", { replyTo: "b", question: prompt.text });
  assert.equal(dailyPrompt([reply, goal, feedback], tasks).action, "Save as feedback");
  assert.equal(dailyPrompt([reply, goal, { ...feedback, meta: { reviewed: true } }], tasks), undefined);
  assert.equal(chore.body, "I need to review the sketch and get back to the team.");
});
test("Routing an existing thought to feedback keeps its ID, text, sorting and sharing restrictions", () => {
  for (const work of [true, false]) {
    const source = note("source", "Workbench should resize", { work, collections: ["Product"] });
    const saved = asFeedback(source, true);
    assert.equal(saved.id, source.id);
    assert.equal(saved.updated, source.updated);
    assert.equal(saved.body, source.body);
    assert.equal(saved.revision, 2);
    assert.equal(personalText(saved), !work);
    assert.deepEqual(saved.meta.collections, ["Product", "Workbench feedback"]);
    assert.equal(dailyPrompt([saved], []), undefined);
    assert.deepEqual(asFeedback(saved, false).meta.collections, ["Product"]);
  }
});
test("To-do review separates real commitments from narrative and ignores finished items", () => {
  const source = note(
    "source",
    [
      "I spent the morning thinking about the launch. I need to review the draft and get back to the team. It felt great.",
      "1. Reserve a room",
      "2) Find a photographer",
      "• Invite guests",
      "* [ ] Confirm the booking",
      "- [X] Send the emails",
      "+  Invite  guests.",
      "Do we need chairs?",
      "I need to be able to change the layout.",
    ].join("\n"),
  );
  const before = structuredClone(source);
  const tasks = [
    note("prior", "To-do", {
      todo: {
        sourceId: "source",
        title: "Ask for a quote",
        suggestion: "Find a photographer",
        completed: at("12:00"),
      },
    }),
    note("other", "To-do", { todo: { sourceId: "other", title: "Invite guests" } }),
  ];
  assert.deepEqual(suggestTodos(source, tasks), [
    "Review the draft",
    "Get back to the team.",
    "Reserve a room",
    "Invite guests",
    "Confirm the booking",
  ]);
  assert.deepEqual(source, before);
  for (const body of [
    "",
    "A really long paragraph. ".repeat(100),
    "Send " + "a".repeat(500),
    "1. [x] Done",
  ]) {
    assert.deepEqual(suggestTodos(note("a", body), []), []);
  }
});
test("Home and review skip a completed selection without hiding other tasks from the same note", () => {
  const source = note("a", "I need to send a file.\nRemember to call the printer.");
  const tasks = [
    note("t", "To-do", {
      todo: {
        sourceId: "a",
        title: "Sent it",
        suggestion: "I need to send a file",
        completed: at("11:00"),
      },
    }),
  ];
  assert.deepEqual(suggestTodos(source, tasks), ["Call the printer."]);
  assert.equal(dailyPrompt([source], tasks).text, "Call the printer.");
});
test("To-do review follows formatted lists in reading order, ignoring headings, code and block quotes", () => {
  const text = (value) => ({ type: "text", text: value });
  const paragraph = (...parts) => ({ type: "paragraph", content: parts.map(text) });
  const item = (...content) => ({ type: "listItem", content });
  const doc = {
    type: "doc",
    content: [
      { type: "heading", content: [text("Write a plan")] },
      {
        type: "bulletList",
        content: [
          item(paragraph("Locate ", "the files"), {
            type: "orderedList",
            content: [item(paragraph("Back up the originals"))],
          }),
          item(paragraph("[x] Old version")),
          item(paragraph("Organize folders")),
        ],
      },
      { type: "codeBlock", content: [text("Send a message")] },
      { type: "blockquote", content: [paragraph("Call yesterday")] },
      paragraph("This was helpful. Remember to email the team."),
    ],
  };
  assert.deepEqual(suggestTodos(note("a", "Plain text without markers", { doc }), []), [
    "Locate the files",
    "Back up the originals",
    "Organize folders",
    "Email the team.",
  ]);
});
test("Taste ranks both image and video attachments, excluding pages, audio and text-only entries", () => {
  const image = note("a", "Memory", {
    memory: { title: "Design", observation: "dictation app" },
    files: [{ type: "image/png" }],
  });
  const other = note("b", "Memory", {
    memory: { title: "Song", observation: "music" },
    files: [{ type: "image/png" }],
  });
  const page = { ...image, meta: { ...image.meta, memory: { ...image.meta.memory, page: "Taste" } } };
  assert.equal(tasteFor([page, other, image], "dictation", date), image);
  const video = note("v", "Memory", { memory: { title: "Animation" }, files: [{ type: "video/mp4" }] });
  assert.equal(tasteFor([image, video], "animation", date), video);
  const audio = note("a", "Memory", { memory: { title: "Voice" }, files: [{ type: "audio/ogg" }] });
  assert.equal(
    tasteFor([page, audio, note("t", "Memory", { memory: { title: "Empty" } })], "", date),
    undefined,
  );
});
test("Project results include replies, matching text and semantic neighbours without changing the thoughts", () => {
  const app = note("a", "Build a dictation app");
  const reply = note("b", "Record one sentence", { replyTo: "a" });
  const work = note("c", "Client review", { work: true, replyTo: "a" });
  const similar = note("d", "Voice interface");
  const entries = [work, app, reply, similar];
  assert.deepEqual(automaticCollections(entries, []), ["Dictation app"]);
  assert.deepEqual(
    findThoughts(entries, "Show me everything about the dictation app", date, [], new Map([["d", 0.83]])),
    [app, similar, reply],
  );
  assert.deepEqual(findThoughts(entries, "work notes today", date, []), [work]);
  assert.deepEqual(findThoughts(entries, "yesterday", date, []), []);
  assert.deepEqual(findThoughts(entries, "no such project", date, []), []);
  for (const meta of [
    { work: true },
    { replyTo: "a" },
    { todo: {} },
    { memory: {} },
    { draft: true },
    { files: [{}] },
  ])
    assert.equal(personalText(note("k", "text", meta)), false);
});
test("Related passages can name a collection without a literal project name", async () => {
  const entries = [
    note("a", "Use dictation for quick notes"),
    note("b", "Check dictation under background noise"),
    note("c", "Record a dictation sample"),
  ];
  const links = await findRelated(entries, new AbortController().signal, async () => [1, 0]);
  assert.deepEqual(automaticCollections(entries, links), ["Dictation"]);
  assert.deepEqual(
    automaticCollections([...entries.slice(0, 2), { ...entries[2], revision: 2 }], links),
    [],
  );
  assert.deepEqual(automaticCollections(entries.slice(1), links), []);
});
test("One thought can yield several actions and a launch idea asks about scope", () => {
  const source = note("s", "I need to write an outline.\nFollow up with the team.");
  const first = dailyPrompt([source], []);
  const task = note("t", "To-do", { todo: { sourceId: "s", title: "Edited", suggestion: first.text } });
  assert.equal(dailyPrompt([source], [task]).text, "Follow up with the team.");
  const launch = dailyPrompt([note("p", "Launch a new instrument.")], []);
  assert.equal(launch.action, "Answer");
  assert.equal(launch.text, "What needs to work in the first version of a new instrument?");
});
test("All proposed slots fit working hours, time left, deadline and the union of busy intervals", () => {
  const busy = [
    { start: at("10:00"), end: at("10:30") },
    { start: at("10:20"), end: at("11:00") },
  ];
  for (const duration of [1, 15, 30, 45, 85, 90, 120, 240, 601]) {
    const slots = available(date, duration, busy, Date.parse(at("09:15")), date + "T12:00");
    const expected = [];
    for (let m = 9 * 60 + 15; m + duration <= 12 * 60; m += 15) {
      if (m + duration <= 600 || m >= 660) expected.push(m);
    }
    assert.deepEqual(
      slots.map((s) => (Date.parse(s.start) - Date.parse(at("00:00"))) / 60000),
      expected,
    );
    for (const s of slots) assert.equal(Date.parse(s.end) - Date.parse(s.start), duration * 60000);
  }
  const slot = available(date, 30, [], 0).at(-1);
  assert.equal(slot.end, at("19:00"));
  const link = new URL(calendarLink("R&D + notes", slot));
  assert.equal(link.searchParams.get("text"), "R&D + notes");
  assert.equal(link.searchParams.get("dates"), "20261222T130000Z/20261222T133000Z");
  assert.ok(!calendarFile("a", "a\r\nATTENDEE:someone", slot).includes("\r\nATTENDEE:"));
});
test("Recheck both calendars at booking time. Failure or conflict blocks the write", async (t) => {
  const accounts = ["a", "b"].map((email) => ({ email, token: email, expires: Date.now() + 60000 }));
  const slot = {
    start: new Date(Date.now() + 60000).toISOString(),
    end: new Date(Date.now() + 120000).toISOString(),
  };
  const writes = [];
  let mode = "busy";
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const data = JSON.parse(init.body);
    if (url.endsWith("freeBusy")) {
      assert.deepEqual(data.items, [{ id: "primary" }]);
      if (mode === "failed" && init.headers.Authorization === "Bearer a")
        return Response.json({ calendars: { primary: { errors: [{}] } } });
      return Response.json({
        calendars: {
          primary: { busy: mode === "busy" && init.headers.Authorization === "Bearer b" ? [slot] : [] },
        },
      });
    }
    writes.push([url, data, init.headers.Authorization]);
    return Response.json({ htmlLink: "https://calendar.google.com/calendar/event?eid=demo" });
  });
  const reserve = () => book(accounts, "a", "abc-def", "Record", slot);
  await assert.rejects(reserve, /taken/);
  mode = "failed";
  await assert.rejects(reserve, /availability/);
  await assert.rejects(conflicts([], slot));
  assert.equal(writes.length, 0);
  mode = "clear";
  await reserve();
  assert.equal(writes.length, 1);
  assert.equal(writes[0][2], "Bearer a");
  assert.equal(writes[0][1].id, "abcdef");
  assert.equal(writes[0][1].summary, "Record");
  assert.ok(!("attendees" in writes[0][1]));
});

test("Luna results respect source ordering, revisions, dismissal, answers and existing tasks", () => {
  const idea = note("a", "Build an instrument");
  const other = note("b", "I need to send a file");
  const reminder = note("c", "Workbench should allow changes");
  const text = "Which note should play first?";
  const batch = {
    selection: [other, idea],
    result: { suggestions: [{ number: 2, kind: "question", text }] },
  };
  const show = (entries, tasks = []) => {
    const base = dailyPrompts(entries, tasks);
    return withDailySuggestions(base, dailyCandidates(entries, tasks, base), batch);
  };
  const result = show([idea, other, reminder]);
  assert.equal(result.length, 3);
  assert.deepEqual(result[0], { source: idea, action: "Answer", luna: true, text });
  assert.equal(result[1].action, "Create to-do");
  assert.equal(result[2].action, "Save as feedback");
  for (const entries of [
    [],
    [{ ...idea, revision: 2 }],
    [{ ...idea, meta: { reviewed: true } }],
    [idea, note("r", "Here", { replyTo: "a", question: text })],
  ]) {
    assert.equal(
      show(entries).some((p) => p.luna),
      false,
    );
  }
  const done = note("t", "To-do", {
    todo: { sourceId: "a", title: "Choose a key", suggestion: "Pick a key", completed: at("12:00") },
  });
  assert.equal(
    show([idea], [done]).some((p) => p.luna),
    false,
  );
  assert.deepEqual(
    freshTitles(
      ["Pick a key.", "Choose a key", "Write music", "Play a note", "Play a note!"],
      idea,
      [done],
      ["Write music"],
    ),
    ["Play a note"],
  );
});
