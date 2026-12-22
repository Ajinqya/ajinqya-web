import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { buildChrome } from "../chrome/build.mjs";
import { browserReference, referenceLink, socialPost } from "../src/lib/social-post.ts";
import { loginDestination, sharedLink } from "../src/app/workbench/thoughts.ts";
import { collectionList, sharedEntry } from "../src/app/workbench/taste-model.ts";
import {
  suggestions,
  hasTasteTag,
  hasObservation,
  toggleTasteTag,
  reviewObservation,
} from "../src/app/workbench/memory.ts";
import { matches, streamDays, urlOf } from "../src/app/workbench/entry-views.ts";

const video = "https://www.youtube.com/watch?v=a_B-cde1234";
const pin = "https://www.pinterest.com/pin/1234567/";
const post = "https://x.com/example/status/123";
const board = "https://www.pinterest.com/example/lettering/";
const windowPath = "?via=chrome";

test("Capture keeps the chosen reference and removes sharing, invite and playlist parameters", () => {
  for (const [input, expected] of [
    ["https://mobile.twitter.com/example/status/123?s=20", post],
    [post + "/photo/2?ref=person", post + "/photo/2"],
    [post + "/video/1", post + "/video/1"],
    ["https://in.pinterest.com/pin/été--1234567/sent/?invite_code=private", pin],
    ["https://pinterest.co.uk/example/lettering/?invite_code=private", board],
    ["https://pin.it/Abc12?sender=abc", "https://pin.it/Abc12"],
    [video + "&list=abc&index=14&si=secret", video],
    ["https://youtu.be/a_B-cde1234?t=1h2m3s", video + "&t=3723s"],
    ["https://youtube.com/shorts/a_B-cde1234#t=3m", video + "&t=180s"],
    ["https://m.youtube.com/live/a_B-cde1234", video],
    ["https://youtube.com/embed/a_B-cde1234?start=31", video + "&t=31s"],
  ]) {
    assert.equal(referenceLink(browserReference(input)), expected);
    assert.equal(referenceLink(browserReference(expected)), expected);
    const hash = "#capture=" + encodeURIComponent(expected);
    assert.equal(sharedLink(hash), expected);
    assert.equal(loginDestination(windowPath + hash), windowPath + hash);
    assert.equal(loginDestination(hash), hash);
  }
  assert.ok(browserReference(board).board);
  assert.equal(socialPost(board), undefined);
  assert.equal(socialPost(video + "&t=54s").url, video);
  for (const value of [
    "0",
    "-1",
    "Infinity",
    "2.5",
    "2ms",
    "9999999999999999999999",
    "3s&list=x",
  ]) {
    assert.equal(referenceLink(browserReference(video + "&t=" + encodeURIComponent(value))), video);
  }
});

test("Feeds, unsupported websites and ambiguous links never become browser references", () => {
  for (const input of [
    "",
    "chrome://extensions",
    "file:///private/url",
    "javascript:alert(1)",
    "https://x.com/home",
    "https://x.com/example",
    "https://www.youtube.com/playlist?list=abc",
    "https://www.instagram.com/p/abc",
    "https://www.pinterest.com/pin/abc/",
    "https://www.pinterest.com/search/pins/?q=test",
    "https://www.pinterest.com/ideas/fonts/",
    "https://www.pinterest.com/profile/_saved/",
    "https://www.pinterest.com/a/%ZZ/",
    "https://x.com.evil.test/u/status/123",
    "https://x.com:8080/u/status/123",
    "https://x.com@evil.test/u/status/123",
    "https://u:p@pinterest.com/sample/board",
    "https://youtu.be/tooShort",
    "https://youtube.com.evil.test/watch?v=a_B-cde1234",
    post + " " + pin,
  ])
    assert.equal(browserReference(input), undefined, input);
  for (const value of ["#taste", "#profile", "#graph", windowPath])
    assert.equal(loginDestination(value), value);
  for (const value of [
    "//evil.example",
    "#capture=invalid",
    "?via=chrome-evil#capture=" + post,
    "https://other.com/#capture=" + video,
  ])
    assert.equal(loginDestination(value), undefined);
});

test("Chrome always creates a Personal Stream entry. Only intentional signals suggest a Taste review", () => {
  for (const url of [video, post, pin, board]) {
    for (const [note, review, reason] of [
      ["", false, ""],
      ["Read later", false, "Read later"],
      ["#taste", true, ""],
      ["#tasteful", false, "#tasteful"],
      ["I like the timing", true, "I like the timing"],
      ["How the title settles\n#Taste", true, "How the title settles"],
    ]) {
      const item = sharedEntry({
        id: "sample",
        destination: "Stream",
        source: "Chrome",
        note,
        url,
      });
      assert.equal(item.body, [url, note].filter(Boolean).join("\n"));
      assert.equal(item.meta.work, false);
      assert.equal(item.meta.memory, undefined);
      assert.equal(item.meta.collections, undefined);
      assert.equal(urlOf(item), url);
      assert.ok(matches(item, "Links"));
      assert.equal(streamDays([item]).length, 1);
      assert.equal(suggestions([item], []).length, review ? 1 : 0);
      assert.equal(reviewObservation(item), reason);
      assert.equal(suggestions([item], [{ meta: { memory: { sourceId: item.id } } }]).length, 0);
    }
  }
  for (const note of ["", "#taste", pin, pin + "\n#taste", "#UI #motion"])
    assert.equal(hasObservation(note), false);
  assert.equal(hasObservation("The title settles slowly. #motion"), true);
  for (const note of ["", "Look at the type", "Two lines\nof text"]) {
    assert.ok(hasTasteTag(toggleTasteTag(note)));
    assert.equal(toggleTasteTag(toggleTasteTag(note)), note);
  }
  const item = sharedEntry({
    id: "example",
    destination: "Stream",
    source: "Chrome",
    url: pin,
    note: "",
    collections: collectionList("A, B, A, , "),
  });
  assert.deepEqual(item.meta.collections, ["A", "B"]);
  assert.equal(suggestions([item], []).length, 0);
});

test("Chrome toggles each supported site independently and limits saves to enabled sites", async (t) => {
  const path = await mkdtemp(join(tmpdir(), "workbench-extension-"));
  const folder = pathToFileURL(path + "/");
  t.after(async () => {
    delete globalThis.chrome;
    await rm(path, { recursive: true, force: true });
  });
  await buildChrome(folder);
  const manifest = JSON.parse(await readFile(new URL("manifest.json", folder), "utf8"));
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.host_permissions, ["https://ajinqya.com/*"]);
  assert.ok(manifest.commands._execute_action);
  assert.equal(manifest.content_scripts[0].matches.includes("<all_urls>"), false);
  const settings = {};
  const event = () => ({
    addListener(fn) {
      this.invoke = fn;
    },
  });
  let menu,
    last,
    injections = 0;
  globalThis.chrome = {
    runtime: { getManifest: () => manifest, onInstalled: event(), onMessage: event() },
    contextMenus: {
      onClicked: event(),
      create: (config) => {
        menu = config;
      },
    },
    action: { onClicked: event(), setBadgeText() {} },
    storage: {
      local: {
        get: async () => settings,
        set: async (update) => Object.assign(settings, update),
      },
    },
    scripting: {
      async executeScript({ files }) {
        assert.deepEqual(files, ["content.js"]);
        injections++;
      },
    },
    tabs: { sendMessage() {} },
    windows: {
      create: ({ url }) => {
        assert.equal(url.split("#")[0], "https://ajinqya.com/workbench" + windowPath);
        last = sharedLink(new URL(url).hash);
      },
    },
  };
  await import(new URL(manifest.background.service_worker, folder));
  const { runtime, action, contextMenus } = chrome;
  runtime.onInstalled.invoke();
  const toggle = (url) => action.onClicked.invoke({ url, id: 11 });
  const request = (url, message) =>
    new Promise((resolve) => {
      const sender = { url, frameId: 0, tab: { id: 11 } };
      if (!runtime.onMessage.invoke(message, sender, resolve)) resolve(false);
    });
  assert.equal(await request(post, "state"), false);
  await toggle("https://x.com/home");
  assert.equal(await request(post, "state"), "X");
  assert.equal(await request(post, { url: pin, action: "save" }), false);
  assert.equal(await request(video, { url: video, action: "save" }), false);
  await toggle(video);
  await toggle("https://in.pinterest.com/");
  await toggle(post);
  assert.deepEqual(settings, { X: false, YouTube: true, Pinterest: true });
  assert.equal(injections, 4);
  assert.equal(await request("https://evilx.com/", "state"), false);
  assert.equal(last, undefined);
  assert.ok(manifest.permissions.includes("offscreen"));
  const frames = [];
  chrome.offscreen = {
    hasDocument: async () => frames.length > 0,
    createDocument: async ({ url }) => {
      frames.push(url);
    },
  };
  runtime.sendMessage = async ({ target, workbench, message }) => {
    assert.equal(target, "receiver");
    assert.equal(workbench, "https://ajinqya.com/workbench?via=chrome");
    return message.url;
  };
  assert.deepEqual(
    await Promise.all([pin, video].map((url) => request(url, { action: "save", url }))),
    [pin, video],
  );
  assert.deepEqual(frames, ["receiver.html"]);
  assert.equal(last, undefined);
  const script = await readFile(new URL("content.js", folder), "utf8");
  assert.ok(script.includes("showPopover()"));
  assert.ok(!script.includes("__WORKBENCH_"));
  await readFile(new URL("receiver.js", folder));
  await contextMenus.onClicked.invoke({ menuItemId: menu.id, linkUrl: pin });
  assert.equal(last, pin);
  await contextMenus.onClicked.invoke({ menuItemId: menu.id, linkUrl: video + "&t=12" });
  assert.equal(last, video + "&t=12s");
  await buildChrome(folder, true);
  const local = JSON.parse(await readFile(new URL("manifest.json", folder)));
  assert.deepEqual(local.host_permissions, ["http://127.0.0.1/*"]);
  assert.match(await readFile(new URL("worker.js", folder), "utf8"), /127\.0\.0\.1:3187/);
});
