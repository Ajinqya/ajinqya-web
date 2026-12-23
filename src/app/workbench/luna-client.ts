import { useEffect, useState } from "react";
import { parseResult, type Mode, type Results } from "@/lib/luna";
import { contextLimit, lunaText, textLimit } from "@/lib/personal-context";
import { cloud, type Entry } from "./store";

type Source = Pick<Entry, "id" | "revision">;
type Batch<M extends Mode> = { key: string; selection: Source[]; result: Results[M] };
const pending = new Map<string, Promise<Batch<Mode>>>();
const keyFor = (owner: string, mode: Mode) => "workbench:luna:v1:" + owner + ":" + mode;
export const preference = (owner: string) => "workbench:luna:enabled:" + owner;
export function clearLuna(owner: string) {
  for (const mode of ["daily", "weekly", "todos"] as const) {
    try {
      sessionStorage.removeItem(keyFor(owner, mode));
    } catch {}
  }
}

export function selectSources(mode: Mode, items: Entry[], all: boolean) {
  const limit = mode === "weekly" ? contextLimit : mode === "daily" ? 8 : 1;
  const now = Date.now();
  let length = 0;
  const selection: Source[] = [];
  for (const item of items) {
    const text = lunaText(item, mode, now, all);
    if (!text || length + text.length > textLimit) continue;
    selection.push({ id: item.id, revision: item.revision });
    length += text.length;
    if (selection.length === limit) break;
  }
  return selection;
}

async function request<M extends Mode>(
  owner: string,
  mode: M,
  key: string,
  selection: Source[],
  all: boolean,
): Promise<Batch<M>> {
  const slot = keyFor(owner, mode);
  const choice = all ? "all" : "on";
  try {
    const cached = JSON.parse(sessionStorage.getItem(slot) ?? "null");
    if (cached?.key === key && Array.isArray(cached.selection)) {
      const result = parseResult(mode, cached.result, cached.selection.length);
      if (result) return { key, selection: cached.selection, result };
    }
  } catch {}
  const running = pending.get(key);
  if (running) return running as Promise<Batch<M>>;
  const run = async () => {
    const session = (await cloud?.auth.getSession())?.data.session;
    if (!session || session.user.id !== owner || localStorage.getItem(preference(owner)) !== choice)
      throw Error();
    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
      body: JSON.stringify({ provider: "openai", mode, selection, scope: all ? "all" : undefined }),
      signal: AbortSignal.timeout(50000),
    });
    if (!response.ok) throw Error(String(response.status));
    const result = parseResult(mode, (await response.json()).result, selection.length);
    if (
      !result ||
      localStorage.getItem(preference(owner)) !== choice ||
      (await cloud?.auth.getSession())?.data.session?.user.id !== owner
    )
      throw Error();
    const batch = { key, selection, result };
    try {
      sessionStorage.setItem(slot, JSON.stringify(batch));
    } catch {}
    return batch;
  };
  const job = run().finally(() => pending.delete(key));
  pending.set(key, job);
  return job;
}

// Daily suggestions stay fixed through the IST day. The caller checks that
// each source is still current before showing or acting on a cached suggestion.
export function useLunaResult<M extends Mode>(
  owner: string | undefined,
  mode: M,
  day: string,
  items: Entry[],
  all = false,
) {
  const selection = owner ? selectSources(mode, items, all) : [];
  const signature = JSON.stringify(selection);
  const key =
    owner && selection.length
      ? keyFor(owner, mode) + (all ? ":all:" : ":personal:") + day + (mode === "daily" ? "" : signature)
      : "";
  const [batch, setBatch] = useState<Batch<M>>();
  const [error, fail] = useState<{ key: string; message: string }>();
  const data = key && batch?.key === key ? batch : undefined;
  const problem = key && error?.key === key ? error.message : "";
  useEffect(() => {
    if (!key || !owner || data || problem) return;
    let active = true;
    void request(owner, mode, key, JSON.parse(signature), all)
      .then((value) => {
        if (active) setBatch(value);
      })
      .catch((reason) => {
        if (!active) return;
        fail({
          key,
          message:
            reason.message === "429"
              ? "Luna reached a usage limit. Check your API credits."
              : reason.message === "409"
                ? "A source changed. Reload Workbench to try again."
                : reason.message === "502"
                  ? "Luna couldn’t return a usable result."
                  : "Luna couldn’t connect. Check your API settings.",
        });
      });
    return () => {
      active = false;
    };
  }, [owner, mode, key, signature, data, problem, all]);
  return { data, problem, pending: !!key && !data && !problem, retry: () => fail(undefined) };
}
