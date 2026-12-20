import assert from "node:assert/strict";
import test from "node:test";
import {
  attachmentError,
  copyExample,
  emptyLibrary,
  entryFailure,
  noMatches,
} from "../src/lib/product-copy.ts";

test("only suggest changing the Files filter when there are entries to show", () => {
  assert.match(emptyLibrary("Files", true), /Choose Everything/);
  assert.equal(emptyLibrary("Files", false), emptyLibrary("All", false));
  assert.match(emptyLibrary("All", false), /Send a message or save a draft/);
  assert.match(emptyLibrary("Drafts", true), /save as a draft/);
});

test("attachment guidance identifies the problem and keeps the 20 MB boundary", () => {
  const max = 20 * 1024 * 1024;
  const valid = { name: "notes.txt", size: max };
  const big = { name: "video.mov", size: max + 1 };
  assert.equal(attachmentError([valid]), null);
  assert.match(attachmentError([big]), /too large.*20 MB/);
  assert.match(attachmentError([valid, big]), /"video.mov" is too large/);
  assert.match(attachmentError([{ ...valid, size: 0 }]), /This file is empty/);
});

test("reassure only about retained text and preserve specific conflict guidance", () => {
  const error = new Error("unknown");
  assert.match(entryFailure(error, "text"), /Your text is still here/);
  assert.doesNotMatch(entryFailure(error, "other"), /Your text/);
  assert.match(entryFailure(error, "delete"), /Couldn't delete this entry/);
  const conflict = new Error(
    "This entry changed elsewhere. Copy your changes before you reload",
  );
  assert.equal(entryFailure(conflict, "text"), conflict.message);
});

test("search suggests a supported action and avoids repeating long queries", () => {
  assert.equal(
    noMatches("  sketches  "),
    `Couldn't find "sketches". Try searching for a word you remember`,
  );
  assert.equal(
    noMatches("x".repeat(1000)),
    "Couldn't find a match. Try searching for a word you remember",
  );
});

const example = {
  context: "Search",
  before: "No matches.",
  after: "Try part of a file name.",
  reason: "Give the reader a next step.",
};

test("keep a rewrite in context with its rationale and no extra fields", () => {
  const input = { ...example, context: " Search ", extra: "unrelated" };
  assert.deepEqual(copyExample(input), example);
  assert.equal(
    copyExample({ ...example, after: "One\nTwo" }).after,
    "One\nTwo",
  );
});

test("reject malformed, incomplete and oversized examples", () => {
  for (const value of [undefined, null, true, [], "copy"]) {
    assert.equal(copyExample(value), null);
  }
  for (const field in example) {
    for (const value of [null, undefined, 3, "  ", "a".repeat(1001)]) {
      assert.equal(copyExample({ ...example, [field]: value }), null);
    }
  }
});

test("copy approvals are local, explicit and idempotent", async (t) => {
  const fs = await import("node:fs");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const ts = (await import("typescript")).default;
  const root = fs.mkdtempSync(join(tmpdir(), "workbench-copy-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(join(root, "docs"));
  const file = join(root, "docs/product-copy-examples.jsonl");
  const source = fs.readFileSync(
    new URL("../src/app/api/product-copy/route.ts", import.meta.url),
    "utf8",
  );
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const modules = {
    "node:fs": fs,
    "node:path": { join },
    "@/lib/icon-storage": await import("../src/lib/icon-storage.ts"),
    "@/lib/product-copy": { copyExample },
  };
  const api = {};
  const env = { NODE_ENV: "production" };
  new Function("exports", "require", "process", compiled.outputText)(
    api,
    (name) => modules[name],
    { env, cwd: () => root },
  );
  const send = (data, origin = "http://localhost:3000") => {
    const body = JSON.stringify(data);
    return api.POST(
      new Request("http://localhost:3000/api/product-copy", {
        method: "POST",
        headers: {
          host: "localhost:3000",
          origin,
          "sec-fetch-site": "same-origin",
          "content-type": "application/json",
          "content-length": String(Buffer.byteLength(body)),
        },
        body,
      }),
    );
  };
  const approve = (item) => send({ action: "approve", example: item });
  const list = () => send({ action: "list" });
  assert.equal((await approve(example)).status, 404);
  assert.equal((await list()).status, 404);
  env.NODE_ENV = "development";
  for (const action of ["list", "approve"]) {
    const response = await send({ action, example }, "https://example.org");
    assert.equal(response.status, 404);
  }
  assert.equal((await send(example)).status, 400);
  assert.equal((await approve({ ...example, reason: "" })).status, 400);
  assert.equal(
    (await approve({ ...example, after: example.before })).status,
    400,
  );
  assert.deepEqual(await (await list()).json(), { approved: [] });
  assert.equal(fs.existsSync(file), false);
  // A chat approval may have different JSON spacing or key order.
  fs.writeFileSync(
    file,
    JSON.stringify({ after: example.after, ...example }).replace("{", "{ "),
  );
  for (const item of [
    example,
    { ...example, after: "A\nB" },
    { ...example, after: "A\nB" },
  ]) {
    assert.deepEqual(await (await approve(item)).json(), { approved: true });
  }
  const rows = fs
    .readFileSync(file, "utf8")
    .trim()
    .split("\n")
    .map((row) => JSON.parse(row));
  assert.deepEqual(rows, [example, { ...example, after: "A\nB" }]);
  assert.deepEqual(await (await list()).json(), { approved: rows });
  fs.writeFileSync(file, "incomplete");
  assert.equal((await approve(example)).status, 500);
  assert.equal(fs.readFileSync(file, "utf8"), "incomplete");
});
