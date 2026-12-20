export const projects = {
  workbench: "Workbench",
  "design-system": "Design System",
  voice: "Voice for Mac",
  tuner: "Guitar tuner",
  site: "ajinqya.com",
};
export const kinds = ["Added", "Changed", "Fixed", "Removed"] as const;
export const previews = [
  "carousel", "sheets", "avatar", "sound", "erase", "toasts",
  "keys", "ask", "share", "theme", "alert", "library",
  "reply", "dictate", "palette", "navigation", "pause", "compare",
  "input", "type", "tabs", "sliders", "contrast", "microphone",
  "recorder", "transcript", "cursor", "tracks", "tuner", "homepage",
  "vinyl", "footer", "phone",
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
