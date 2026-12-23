import drawings from "./icon-paths.json" with { type: "json" };

// One master per object. Smaller canvases override only where the fit changes.
type Drawing = { 20: string; 18?: string; 16?: string; 14?: string };

export type DrawingName = keyof typeof drawings;
export const iconNames = Object.keys(drawings) as DrawingName[];

// Keep saved component choices and existing callers on the same artwork.
export const sidebarIcons = {
  Home: "house",
  Stream: "speech-bubble",
  Library: "books",
  Graph: "connected-circles",
  Collection: "folder",
  Search: "magnifying-glass",
  Settings: "sliders",
  Lab: "swatches",
  Sidebar: "split-panel",
  Captures: "frame-plus",
  Notes: "note",
  Queue: "bookmark",
  Drafts: "pencil",
  Attention: "flag",
  External: "arrow-up-right",
  SignOut: "arrow-out-of-door",
} as const satisfies Record<string, DrawingName>;

export const aliases = {
  ...sidebarIcons,
  "game": "gamepad",
  "audio-lines": "waveform",
  "close": "x",
  "code": "angle-brackets",
  "copy": "overlapping-squares",
  "download": "arrow-down-tray",
  "settings": "sliders",
  "reset": "circular-arrow",
} as const satisfies Record<string, DrawingName>;

export type IconName = DrawingName | keyof typeof aliases;

export function objectName(name: IconName): DrawingName {
  return Object.hasOwn(aliases, name) ? aliases[name as keyof typeof aliases] : name as DrawingName;
}

export function drawing(name: IconName, size: number) {
  const paths: Drawing = drawings[objectName(name)];
  // Use the simpler fit in small controls, including intermediate recipe sizes.
  const grid = size < 16 ? 14 : size < 18 ? 16 : size < 20 ? 18 : 20;
  const path = paths[grid];
  if (path) return { path, grid };
  return { path: paths[20], grid: 20 };
}
