import { lookup } from "node:dns/promises";
import { get } from "node:https";
import { BlockList, isIPv4 } from "node:net";
import { Parser } from "htmlparser2";

const blocked = new BlockList();
for (const cidr of [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.88.99.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/3",
]) {
  const [ip, prefix] = cidr.split("/");
  blocked.addSubnet(ip, Number(prefix));
}

export function publicAddress(ip: string) {
  return isIPv4(ip) && !blocked.check(ip);
}

export function pageUrl(value: string, base?: URL) {
  if (!value || value.length > 4096 || !URL.canParse(value, base)) return;
  const url = new URL(value, base);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) ||
    /\.(localhost|local|internal|home|lan)$/.test(url.hostname)
  )
    return;
  url.hash = "";
  return url;
}

export function pagePreview(html: string, url: URL) {
  const meta = new Map<string, string>();
  let title = "",
    inside = false;
  new Parser({
    onopentag(tag, a) {
      if (tag === "title") inside = true;
      if (tag !== "meta" || !a.content) return;
      const key = (a.property || a.name || "").toLowerCase();
      if (!meta.has(key)) meta.set(key, a.content.trim());
    },
    ontext(text) {
      if (inside) title += text;
    },
    onclosetag(tag) {
      if (tag === "title") inside = false;
    },
  }).end(html.split(/<\/head\s*>/i, 1)[0]);
  return {
    caption: meta.get("og:title") || meta.get("twitter:title") || title,
    image: [
      "og:image:secure_url",
      "og:image",
      "og:image:url",
      "twitter:image",
      "twitter:image:src",
    ]
      .map((key) => pageUrl(meta.get(key) || "", url)?.href)
      .find(Boolean),
  };
}

export function spotifyUrl(url: URL) {
  if (url.hostname !== "open.spotify.com") return;
  const path = url.pathname.match(
    /^\/(?:intl-[a-z-]+\/)?((?:track|artist|album|playlist|show|episode)\/[a-zA-Z0-9]+)\/?$/,
  );
  if (path) return "https://open.spotify.com/" + path[1];
}

export async function readPage(url: URL, signal: AbortSignal) {
  for (let hop = 0; hop < 5; hop++) {
    signal.throwIfAborted();
    const spotify = spotifyUrl(url);
    if (spotify) {
      const response = await fetch(
        "https://open.spotify.com/oembed?url=" + encodeURIComponent(spotify),
        { signal, redirect: "error", cache: "no-store" },
      ).catch(() => null);
      if (response?.ok) {
        const data = await response.json();
        if (data.title || data.thumbnail_url)
          return {
            caption: data.title,
            image: pageUrl(data.thumbnail_url)?.href,
          };
      }
      url = new URL(spotify);
    }
    // Pin this connection to the checked address. Repeat for every redirect.
    const addresses = await lookup(url.hostname, { family: 4, all: true });
    if (
      !addresses.length ||
      addresses.some(({ address }) => !publicAddress(address))
    )
      return;
    const response = await new Promise<import("node:http").IncomingMessage>(
      (resolve, reject) => {
        get(
          url,
          {
            agent: false,
            signal,
            family: 4,
            lookup: (_host, _options, done) =>
              done(null, addresses[0].address, 4),
            headers: {
              Accept: "text/html",
              "Accept-Encoding": "identity",
              "User-Agent": "WorkbenchLinkPreview/1.0",
            },
          },
          resolve,
        ).on("error", reject);
      },
    );
    const status = response.statusCode || 0;
    if (status >= 300 && status < 400) {
      response.destroy();
      const next = pageUrl(response.headers.location || "", url);
      if (!next) return;
      url = next;
      continue;
    }
    if (
      status !== 200 ||
      !response.headers["content-type"]?.startsWith("text/html")
    ) {
      response.destroy();
      return;
    }
    response.setEncoding("utf8");
    let html = "";
    for await (const chunk of response) {
      html += chunk;
      if (
        html.length >= 256 * 1024 ||
        /<\/head\s*>/i.test(html.slice(-chunk.length - 16))
      )
        break;
    }
    return pagePreview(html, url);
  }
}

export function previewTitle(caption: string) {
  const line = caption
    .trim()
    .split(/\r?\n/)[0]
    .replace(/\s+/g, " ")
    .replace(/\s*https:\/\/t\.co\/\w+$/, "")
    .trim();
  return line.length > 120
    ? Array.from(line).slice(0, 119).join("").trimEnd() + "…"
    : line;
}
