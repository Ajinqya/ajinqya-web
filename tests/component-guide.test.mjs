import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Kbd } from "../packages/design/kbd.js";
import guides from "../packages/design/usage.json" with { type: "json" };

function query(...terms) {
  return spawnSync(process.execPath, [fileURLToPath(new URL("../packages/design/guide.js", import.meta.url)), ...terms],
    { encoding: "utf8" });
}

test("Exact lookups return the Studio guide and its alternative, including review status", () => {
  for (const [name, entry] of Object.entries(guides)) {
    const result = query(...name.toLowerCase().split(" "));
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { [name]: entry, [entry.instead]: guides[entry.instead] });
  }
});

test("Agents can search by example or variant and detect missing guidance", () => {
  assert.ok(JSON.parse(query("discord").stdout).Select);
  assert.ok(JSON.parse(query("ghost").stdout).Button);
  assert.equal(query("missingcomponent").status, 1);
});

test("Kbd retains local styling and renders user text as text", () => {
  assert.equal(renderToStaticMarkup(createElement(Kbd, { className: "menu" }, "<")),
    '<kbd class="aj-kbd menu">&lt;</kbd>');
});
