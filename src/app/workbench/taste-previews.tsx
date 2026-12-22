import { useEffect, useRef, useState } from "react";
import { cloud, type Entry } from "./store";
import s from "./profile.module.css";

type Preview = { title: string; image?: string | null };
type Row = Preview & { entry_id: string; url: string; fetched_at: string };
const pending = new Map<string, Promise<Preview | null>>();

async function fetchPreview(url: string): Promise<Preview | null> {
  const session = await cloud?.auth.getSession();
  const token = session?.data.session?.access_token;
  const response = await fetch("/api/post-preview", {
    method: "POST",
    body: url,
    signal: AbortSignal.timeout(12000),
    headers: {
      "x-workbench-preview": "taste",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
  });
  return response.ok ? response.json() : null;
}

// Share a lookup across the capture dialog and the grid, even for a quick save.
function lookup(url: string, force = false) {
  const existing = pending.get(url);
  if (existing && !force) return existing;
  const result = fetchPreview(url).catch(() => null);
  pending.set(url, result);
  setTimeout(() => {
    if (pending.get(url) === result) pending.delete(url);
  }, 60000);
  return result;
}

export function useSharedPreview(url: string) {
  const [result, set] = useState<{ url: string; preview: Preview | null }>();
  useEffect(() => {
    let active = true;
    void lookup(url).then((preview) => {
      if (active) set({ url, preview });
    });
    return () => {
      active = false;
    };
  }, [url]);
  return result?.url === url ? result.preview : null;
}

export function useTastePreviews(entries: Entry[], demo: boolean) {
  const [values, set] = useState(() => new Map<string, Preview>());
  const retried = useRef(new Set<string>());
  const links = JSON.stringify(
    demo
      ? []
      : entries.flatMap((item) => {
          const url = item.meta?.memory?.url;
          return url && !item.meta?.files?.length ? [[item.id, url]] : [];
        }),
  );

  useEffect(() => {
    let active = true;
    const queue: [string, string][] = JSON.parse(links);
    const cache = new Map<string, Row>();
    async function worker() {
      while (active && queue.length) {
        const [id, url] = queue.shift()!;
        const previous = cache.get(url);
        if (
          previous?.entry_id === id &&
          Date.now() - Date.parse(previous.fetched_at) < 86400000
        )
          continue;
        const preview = await lookup(url);
        if (!active || !preview) continue;
        set((old) => new Map(old).set(url, preview));
        await storePreview(id, url, preview);
      }
    }
    async function run() {
      if (cloud) {
        const sources = new Map(queue);
        for (let i = 0; active && i < queue.length; i += 100) {
          const { data } = await cloud
            .from("taste_previews")
            .select("*")
            .in(
              "entry_id",
              queue.slice(i, i + 100).map(([id]) => id),
            );
          for (const row of data ?? []) {
            if (sources.get(row.entry_id) === row.url) cache.set(row.url, row);
          }
        }
        if (active) set(new Map(cache));
      }
      await Promise.all([worker(), worker(), worker()]);
    }
    void run();
    return () => {
      active = false;
    };
  }, [links]);

  function refresh(item: Entry) {
    const url = item.meta!.memory!.url;
    if (retried.current.has(url)) return;
    retried.current.add(url);
    void lookup(url, true).then((preview) => {
      if (!preview) return;
      set((old) => new Map(old).set(url, preview));
      return storePreview(item.id, url, preview);
    });
  }
  return { values, refresh };
}

async function storePreview(id: string, url: string, preview: Preview) {
  await cloud?.from("taste_previews").upsert({
    entry_id: id,
    url,
    title: preview.title,
    image: preview.image ?? null,
    fetched_at: new Date().toISOString(),
  });
}

export function LinkImage({
  src,
  open,
  title,
  refresh,
}: {
  src?: string | null;
  open?: () => void;
  title: string;
  refresh?: () => void;
}) {
  const [broken, hide] = useState("");
  if (!src || broken === src || !src.startsWith("https://")) return null;
  const image = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={s.linkImage}
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => {
        hide(src);
        refresh?.();
      }}
    />
  );
  return open ? (
    <div className={s.thumbnail}>
      {image}
      <button type="button" aria-label={"Open " + title} onClick={open} />
    </div>
  ) : (
    image
  );
}
