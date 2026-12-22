import { pageUrl, readPage, previewTitle } from "@/lib/taste-preview";
import { ownerContext } from "@/lib/owner-context";
import { socialPost } from "@/lib/social-post";
import { instagramPreview, readX, readEmbed } from "@/lib/read-post";

const headers = { "Cache-Control": "private, no-store" };
const empty = (status: number) => new Response(null, { status, headers });

async function instagram(url: string, signal: AbortSignal) {
  for (let hop = 0; hop < 4; hop++) {
    const response = await fetch(url, {
      signal,
      redirect: "manual",
      cache: "no-store",
      headers: { "Accept-Language": "en-US" },
    });
    const redirect = response.headers.get("location");
    if (redirect) {
      await response.body?.cancel();
      const target = socialPost(new URL(redirect, url).href);
      if (target?.source !== "Instagram" || target.url === url) break;
      url = target.url;
      continue;
    }
    if (!response.ok) break;
    const result = instagramPreview(await response.text());
    if (result.image || result.caption) return result;
    if (url.includes("/share/") || url.includes("/embed/")) break;
    url += "embed/captioned/";
  }
}

async function pinDestination(short: string, signal: AbortSignal) {
  const response = await fetch(
    "https://api.pinterest.com/url_shortener/" + short + "/redirect/",
    { signal, redirect: "manual", cache: "no-store" },
  );
  await response.body?.cancel();
  const destination = socialPost(response.headers.get("location") ?? "");
  if (destination?.source !== "Pinterest" || destination.short)
    throw Error("Not a Pin");
  return destination.url;
}

async function readSocial(
  post: NonNullable<ReturnType<typeof socialPost>>,
  signal: AbortSignal,
) {
  return post.source === "X"
    ? await readX(post.id, signal)
    : post.source === "Instagram"
      ? await instagram(post.url, signal)
      : await readEmbed(
          post.source,
          post.source === "Pinterest" && post.short
            ? await pinDestination(post.short, signal)
            : post.url,
          signal,
        );
}

export async function POST(request: Request) {
  try {
    if (
      process.env.NODE_ENV !== "development" ||
      process.env.NEXT_PUBLIC_SUPABASE_URL
    ) {
      const { status } = await ownerContext(request, []);
      if (status !== 200) return empty(status);
    }
    const value = await request.text();
    const post = value.length <= 512 && socialPost(value);
    const taste = request.headers.get("x-workbench-preview") === "taste";
    const signal = AbortSignal.any([
      request.signal,
      AbortSignal.timeout(10000),
    ]);
    if (taste) {
      const url = pageUrl(post ? post.url : value);
      if (!url) return empty(400);
      const social = post
        ? await readSocial(post, signal).catch(() => undefined)
        : undefined;
      const page =
        (!social?.caption || !social?.image) &&
        (!post || post.source === "Pinterest" || post.source === "YouTube")
          ? await readPage(url, signal).catch(() => undefined)
          : undefined;
      const title = previewTitle(
        social?.caption || page?.caption || social?.author || "",
      );
      const image = social?.image || page?.image;
      return title || image
        ? Response.json({ title, image }, { headers })
        : empty(404);
    }
    if (!post) return empty(400);
    const result = await readSocial(post, signal);
    return result && (result.caption || result.image)
      ? Response.json(result, { headers })
      : empty(404);
  } catch {
    return empty(502);
  }
}
