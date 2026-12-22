// Pinterest also uses regional subdomains (for example in.pinterest.com).
const pinterestHost =
  /^(?:[a-z]{2,3}\.)?pinterest\.(?:com|co\.uk|com\.au|com\.mx|com\.br|[a-z]{2})$/;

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
  if (!/^https?:$/.test(url.protocol) || url.port || url.username || url.password) return;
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
  if (pinterestHost.test(url.hostname)) {
    const pin = decodeURIPath(url.pathname).match(
      /^\/pin\/(?:[^/]+--)?(\d{5,24})(?:\/sent)?\/?$/,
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
    if (id) return { source: "X" as const, id, url: "https://x.com/i/status/" + id };
  }
}

// Chrome and the receiving window independently restrict the handoff to a
// single reference. Only public post identifiers go to the preview service.
export type BrowserReference = {
  source: "X" | "YouTube" | "Pinterest";
  url: string;
  seconds?: number;
  board?: boolean;
};

function startTime(value: string) {
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(value);
  if (!match) return;
  const seconds =
    Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
  return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : undefined;
}

export function browserReference(value: string): BrowserReference | undefined {
  if (!/^https?:\/\/[^\s\\]+$/i.test(value) || !URL.canParse(value)) return;
  const url = new URL(value);
  if (url.username || url.password || url.port) return;
  const post = socialPost(value);
  if (post?.source === "YouTube") {
    const seconds = startTime(
      url.searchParams.get("t") ??
        url.searchParams.get("start") ??
        (url.hash.startsWith("#t=") ? url.hash.slice(3) : ""),
    );
    return { ...post, seconds };
  }
  if (post?.source === "X")
    return { source: "X", url: "https://x.com" + url.pathname.replace(/\/$/, "") };
  if (post?.source === "Pinterest") return { source: "Pinterest", url: post.url };
  if (!pinterestHost.test(url.hostname)) return;
  // A board is a link, never an instruction to enumerate its Pins.
  const board = /^\/([\w-]{1,64})\/([\p{L}\p{M}\p{N}_-]{1,160})\/?$/u.exec(
    decodeURIPath(url.pathname),
  );
  if (
    !board ||
    /^(pin|ideas|search|today|business|settings|explore|shopping|watch|login|signup|topics|categories|source|help|notifications|create|videos|discover)$/i.test(
      board[1],
    ) ||
    board[2].startsWith("_")
  )
    return;
  return {
    source: "Pinterest",
    url: "https://www.pinterest.com/" + board[1] + "/" + encodeURIComponent(board[2]) + "/",
    board: true,
  };
}

function decodeURIPath(path: string) {
  try {
    return decodeURI(path);
  } catch {
    return "";
  }
}

export function referenceLink(reference: BrowserReference, seconds = reference.seconds) {
  return reference.source === "YouTube" &&
    seconds &&
    Number.isSafeInteger(seconds) &&
    seconds > 0
    ? reference.url + "&t=" + seconds + "s"
    : reference.url;
}
