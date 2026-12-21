import { Parser } from "htmlparser2";
import { fetchTweet } from "react-tweet/api";
import type { PostPreview } from "./social-post";

function image(value?: string) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      /^(?:pbs\.twimg\.com|i\.pinimg\.com|i\.ytimg\.com|[\w.-]+\.(?:cdninstagram\.com|fbcdn\.net))$/.test(
        url.hostname,
      )
    )
      return url.href;
  } catch {
    return;
  }
}

export function instagramPreview(html: string): PostPreview {
  let caption = "",
    author = "",
    src = "",
    description = "";
  let depth = 0,
    name = false;
  const parser = new Parser({
    onopentag(tag, a) {
      if (tag === "meta" && a.property === "og:image") src = a.content;
      if (tag === "meta" && a.property === "og:description")
        description = a.content;
      if (tag === "img" && a.class === "EmbeddedMediaImage") src = a.src;
      if (a.class === "CaptionComments") depth = 0;
      if (depth || a.class === "Caption") depth++;
      if (depth && a.class === "CaptionUsername") name = true;
      if (depth && tag === "br") caption += "\n";
    },
    ontext(value) {
      if (depth) {
        if (name) author += value;
        else caption += value;
      }
    },
    onclosetag(tag) {
      if (depth) depth--;
      if (tag === "a") name = false;
    },
  });
  parser.end(html);
  const match = description?.match(
    / - ([\w.]+) on [^:]+:\s*"([\s\S]*)"\.?\s*$/,
  );
  if (match) {
    author = match[1];
    caption = match[2];
  }
  return {
    source: "Instagram",
    author: author.trim().slice(0, 80),
    caption: caption.trim().slice(0, 2500),
    image: image(src),
  };
}

export function xPreview(html: string, author: string): PostPreview {
  let active = false,
    caption = "";
  new Parser({
    onopentag(tag) {
      if (tag === "p") active = true;
      if (active && tag === "br") caption += "\n";
    },
    ontext(value) {
      if (active) caption += value;
    },
    onclosetag(tag) {
      if (tag === "p") active = false;
    },
  }).end(html);
  return {
    source: "X",
    author: author.slice(0, 80),
    caption: caption
      .replace(/\s*pic\.twitter\.com\/\w+$/i, "")
      .trim()
      .slice(0, 4000),
  };
}

export async function readX(
  id: string,
  signal: AbortSignal,
): Promise<PostPreview> {
  const options = { signal, redirect: "error", cache: "no-store" } as const;
  const tweet = await fetchTweet(id, {
    ...options,
    signal: AbortSignal.any([signal, AbortSignal.timeout(3500)]),
  }).catch(() => null);
  const data = tweet?.data;
  if (data)
    return {
      source: "X",
      caption: data.text.slice(0, 4000),
      author: "@" + data.user.screen_name,
      image: image(data.mediaDetails?.[0]?.media_url_https),
    };
  const response = await fetch(
    "https://publish.x.com/oembed?omit_script=true&url=" +
      encodeURIComponent("https://x.com/i/status/" + id),
    options,
  );
  if (!response.ok) throw Error("Unavailable");
  const post = await response.json();
  const name = post.author_url?.match(
    /^https:\/\/(?:x|twitter)\.com\/(\w+)\/?$/i,
  )?.[1];
  return xPreview(
    post.html,
    name ? post.author_name + " @" + name : post.author_name,
  );
}

export async function readEmbed(
  source: "Pinterest" | "YouTube",
  url: string,
  signal: AbortSignal,
): Promise<PostPreview> {
  const endpoint =
    source === "Pinterest"
      ? "https://www.pinterest.com/oembed.json"
      : "https://www.youtube.com/oembed";
  const response = await fetch(
    endpoint + "?url=" + encodeURIComponent(url) + "&format=json",
    { signal, redirect: "error", cache: "no-store" },
  );
  if (!response.ok) throw Error("Unavailable");
  const data = await response.json();
  return {
    source,
    caption: data.title?.slice(0, 500) ?? "",
    author: data.author_name?.slice(0, 100),
    image: image(data.thumbnail_url),
  };
}
