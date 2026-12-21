export type PostPreview = {
  source: "Instagram" | "X" | "YouTube" | "Pinterest";
  caption: string;
  author?: string;
  image?: string;
};

// Extract just a public post identifier. Never pass through query parameters,
// user credentials, link tracking or a caller-supplied host.
export function socialPost(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return;
  }
  if (
    !/^https?:$/.test(url.protocol) ||
    url.port ||
    url.username ||
    url.password
  )
    return;
  if (/^(?:(?:www\.|m\.|music\.)?youtube\.com|youtu\.be)$/.test(url.hostname)) {
    const id =
      url.hostname === "youtu.be"
        ? url.pathname.slice(1).replace(/\/$/, "")
        : url.pathname === "/watch"
          ? url.searchParams.get("v")
          : url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)\/?$/)?.[1];
    if (id && /^[\w-]{11}$/.test(id))
      return {
        source: "YouTube" as const,
        url: "https://www.youtube.com/watch?v=" + id,
      };
  }
  if (url.hostname === "pin.it") {
    const short = url.pathname.match(/^\/([a-zA-Z0-9]{4,25})\/?$/)?.[1];
    if (short)
      return {
        source: "Pinterest" as const,
        short,
        url: "https://pin.it/" + short,
      };
  }
  if (
    /^(?:[a-z]{2,3}\.)?pinterest\.(?:com|co\.uk|com\.au|com\.mx|com\.br|[a-z]{2})$/.test(
      url.hostname,
    )
  ) {
    const pin = url.pathname.match(
      /^\/pin\/(?:[\w-]+--)?(\d{5,24})(?:\/sent)?\/?$/,
    )?.[1];
    if (pin)
      return {
        source: "Pinterest" as const,
        url: "https://www.pinterest.com/pin/" + pin + "/",
      };
  }
  if (/^(?:www\.|m\.)?instagram\.com$/.test(url.hostname)) {
    const path = url.pathname.match(
      /^\/(?:share\/(?:reel\/|p\/)?|(?:[\w.]+\/)?(?:reels?|p|tv)\/)[\w-]{3,100}\/?$/i,
    );
    if (path)
      return {
        source: "Instagram" as const,
        url: "https://www.instagram.com" + url.pathname.replace(/\/?$/, "/"),
      };
  }
  if (/^(?:www\.|mobile\.)?(?:x|twitter)\.com$/.test(url.hostname)) {
    const id = url.pathname.match(
      /^\/(?:\w{1,15}|i\/web)\/status\/(\d{1,21})(?:\/(?:photo|video)\/\d+)?\/?$/,
    )?.[1];
    if (id)
      return { source: "X" as const, id, url: "https://x.com/i/status/" + id };
  }
}
