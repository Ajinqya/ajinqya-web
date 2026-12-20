import { randomBytes } from "node:crypto";
import { mkdirSync, lstatSync, unlinkSync } from "node:fs";
import { createConnection, createServer, type Server } from "node:net";
import { join } from "node:path";
import type { snapshot } from "./personal-context";

export function contextPath(root: string) {
  return join(root, ".workbench", "personal", "ctx");
}

// Only a local Unix socket. No HTTP read endpoint or on-disk note cache.
export function contextSession(root: string) {
  const path = contextPath(root);
  let server: Server | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let expires = 0;
  let epoch = 0;

  function stop() {
    epoch++;
    expires = 0;
    clearTimeout(timer);
    server?.close();
    server = undefined;
  }

  async function share(data: NonNullable<ReturnType<typeof snapshot>>, version: number) {
    if (version !== epoch) throw new Error("Session changed");
    stop();
    const current = epoch;
    const dir = join(root, ".workbench", "personal");
    if (Buffer.byteLength(path) >= 104) throw new Error("Socket path too long");
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const info = lstatSync(dir);
    if (!lstatSync(join(root, ".workbench")).isDirectory() ||
        !info.isDirectory() || (info.mode & 0o077) || info.uid !== process.getuid?.())
      throw new Error("Private directory required");

    // A killed dev server can leave a stale socket. Never replace a live one.
    if (lstatSync(path, { throwIfNoEntry: false })?.isSocket()) {
      const stale = await new Promise<boolean>(resolve => {
        const probe = createConnection(path);
        probe.once("connect", () => { probe.destroy(); resolve(false); });
        probe.once("error", error => resolve((error as NodeJS.ErrnoException).code === "ECONNREFUSED"));
      });
      if (current !== epoch || !stale) throw new Error("Already connected");
      unlinkSync(path);
    }

    const code = randomBytes(6).toString("hex");
    const channel = createServer(client => {
      client.on("error", () => client.destroy());
      client.setTimeout(3000, () => client.destroy());
      let input = "";
      client.setEncoding("utf8");
      client.on("data", part => {
        input += part;
        if (input.length < code.length) return;
        client.pause();
        if (input !== code || current !== epoch || Date.now() >= expires)
          return client.destroy();
        client.end(JSON.stringify({ expires, ...data }));
      });
    });
    server = channel;
    await new Promise<void>((resolve, reject) => {
      channel.once("error", reject);
      channel.listen(path, () => {
        if (current !== epoch) {
          channel.close();
          reject(new Error("Cancelled"));
          return;
        }
        expires = Date.now() + 3600000;
        timer = setTimeout(stop, 3600000);
        timer.unref();
        resolve();
      });
    });
    return code;
  }
  return { stop, share, version: () => epoch, status: () => expires > Date.now() ? expires : 0 };
}
