import { useEffect, useRef, useState } from "react";
import type { Entry } from "./store";
import type { Suggestion } from "./thoughts";
import { findRelated, passagesFor } from "./semantic";

export function useRelated(items: Entry[], demo: boolean) {
  const [scan, setScan] = useState<{ matches: Suggestion[]; status: string }>({
    matches: [],
    status: "",
  });
  // Local to this signed-in workspace. Drop discarded passages on every change.
  const vectors = useRef(new Map<string, Float32Array>());
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function run() {
      const groups = items.map(passagesFor).filter((group) => group.length);
      const current = new Set(groups.flat());
      for (const key of vectors.current.keys())
        if (!current.has(key)) vectors.current.delete(key);
      if (groups.length < 2) {
        setScan({ matches: [], status: "" });
        return;
      }
      setScan({ matches: [], status: "Finding related thoughts…" });
      try {
        const { embed } = await import("./embedding");
        const matches = await findRelated(items, signal, async (text) => {
          const cached = vectors.current.get(text);
          if (cached) return cached;
          const vector = await embed(text);
          if (!signal.aborted) vectors.current.set(text, vector);
          return vector;
        });
        if (!signal.aborted) setScan({ matches, status: "" });
      } catch {
        if (!signal.aborted)
          setScan({ matches: [], status: "Couldn’t compare thoughts" });
      }
    }
    void run();
    return () => controller.abort();
  }, [items, demo, retry]);
  return { ...scan, retry: () => setRetry((v) => v + 1) };
}
