import { browserReference, referenceLink } from "./social-post.js";

const workbench = "https://ajinqya.com/workbench?via=chrome";
const menu = "save-reference";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: menu,
    title: "Save to Workbench",
    contexts: ["link"],
    targetUrlPatterns: [
      ...["x.com", "twitter.com"].map((host) => "*://*." + host + "/*/status/*"),
      "*://*.youtube.com/watch?*",
      "*://*.youtube.com/watch",
      "*://*.youtube.com/shorts/*",
      "*://*.youtube.com/live/*",
      "*://*.youtube.com/embed/*",
      "*://youtu.be/*",
      "*://pin.it/*",
      ...[
        "com",
        "co.uk",
        "com.au",
        "com.mx",
        "com.br",
        "de",
        "es",
        "fr",
        "it",
        "ca",
        "jp",
        "pt",
        "in",
      ].map((region) => "*://*.pinterest." + region + "/*/*"),
    ],
  });
});

function openCapture(link) {
  const reference = browserReference(link);
  const hash = reference ? "#capture=" + encodeURIComponent(referenceLink(reference)) : "";
  return chrome.windows.create({
    type: "popup",
    focused: true,
    width: 460,
    height: 452,
    url: workbench + hash,
  });
}

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === menu) return openCapture(info.linkUrl ?? "");
});

const matches = chrome.runtime.getManifest().content_scripts[0].matches;
function siteFor(url) {
  if (!url?.startsWith("https://")) return;
  const host = new URL(url).hostname;
  if (
    !matches.some((pattern) => {
      const base = pattern.slice("https://*.".length, -2);
      return host === base || host.endsWith("." + base);
    })
  )
    return;
  return host.includes("pinterest.") ? "Pinterest" : host.endsWith("youtube.com") ? "YouTube" : "X";
}

chrome.action.onClicked.addListener(async (tab) => {
  const site = siteFor(tab.url);
  if (!site) return openCapture(tab.url ?? "");
  const settings = await chrome.storage.local.get(site);
  await chrome.storage.local.set({ [site]: !settings[site] });
  // An existing tab may predate installation or a reload.
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
  await chrome.tabs.sendMessage(tab.id, "announce");
});

// Only the extension's offscreen document hosts the authenticated Workbench frame.
let opening;
async function ensureReceiver() {
  if (await chrome.offscreen.hasDocument()) return;
  await chrome.offscreen.createDocument({
    url: "receiver.html",
    reasons: ["LOCAL_STORAGE", "IFRAME_SCRIPTING"],
    justification: "Save to the same Personal Stream as Workbench without opening a tab.",
  });
}

async function deliver(message) {
  opening ??= ensureReceiver().finally(() => {
    opening = undefined;
  });
  await opening;
  return chrome.runtime.sendMessage({ target: "receiver", workbench, message });
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const site = siteFor(sender.url);
  if (!site || sender.frameId !== 0) return;
  chrome.storage.local
    .get(site)
    .then((settings) => {
      const enabled = !!settings[site];
      if (message === "state") {
        chrome.action.setBadgeText({ tabId: sender.tab.id, text: enabled ? "ON" : "" });
        return enabled ? site : false;
      }
      if (!enabled || browserReference(message.url)?.source !== site) return false;
      return deliver(message);
    })
    .then(reply, () => reply(false));
  return true;
});
