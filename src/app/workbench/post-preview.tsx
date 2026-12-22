import { useEffect, useMemo, useState } from "react";
import { socialPost, type PostPreview } from "@/lib/social-post";
import { cloud, type Entry } from "./store";
import { urlOf } from "./entry-views";
import type { Suggestion } from "./thoughts";
import { Icon } from "@/components/ui/icon";
import s from "./post-preview.module.css";

export async function lookupPost(url: string, signal: AbortSignal) {
  const session = await cloud?.auth.getSession();
  const token = session?.data.session?.access_token;
  const response = await fetch("/api/post-preview", {
    method: "POST",
    body: url,
    signal,
    headers: token ? { Authorization: "Bearer " + token } : {},
  });
  if (!response.ok) return null;
  return (await response.json()) as PostPreview;
}

export function usePostPreviews(items: Entry[], demo: boolean) {
  const [cache, setCache] = useState<Map<string, PostPreview | null>>(
    () => new Map(),
  );
  const posts = useMemo(() => {
    const result = new Map<string, string>();
    for (const item of items) {
      if (item.meta?.draft || demo) continue;
      const url = socialPost(urlOf(item) ?? "")?.url;
      if (url) result.set(item.id, url);
    }
    return result;
  }, [items, demo]);
  const urls = JSON.stringify([...new Set(posts.values())]);
  useEffect(() => {
    const ac = new AbortController();
    const queue: string[] = JSON.parse(urls);
    const url = queue.find((key) => !cache.has(key));
    if (!url) return;
    const wanted = new Set(queue);
    void lookupPost(url, ac.signal)
      .catch(() => null)
      .then((value) => {
        if (ac.signal.aborted) return;
        setCache(
          new Map([...cache].filter(([key]) => wanted.has(key))).set(
            url,
            value,
          ),
        );
      });
    return () => ac.abort();
  }, [urls, cache]);
  return useMemo(() => {
    const previews = new Map<string, PostPreview | null | undefined>();
    for (const [id, url] of posts) previews.set(id, cache.get(url));
    return previews;
  }, [posts, cache]);
}

export function PostCard({
  entry,
  preview,
  matches,
  open,
}: {
  entry: Entry;
  preview: PostPreview | null | undefined;
  matches: Suggestion[];
  open: (id: string) => void;
}) {
  const [broken, setBroken] = useState("");
  const url = urlOf(entry);
  const post = socialPost(url ?? "");
  if (!url || !post) return null;
  const related = matches.filter((m) => m.a === entry.id || m.b === entry.id);
  const match = related[0];
  const reason = match?.evidence?.[match.a === entry.id ? 1 : 0];
  return (
    <div className={s.card} data-source={post.source}>
      <a href={url} target="_blank" rel="noreferrer" className={s.link}>
        {preview?.image && broken !== preview.image && (
          // Public CDN URLs expire. Keep the caption accessible on failure.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview.image}
            loading="lazy"
            referrerPolicy="no-referrer"
            alt=""
            onError={() => setBroken(preview.image!)}
          />
        )}
        <span className={s.copy}>
          <span className={s.head}>
            {post.source}
            {preview?.author && " · " + preview.author}
            <Icon name="External" size={14} />
          </span>
          <span className={s.caption}>
            {preview?.caption ||
              (preview === undefined
                ? "Loading preview…"
                : post.source === "X"
                  ? "View post on X"
                  : "View on " + post.source)}
          </span>
        </span>
      </a>
      {reason && (
        <button
          className={s.related}
          onClick={() => open(match.a === entry.id ? match.b : match.a)}
        >
          <Icon name="arrow-turn-left" size={14} />
          <span>
            <strong>
              {related.length === 1
                ? "Related thought"
                : related.length + " related thoughts"}
            </strong>
            {reason}
          </span>
        </button>
      )}
    </div>
  );
}
