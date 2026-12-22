"use client";

import { useEffect } from "react";
import { browserReference, referenceLink } from "@/lib/social-post";
import { announceCapture, archiveEntries, changeEntry, type Entry } from "./store";
import { sharedEntry } from "./taste-model";

type Request = { url: string; action: "save" | "update" | "undo"; id?: string; note?: string };

export function QuickCapture() {
  useEffect(() => {
    // Only entries created during this session can be edited or undone.
    const recent = new Map<string, Entry>();
    const origin = location.ancestorOrigins?.[0];
    if (!origin || !/^chrome-extension:\/\/[a-p]{32}$/.test(origin)) return;
    const capture = async ({ url, action, id, note = "" }: Request) => {
      const reference = browserReference(url);
      if (!reference || referenceLink(reference) !== url) return false;
      const previous = id && recent.get(id);
      if (action !== "save" && (!previous || previous.body.split("\n")[0] !== url)) return false;
      try {
        if (action === "undo" && previous) {
          await archiveEntries([previous], false);
          recent.delete(previous.id);
          announceCapture(previous);
          return previous.id;
        }
        if (action !== "save" && action !== "update") return false;
        const entry = sharedEntry({
          id: crypto.randomUUID(),
          destination: "Stream",
          source: "Chrome",
          url,
          note,
        });
        const next = previous
          ? {
              ...previous,
              body: entry.body,
              updated: entry.updated,
              revision: previous.revision + 1,
            }
          : entry;
        await changeEntry(next);
        recent.set(next.id, next);
        announceCapture(next);
        if (recent.size > 200) recent.delete(recent.keys().next().value!);
        return next.id;
      } catch {
        return false;
      }
    };
    function receive(event: MessageEvent<Request>) {
      if (event.source !== parent || event.origin !== origin || !event.ports[0]) return;
      const reply = event.ports[0];
      void capture(event.data).then(
        (id) => reply.postMessage(id),
        () => reply.postMessage(false),
      );
    }
    window.addEventListener("message", receive);
    parent.postMessage("workbench-ready", origin);
    return () => window.removeEventListener("message", receive);
  }, []);
  return null;
}
