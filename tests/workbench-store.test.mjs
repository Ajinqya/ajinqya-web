import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("../src/app/workbench/store.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});

function store(client, storage, locks, idb = {}) {
  const modules = { "@supabase/supabase-js": { createClient: () => client }, "idb-keyval": idb };
  const env = client
    ? { NEXT_PUBLIC_SUPABASE_URL: "fixture", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture" }
    : { NODE_ENV: "development" };
  const api = {};
  new Function("exports", "require", "process", "localStorage", "navigator", outputText)(
    api, name => modules[name], { env }, storage, { locks });
  return api;
}

test("reviewed to-dos save in one insert, preserving order, source and privacy", async () => {
  const batches = [];
  const api = store({
    storage: { from() {} },
    from(table) {
      assert.equal(table, "entries");
      return { insert(rows) {
        batches.push(rows);
        return { select: async () => ({ data: rows.map(({ id }) => ({ id })) }) };
      } };
    },
  });
  const drafts = ["a", "b"].map(id => ({
    id, body: "To-do", kind: "note", revision: 0, meta: { work: true, todo: { title: "  " + id, sourceId: "note" } },
  }));
  await api.insertTasks(drafts, true);
  assert.equal(batches.length, 0);
  const saved = await api.insertTasks(drafts, false);
  assert.deepEqual(batches, [saved]);
  assert.deepEqual(saved.map(row => row.id), ["a", "b"]);
  for (const row of saved) {
    assert.equal(row.revision, 1);
    assert.deepEqual(row.meta, { work: true, todo: { title: row.id, sourceId: "note" } });
  }
  assert.equal(drafts[0].revision, 0);
});

test("local to-do creation rolls back the batch on failure and preserves existing entries", async () => {
  const values = new Map([["workbench:entry:b", "existing"]]);
  const api = store(null, {
    getItem: key => values.get(key) ?? null, setItem: (key, data) => values.set(key, data),
    removeItem: key => values.delete(key),
  });
  const drafts = ["a", "b"].map(id => ({ id, meta: { todo: { title: id } } }));
  await assert.rejects(api.insertTasks(drafts, false), /changed elsewhere/);
  assert.deepEqual([...values], [["workbench:entry:b", "existing"]]);
});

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
  await assert.rejects(b.archiveEntries([original], false), /changed elsewhere/);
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

test("Chrome suggests only Personal collections and excludes work, Taste, Profile and Archive", async () => {
  const storage = { getItem: key => storage[key] };
  const items = [
    { meta: { collections: ["Reading", "Later"] } },
    { meta: { collections: ["Reading", "Inbox"], work: false, draft: true } },
    { meta: { collections: ["Team"], work: true } },
    { meta: { collections: ["Design", "Type"], memory: {} } },
    { meta: { collections: ["Type", "", null], memory: {} } },
    { meta: { collections: ["Profile"], memory: { page: "Taste" } } },
    { deleted_at: "2026-12-21", meta: { collections: ["Archived"] } },
  ];
  items.forEach((item, i) => { storage["workbench:entry:" + i] = JSON.stringify(item); });
  const api = store(null, storage);
  assert.deepEqual(await api.captureCollections(), ["Inbox", "Later", "Reading"]);
});

test("Cloud collection picker requests only names and IDs, including pages after the first", async () => {
  const { createClient } = await import("@supabase/supabase-js");
  const requests = [];
  const client = createClient("https://example.test", "fixture", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input) => {
      const params = new URL(input).searchParams;
      requests.push(params);
      const cursor = params.get("id");
      return Response.json(!cursor ? [{id:"a", collections:["Type"]}] :
        cursor === "gt.a" ? [{id:"b", collections:["Motion", "Type"]}] : []);
    }},
  });
  assert.deepEqual(await store(client).captureCollections(), ["Motion", "Type"]);
  assert.equal(requests.length, 3);
  for (const params of requests) {
    assert.equal(params.get("select"), "id,collections:meta->collections");
    assert.equal(params.get("meta->memory"), "is.null");
    assert.equal(params.get("or"), "(meta->>work.is.null,meta->>work.eq.false)");
  }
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

function archiveFixture() {
  const storage = Object.create({
    getItem(key) { return this[key] ?? null; },
    setItem(key, value) { this[key] = value; },
    removeItem(key) { delete this[key]; },
  });
  const removed = [];
  const api = store(null, storage, null, { del: async key => removed.push(key) });
  const file = {path:"11111111-1111-4111-8111-111111111111", name:"photo.jpg"};
  const entry = { id:"a", revision:1, body:"Hello", kind:"note", updated:"2026-01-01",
    meta:{draft:true, files:[file], doc:{type:"doc"}, collections:["Print"]} };
  return {api, storage, removed, entry, file};
}

test("archive hides the whole entry and restores the draft and its attachments with a fresh revision", async () => {
  const {api, entry, removed} = archiveFixture();
  await api.changeEntry(entry);
  await api.archiveEntries([entry], false);
  assert.deepEqual(await api.listEntries(), []);
  const [row] = await api.listArchive();
  assert.equal(api.expiresAt(row) - Date.parse(row.deleted_at), 30 * 86400000);
  await api.purgeArchive();
  assert.deepEqual(removed, []);
  await assert.rejects(api.changeEntry({...entry, revision:2}), /changed/);
  await api.restoreEntry(row, false);
  assert.deepEqual(await api.listEntries(), [{...entry, revision:3}]);
  assert.deepEqual(await api.listArchive(), []);
  await assert.rejects(api.restoreEntry(row, false), /changed/);
});

test("expired entries cannot be restored and only their unshared attachments are removed", async () => {
  const {api, storage, entry, file, removed} = archiveFixture();
  const other = {...file, path:"22222222-2222-4222-8222-222222222222"};
  await api.changeEntry(entry);
  const stale = {...entry, id:"b", meta:{files:[file,other,{path:"workbench:profile-photo"}]}};
  await api.changeEntry(stale);
  const [row] = await api.archiveEntries([stale], false);
  row.deleted_at = new Date(Date.now() - 30 * 86400000).toISOString();
  storage.setItem("workbench:entry:b", JSON.stringify(row));
  await assert.rejects(api.restoreEntry(row, false), /changed/);
  await api.purgeArchive();
  assert.deepEqual(removed,[other.path]);
  assert.deepEqual(await api.listEntries(), [entry]);
  assert.deepEqual(await api.listArchive(), []);
});

test("a stale selection cannot archive the other rows or overwrite newer revisions", async () => {
  const {api, entry} = archiveFixture();
  const other = {...entry,id:"b"};
  await api.changeEntry(entry);
  await api.changeEntry(other);
  await api.changeEntry({...other, revision:2});
  await assert.rejects(api.archiveEntries([entry,other], false), /changed/);
  assert.equal((await api.listEntries()).length,2);
  assert.deepEqual(await api.listArchive(),[]);
});

test("cloud archive sends IDs and revisions only and fails closed on a partial result", async () => {
  const {entry} = archiveFixture();
  const api = store({storage:{from(){}}, rpc(name, args) {
    assert.equal(name,"archive_workbench_entries");
    assert.deepEqual(args.targets,[{id:"a",revision:1}]);
    return {data:0};
  }});
  await assert.rejects(api.archiveEntries([entry],false), /changed/);
});

test("cloud cleanup retries failed storage calls and never touches profile files", async () => {
  const path = "11111111-1111-4111-8111-111111111111";
  let fail = true;
  const cleared = [];
  const api = store({
    from(table) {
      assert.equal(table, "workbench_expired_files");
      return {
        select: () => ({limit: () => ({data:[{path},{path:"avatars/a/b"}]})}),
        delete: () => ({in: (_, paths) => {cleared.push(...paths); return {};}}),
      };
    },
    storage:{from: () => ({remove(paths) {
      assert.deepEqual(paths,[path]);
      return fail ? {error:Error("Offline")} : {};
    }})},
  });
  await assert.rejects(api.purgeArchive(), /Offline/);
  assert.deepEqual(cleared,[]);
  fail = false;
  await api.purgeArchive();
  assert.deepEqual(cleared,[path]);
});

test("an older database never falls back to a hard delete", async () => {
  const {entry} = archiveFixture();
  const api = store({storage:{from(){}}, rpc: () => ({error:{code:"PGRST202"}})});
  await assert.rejects(api.archiveEntries([entry],false),api.ArchiveUnavailable);
});
