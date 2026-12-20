import type { BuiltinCue } from "@anaarsonist/ruido";

export const cues = [
  "tap", "type", "select", "toggle", "open", "close",
  "success", "warning", "error", "notify", "loading",
] as const satisfies readonly BuiltinCue[];
export const themes = ["Glass", "Wood", "Synth"] as const;
export const levels = ["subtle", "normal", "strong"] as const;

export type Choice = {
  cue: (typeof cues)[number];
  theme: (typeof themes)[number];
  emphasis: (typeof levels)[number];
};

export const labels = {
  navigate: "Change view",
  workspace: "Switch workspace",
  filter: "Filter Library",
  expand: "Expand sidebar",
  collapse: "Collapse sidebar",
  send: "Send entry",
  reply: "Send reply",
  draft: "Save draft",
  edit: "Save changes",
  delete: "Delete entry",
  attention: "Change flag",
  queued: "Change queue",
  failure: "Entry update failed",
  enable: "Turn on UI sounds",
};
export type Interaction = keyof typeof labels;
export const interactions = Object.keys(labels) as Interaction[];
export type SoundMap = Record<Interaction, Choice | null>;

function glass(cue: Choice["cue"]): Choice {
  return { cue, theme: "Glass", emphasis: "subtle" };
}

export const defaults: SoundMap = {
  navigate: glass("select"), workspace: glass("select"),
  filter: null, expand: null, collapse: null,
  send: glass("success"), reply: glass("success"), draft: glass("success"),
  edit: glass("success"), delete: null, attention: null, queued: null,
  failure: null, enable: glass("toggle"),
};

export function readMap(raw: string | null): SoundMap {
  const map = { ...defaults };
  if (!raw) return map;
  try {
    const saved = JSON.parse(raw);
    for (const key of interactions) {
      const value = saved?.[key];
      if (value === null) map[key] = null;
      else if (cues.includes(value?.cue) && themes.includes(value.theme) && levels.includes(value.emphasis)) {
        map[key] = { cue: value.cue, theme: value.theme, emphasis: value.emphasis };
      }
    }
  } catch {
    // A damaged preference should not prevent opening Workbench.
  }
  return map;
}
