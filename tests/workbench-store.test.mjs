import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("../src/app/workbench/store.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});

function store(client, storage, locks) {
  const modules = { "@supabase/supabase-js": { createClient: () => client }, "idb-keyval": {} };
  const env = client
    ? { NEXT_PUBLIC_SUPABASE_URL: "fixture", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture" }
    : { NODE_ENV: "development" };
  const api = {};
  new Function("exports", "require", "process", "localStorage", "navigator", outputText)(
    api, name => modules[name], { env }, storage, { locks });
  return api;
}

function photoFixture() {
  const files = new Map();
  const user = { id: "owner", user_metadata: { other: "keep" } };
  const bucket = {
    async upload(key, value) { files.set(key, value); return {}; },
    async download(key) { return { data: files.get(key) }; },
    async remove(keys) { keys.forEach(key => files.delete(key)); return {}; },
  };
  const auth = {
    async getSession() { return { data: { session: { user } } }; },
    async getUser() { return { data: { user } }; },
    async updateUser({ data }) { Object.assign(user.user_metadata, data); return {}; },
  };
  return { files, user, auth, bucket, api: store({ storage: { from: () => bucket }, auth }) };
}

test("a private photo survives reload and is replaced and removed without touching entries", async () => {
  const { files, user, api } = photoFixture();
  files.set("attachment", "unrelated");
  const empty = await api.profilePhoto();
  assert.equal(await api.readPhoto(empty), null);
  const first = await api.savePhoto(empty, new Blob(["first"]));
  assert.ok(files.has("avatars/owner/" + first.key));
  assert.equal(await (await api.readPhoto(await api.profilePhoto())).text(), "first");
  const second = await api.savePhoto(first, new Blob(["second"]));
  assert.equal(files.size, 2);
  assert.equal(await (await api.readPhoto(second)).text(), "second");
  await assert.rejects(api.savePhoto(first, null), /changed/);
  await api.savePhoto(second, null);
  assert.equal((await api.profilePhoto()).key, null);
  assert.deepEqual([...files.keys()], ["attachment"]);
  assert.equal(user.user_metadata.other, "keep");
});

test("account switches and malformed metadata cannot target a different photo", async () => {
  const { files, user, api } = photoFixture();
  for (const key of ["../attachment", "https://example.org", 123, [], null]) {
    user.user_metadata.workbench_photo = key;
    assert.equal((await api.profilePhoto()).key, null);
  }
  const original = await api.profilePhoto();
  user.id = "other";
  await assert.rejects(api.savePhoto(original, new Blob()), /changed/);
  assert.equal(files.size, 0);
});

test("a rejected update preserves the last photo and a lost response never deletes a live file", async () => {
  const { files, api, auth, user } = photoFixture();
  const first = await api.savePhoto(await api.profilePhoto(), new Blob(["first"]));
  auth.updateUser = async () => ({ error: { status: 403 } });
  await assert.rejects(api.savePhoto(first, new Blob(["rejected"])));
  assert.equal(files.size, 1);
  assert.equal((await api.profilePhoto()).key, first.key);
  auth.updateUser = async ({ data }) => {
    Object.assign(user.user_metadata, data);
    throw Error("Offline");
  };
  await assert.rejects(api.savePhoto(first, new Blob(["new"])), /Offline/);
  assert.equal(await (await api.readPhoto(await api.profilePhoto())).text(), "new");
  assert.equal(files.size, 2);
});

test("a cleanup failure is reported separately from the successful profile change", async () => {
  const { api, bucket } = photoFixture();
  const first = await api.savePhoto(await api.profilePhoto(), new Blob());
  bucket.remove = async () => ({ error: new Error("Offline") });
  const removed = await api.savePhoto(first, null);
  assert.equal(removed.cleanupFailed, true);
  assert.equal((await api.profilePhoto()).key, null);
});

test("competing tabs cannot overwrite or delete the winner with a stale revision", async () => {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key), setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
  const keys = [];
  const locks = { request(name, write) { keys.push(name); return write(); } };
  const a = store(null, storage, locks), b = store(null, storage, locks);
  const original = { id: "sample", revision: 1, body: "start" };
  await a.changeEntry(original);
  const winner = { ...original, revision: 2, body: "saved" };
  await a.changeEntry(winner);
  await assert.rejects(b.changeEntry({ ...winner, body: "stale" }), /changed elsewhere/);
  await assert.rejects(b.changeEntry(winner, true), /changed elsewhere/);
  assert.deepEqual([...values.values()].map(s => JSON.parse(s)), [winner]);
  assert.deepEqual(keys, Array(4).fill("workbench:entry:sample"));
});

test("a short page and deletion before the cursor do not skip an entry", async () => {
  let ids = ["a", "b", "c", "d"];
  let pages = 0;
  const client = {
    storage: { from() {} },
    from() {
      let after = "";
      return {
        select() { return this; }, order() { return this; }, limit() { return this; },
        gt(key, value) { assert.equal(key, "id"); after = value; return this; },
        then(resolve) {
          if (++pages === 2) ids = ["b", "c", "d", "e"];
          resolve({ data: ids.filter(id => id > after).slice(0, 2).map(id => ({ id })) });
        },
      };
    },
  };
  assert.deepEqual((await store(client).listEntries()).map(item => item.id), ["a", "b", "c", "d", "e"]);
});

test("partial uploads, rejected writes and lost responses have different cleanup rules", async () => {
  for (const outcome of ["partial", "stale", "lost", "offline", "success"]) {
    const paths = new Set(["existing"]);
    const bucket = {
      upload(path, file) {
        if (outcome === "partial" && file.name === "second") return { error: Error("upload") };
        paths.add(path);
        return {};
      },
      remove(list) { for (const path of list) paths.delete(path); return {}; },
    };
    let writes = 0;
    const api = store({
      storage: { from: () => bucket },
      from() {
        const filters = {};
        return {
          update() { return this; },
          eq(key, value) { filters[key] = value; return this; },
          async select() {
            writes++;
            assert.deepEqual(filters, { id: "entry", revision: 2 });
            if (outcome === "lost") throw Error("network");
            if (outcome === "offline") return { error: { code: "" }, data: null };
            return { data: outcome === "stale" ? [] : [{ id: "entry" }] };
          },
        };
      },
    });
    const save = api.withUploads([{ name: "first" }, { name: "second" }], false, async files => {
      const entry = { id: "entry", revision: 3, meta: { files } };
      await api.changeEntry(entry);
      return entry;
    });
    if (outcome === "success") await save;
    else if (["lost", "offline"].includes(outcome)) await assert.rejects(save, api.UnconfirmedWrite);
    else await assert.rejects(save, outcome === "partial" ? /upload/ : /changed elsewhere/);
    assert.equal(writes, outcome === "partial" ? 0 : 1);
    assert.ok(paths.has("existing"));
    assert.equal(paths.size, ["partial", "stale"].includes(outcome) ? 1 : 3);
  }
});
