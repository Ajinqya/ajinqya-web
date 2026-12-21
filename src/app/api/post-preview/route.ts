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
    if (!post) return empty(400);
    const signal = AbortSignal.any([
      request.signal,
      AbortSignal.timeout(10000),
    ]);
    const result =
      post.source === "X"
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
    return result && (result.caption || result.image)
      ? Response.json(result, { headers })
      : empty(404);
  } catch {
    return empty(502);
  }
}
