import assert from "node:assert/strict";
import test from "node:test";
import { ps5Game } from "../scripts/ps5.mjs";

const user = { id: "owner" };
const game = { type: 0, platform: "ps5", name: "Example", details: "private", application_id: "123", assets: { large_image: "456" } };

test("only the configured account's PS5 game is published", () => {
  const presence = { user, activities: [game] };
  assert.equal(ps5Game(presence, "other"), null);
  assert.deepEqual(ps5Game(presence, user.id), {
    title: "Example", artwork: "https://cdn.discordapp.com/app-assets/123/456.png?size=128",
  });
});

test("ignore offline, desktop, PS4, and non-game activity", () => {
  for (const activities of [[], [{ ...game, platform: "desktop" }], [{ ...game, platform: "ps4" }], [{ ...game, type: 2 }]]) {
    assert.equal(ps5Game({ user, activities }, user.id), null);
  }
});
