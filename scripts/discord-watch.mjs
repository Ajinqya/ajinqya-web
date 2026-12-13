import { Client, Events, GatewayIntentBits } from "discord.js";
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { ps5Game } from "./ps5.mjs";

const { DISCORD_BOT_TOKEN: token, DISCORD_USER_ID: user } = process.env;
if (!token || !user) throw new Error("Set DISCORD_BOT_TOKEN and DISCORD_USER_ID in .env.local");
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildPresences] });
const path = ".workbench/last-game.json";
mkdirSync(".workbench", { recursive: true, mode: 0o700 });

let current;
function record() {
  if (!current) return;
  const snapshot = { ...current, observedAt: new Date().toISOString() };
  writeFileSync(path + ".tmp", JSON.stringify(snapshot), { mode: 0o600 });
  renameSync(path + ".tmp", path);
}

// The raw activity carries the console platform, unlike discord.js Activity.
function observe(presence) {
  if (presence.user?.id !== user) return;
  current = ps5Game(presence, user);
  if (current) {
    record();
    console.log("PS5 game observed. Artwork:", Boolean(current.artwork));
  } else {
    console.log("Waiting for a PS5 game.");
  }
}
client.on(Events.Raw, ({ t, d }) => {
  if (t === "PRESENCE_UPDATE") observe(d);
  if (t === "GUILD_CREATE") d.presences?.forEach(observe);
});
client.on(Events.ShardDisconnect, () => { current = null; });
client.once(Events.ClientReady, () => console.log("Listening for PS5 activity."));
setInterval(() => { if (client.isReady()) record(); }, 60_000).unref();
await client.login(token);
