import { appendFileSync, closeSync, openSync, readFileSync, renameSync, statSync, truncateSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Frame, Source } from "./icon-transforms";

export type IconEdit = {
  name: string;
  size: number;
  before: Source;
  reference: Source;
  after: string;
  frame: Frame;
  reason: string;
};

export function localRequest(headers: Headers, environment: string) {
  const host = headers.get("host");
  return environment === "development" && !!host
    && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
    && headers.get("origin") === "http://" + host
    && headers.get("sec-fetch-site") === "same-origin"
    && headers.get("content-type") === "application/json";
}

// Only called after reconstructing the proposed path from trusted geometry.
// Re-read under an exclusive lock so stale tabs cannot overwrite newer edits.
export function saveDrawing(root: string, edit: IconEdit) {
  const file = join(root, "src/lib/icon-paths.json");
  const log = join(root, "docs/icon-adjustments.jsonl");
  const tmp = file + ".tmp";
  const fd = openSync(tmp, "wx");
  let replaced = false;
  try {
    const library = JSON.parse(readFileSync(file, "utf8"));
    const { name, size, before, reference, after, frame } = edit;
    if (!Object.hasOwn(library, name)) return false;
    const paths = library[name];
    function matches(px: number, source: Source) {
      const grid = Object.hasOwn(paths, px) ? px : 20;
      return grid === source.grid && paths[grid] === source.path;
    }
    if (!matches(size, before) || !matches(frame.from, reference)) return false;
    paths[size] = after;
    writeFileSync(fd, JSON.stringify(library, null, 2) + "\n");
    const length = statSync(log, { throwIfNoEntry: false })?.size ?? 0;
    try {
      appendFileSync(log, JSON.stringify({ date: new Date().toISOString(), ...edit }) + "\n");
      renameSync(tmp, file);
      replaced = true;
    } catch (error) {
      if (statSync(log, { throwIfNoEntry: false })) truncateSync(log, length);
      throw error;
    }
    return true;
  } finally {
    closeSync(fd);
    if (!replaced) unlinkSync(tmp);
  }
}
