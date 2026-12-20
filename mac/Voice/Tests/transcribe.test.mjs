import { test } from "node:test";
import assert from "node:assert/strict";
import { transcribe } from "../transcribe.mjs";

const audio = Buffer.from("synthetic");
const options = { model: "turbo", language: "en", words: "Clueso" };

function dictate(text, cleanup = "smart", edit) {
  return transcribe(audio, { ...options, cleanup }, "example", async (url, request) => {
    if (url.endsWith("/audio/transcriptions")) return Response.json({ text });
    if (!edit) return Response.json({ error: "unexpected" }, { status: 400 });
    return edit(url, request);
  });
}

function edited(text, finish_reason = "stop") {
  return Response.json({ choices: [{ finish_reason, message: { content: JSON.stringify({ text }) } }] });
}

test("Fast path removes only standalone fillers without another request", async () => {
  const examples = [
    ["Um, uh, can we, um, move it to 5?", "Can we move it to 5?"],
    ["I like the umbrella, uh.", "I like the umbrella."],
    ["Send it to UM and say “um”.", "Send it to UM and say “um”."],
    ["अरे, um, उद्या भेटू.", "अरे, उद्या भेटू."],
    ["https://example.com/um", "https://example.com/um"],
  ];
  let calls = 0;
  for (const [input, output] of examples) {
    assert.deepEqual(await dictate(input, "smart", () => { calls++; }), { text: output });
  }
  assert.equal(calls, 0);
  assert.deepEqual(await dictate("Um, test.", "off"), { text: "Um, test." });
  assert.ok((await dictate("Um, uh.")).error);
});

test("Smart removes repeated starts locally and leaves emphasis and literals alone", async () => {
  let calls = 0;
  for (const [input, output] of [
    ["I have I have an idea.", "I have an idea."],
    ["I have I have I have I have an idea.", "I have an idea."],
    ["Is it also possible to, is it also possible to add a timer?", "Is it also possible to add a timer?"],
    ["Whenever the whenever the user starts.", "Whenever the user starts."],
    ["I just realised I just realised the limit.", "I just realised the limit."],
    ["The the the app is very very fast.", "The app is very very fast."],
    ["I had had enough.", "I had had enough."],
    ["Type “I have I have”.", "Type “I have I have”."],
    ["No, no, keep both.", "No, no, keep both."],
  ]) {
    assert.deepEqual(await dictate(input, "smart", () => { calls++; }), { text: output });
    assert.deepEqual(await dictate(input, "fillers"), { text: input });
  }
  assert.equal(calls, 0);
});

test("Smart edits only the transcript and fails back to the local result", async () => {
  const raw = "Um, can we, I mean, not meet at 4 on Friday?";
  const local = "Can we, I mean, not meet at 4 on Friday?";
  const final = "Can we not meet at 4 on Friday?";
  let sent;
  const result = await dictate(raw, "smart", (url, req) => {
    sent = { url, body: JSON.parse(req.body) };
    return edited(final);
  });
  assert.deepEqual(result, { text: final });
  assert.equal(sent.url, "https://api.groq.com/openai/v1/chat/completions");
  assert.deepEqual(JSON.parse(sent.body.messages[1].content), { text: local });
  assert.ok(!JSON.stringify(sent.body).includes("Clueso"));
  let calls = 0;
  assert.deepEqual(await dictate(raw, "fillers", () => { calls++; }), { text: local });
  assert.equal(calls, 0);
  for (const fallback of [
    () => edited("Can we meet at 4 on Friday?"),
    () => edited("Can we not meet at 5 on Friday?"),
    () => edited("Can we not meet at 4 on Monday?"),
    () => edited(final, "length"),
    () => new Response("limit", { status: 429 }),
    () => Response.json({ choices: [] }),
    () => { throw new Error("Timed out"); },
  ]) assert.deepEqual(await dictate(raw, "smart", fallback), { text: local });
});

test("Smart can repair an unclear phrase without rewriting a clear one", async () => {
  const retake = "Can we move this to the next meeting?";
  assert.deepEqual(await dictate("Can we move this, scratch that, can we move this to the next meeting?",
    "smart", () => edited(retake)), { text: retake });
  const text = "We are meeting at 4 on Friday.";
  const fixed = await dictate("We is meeting at 4 on Friday.", "smart", () => edited(text));
  assert.deepEqual(fixed, { text });
  assert.deepEqual(await dictate("I, I need help.", "smart", () => edited("I need help.")),
    { text: "I need help." });
  let calls = 0;
  assert.deepEqual(await dictate(text, "smart", () => { calls++; }), { text });
  assert.equal(calls, 0);
});

test("Voice sends only approved audio and hints to Groq", async () => {
  let received;
  const result = await transcribe(audio, options, "example", async (url, request) => {
    received = request;
    assert.equal(url, "https://api.groq.com/openai/v1/audio/transcriptions");
    return Response.json({ text: " Test ", metadata: "hidden" });
  });
  assert.equal(received.headers.Authorization, "Bearer example");
  assert.equal(received.body.get("model"), "whisper-large-v3-turbo");
  assert.equal(received.body.get("language"), "en");
  assert.equal(received.body.get("prompt"), "Clueso");
  assert.equal(await received.body.get("file").text(), "synthetic");
  assert.deepEqual(result, { text: "Test" });
});

test("Invalid clips and missing keys never leave the Mac", async () => {
  assert.ok((await transcribe(Buffer.alloc(0), options, "example", assert.fail)).error);
  assert.ok((await transcribe(audio, options, "", assert.fail)).error);
});

test("Voice keeps provider details private and defaults to Large V3", async () => {
  for (const status of [401, 429, 500]) {
    const result = await transcribe(audio, { words: "" }, "example", async (_, { body }) => {
      assert.equal(body.get("model"), "whisper-large-v3");
      assert.equal(body.has("language"), false);
      assert.equal(body.has("prompt"), false);
      return new Response("private", { status });
    });
    assert.ok(result.error);
    assert.doesNotMatch(result.error, /private/);
  }
});

test("Smart declines edits that lose a sign, currency, percentage or non-Latin digits", async () => {
  for (const [before, after] of [["-5", "5"], ["₹50", "$50"], ["10%", "10"], ["१२", "१३"]]) {
    const raw = "We is looking at " + before + " for this month's change.";
    let attempts = 0;
    const result = await dictate(raw, "smart", () => {
      attempts++;
      return edited("We are looking at " + after + " for this month's change.");
    });
    assert.equal(attempts, 1);
    assert.deepEqual(result, { text: raw });
  }
});
