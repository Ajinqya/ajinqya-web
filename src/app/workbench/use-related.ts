import { useCallback, useEffect, useRef, useState } from "react";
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
      const groups = items.map((entry) => passagesFor(entry)).filter((group) => group.length);
      const current = new Set(groups.flat());
      for (const key of vectors.current.keys()) if (!current.has(key)) vectors.current.delete(key);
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
        if (!signal.aborted) setScan({ matches: [], status: "Couldn’t compare thoughts" });
      }
    }
    void run();
    return () => controller.abort();
  }, [items, demo, retry]);
  const compare = useCallback(
    async (query: string, signal: AbortSignal, workspace?: Entry[]) => {
      const scores = new Map<string, number>();
      if (demo) return scores;
      const { embed } = await import("./embedding");
      const vector = await embed(query);
      for (const entry of workspace ?? items) {
        for (const text of passagesFor(entry, !!workspace)) {
          signal.throwIfAborted();
          const row = vectors.current.get(text) ?? (await embed(text));
          signal.throwIfAborted();
          vectors.current.set(text, row);
          const score = row.reduce((sum, n, i) => sum + n * vector[i], 0);
          scores.set(entry.id, Math.max(scores.get(entry.id) ?? 0, score));
        }
      }
      return scores;
    },
    [items, demo],
  );
  return { ...scan, compare, retry: () => setRetry((v) => v + 1) };
}
