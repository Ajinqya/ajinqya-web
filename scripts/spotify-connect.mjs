import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";

const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret } = process.env;
if (!id || !secret) {
  console.error("Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env.local first.");
  process.exit(1);
}

const state = randomBytes(32).toString("hex");
const redirect = "http://127.0.0.1:8888/callback";
const params = new URLSearchParams({
  client_id: id, response_type: "code", redirect_uri: redirect,
  scope: "user-read-recently-played", state,
});
let used = false;
const server = createServer(async (req, res) => {
  const url = new URL(req.url, redirect);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (req.method !== "GET" || req.headers.host !== "127.0.0.1:8888" ||
      url.pathname !== "/callback" || url.searchParams.get("state") !== state || used) {
    res.writeHead(400).end("Invalid callback.");
    return;
  }
  used = true;
  try {
    const code = url.searchParams.get("code");
    if (!code) throw new Error();
    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { Authorization: "Basic " + Buffer.from(id + ":" + secret).toString("base64") },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirect }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error();
    const { refresh_token: token } = await response.json();
    if (!token || !/^[a-zA-Z0-9._~+/=-]+$/.test(token)) throw new Error();
    const file = await readFile(".env.local", "utf8");
    const entry = "SPOTIFY_REFRESH_TOKEN=" + token;
    const previous = /^SPOTIFY_REFRESH_TOKEN=.*$/m;
    await writeFile(".env.local", previous.test(file) ? file.replace(previous, entry) : file + "\n" + entry + "\n");
    res.end("Spotify connected. Return to the homepage.");
    console.log("Connected. Refresh token saved locally.");
  } catch {
    process.exitCode = 1;
    res.writeHead(400).end("Connection failed. Check app settings and run the command again.");
    console.error("No connection. Check your Spotify app settings.");
  } finally {
    server.close();
  }
});
server.listen(8888, "127.0.0.1", () => {
  console.log("Open this private authorization link in your browser:");
  console.log("https://accounts.spotify.com/authorize?" + params);
});
setTimeout(() => {
  if (!used) {
    console.error("Authorization timed out. Please retry.");
    process.exitCode = 1;
    server.close();
  }
}, 300000).unref();
