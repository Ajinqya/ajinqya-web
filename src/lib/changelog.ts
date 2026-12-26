export const projects = {
  workbench: "Workbench",
  "design-system": "Design System",
  voice: "Voice for Mac",
  tuner: "Guitar tuner",
  site: "ajinqya.com",
};
export const kinds = ["Added", "Changed", "Fixed", "Removed"] as const;

const browserPreviews = [
  "navigation", "resize", "compare", "tabs", "homepage", "footer", "cursor", "erase", "input",
] as const;
export type BrowserPreview = (typeof browserPreviews)[number];

const panelPreviews = [
  ...browserPreviews,
  "keyboard-focus", "title", "back", "leading", "caret", "undo", "button", "account", "tab-title",
  "layout", "underline", "scale", "tuner", "sliders", "contrast", "theme",
  "type", "tracks", "recorder", "alert", "transcript",
] as const;
export type PanelPreview = (typeof panelPreviews)[number];

// The renderer narrows each group so a new name needs a matching drawing.
export const previews = [
  ...panelPreviews,
  "daily-plan", "calendars", "today", "conversation", "threads", "taste-preview", "chrome-capture", "retired-portrait", "illustrations", "taste-share", "profile-editor", "masonry", "taste", "archive",
  "outline", "blocks", "page", "columns", "profile", "controls", "memory", "post",
  "link-share", "graph", "cleanup", "block-menu", "reel", "keyboard", "sort",
  "portrait", "spacing", "tag", "slash", "press", "avatar-grid", "shared-theme",
  "swatches", "carousel", "sheets", "avatar", "sound", "toasts", "keys", "ask",
  "share", "library", "reply", "dictate", "palette", "pause", "microphone",
  "vinyl", "phone", "sidebar-icons", "icon-family", "usage-guide", "tuner-waveform",
] as const;
export type Preview = (typeof previews)[number];
type Kind = (typeof kinds)[number];
export type Change = {
  date: string;
  project: string;
  kind: Kind;
  title?: string;
  text: string;
  preview?: Preview;
};

export function parseChanges(markdown: string, project: string) {
  const entries: Change[] = [];
  let date = "";
  let section: Kind | undefined;
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith("## ")) {
      date = /^## (\d{4}-\d{2}-\d{2})$/.exec(line)?.[1] ?? "";
      section = undefined;
    } else if (line.startsWith("### ")) {
      section = kinds.find(kind => line.slice(4) === kind);
    } else if (date && line.startsWith("- ")) {
      const marker = /\s*<!-- preview: ([a-z-]+) -->\s*$/.exec(line);
      const preview = previews.find(name => name === marker?.[1]);
      const note = line.slice(2, marker?.index);
      const text = note.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\x60/g, "");
      const kind = section ?? kinds.find(k => text.startsWith(k + " ")) ?? "Changed";
      const headline = /^\*\*(.+?)\*\* (.+)$/.exec(text);
      const change: Change = { date, project, kind, title: headline?.[1], text: headline?.[2] ?? text };
      if (preview) change.preview = preview;
      entries.push(change);
    }
  }
  return entries;
}

export function featureId(change: Change) {
  return change.date + "-" + encodeURIComponent(change.title ?? change.text);
}

// The API orders dates newest first and preserves editorial order within a day.
export function latestFeatures(entries: Change[]) {
  return entries.filter(item =>
    item.project === projects.workbench && item.kind === "Added"
  ).slice(0, 3);
}
