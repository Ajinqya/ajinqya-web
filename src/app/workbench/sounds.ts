import { play, stopAll } from "@anaarsonist/ruido";
import { glass, wood, synth } from "@anaarsonist/ruido/themes";
import { useEffect, useRef, useState } from "react";
import { defaults, readMap, type Choice, type Interaction } from "./sound-map";

const preference = "workbench:ui-sounds";
const assignments = "workbench:sound-map:v1";
const themes = { Glass: glass, Wood: wood, Synth: synth };

function cue(choice: Choice | null) {
  if (!choice) return;
  try {
    play(choice.cue, {
      theme: themes[choice.theme],
      emphasis: choice.emphasis,
      volume: 0.35,
    });
  } catch {
    // Audio availability must never affect navigation or a completed save.
  }
}

export type WorkbenchSounds = ReturnType<typeof useWorkbenchSounds>;

export function useWorkbenchSounds(recording: boolean) {
  const [enabled, setEnabled] = useState(() => {
    try {
      return typeof window !== "undefined" && localStorage.getItem(preference) === "on";
    } catch {
      return false;
    }
  });
  const [map, setMap] = useState(() => {
    try {
      return readMap(localStorage.getItem(assignments));
    } catch {
      return defaults;
    }
  });
  // A save can finish after a preference changes or the desk unmounts.
  const active = useRef<typeof map | null>(null);
  useEffect(() => {
    active.current = enabled && !recording ? map : null;
    return () => { active.current = null; };
  }, [enabled, recording, map]);
  useEffect(() => () => stopAll(), [recording]);

  function toggle() {
    setEnabled(!enabled);
    if (enabled) stopAll();
    if (!enabled && !recording) cue(map.enable);
    try {
      localStorage.setItem(preference, enabled ? "off" : "on");
    } catch {
      // The preference lasts for this session only.
    }
  }

  function assign(key: Interaction, choice: Choice | null) {
    const next = { ...map, [key]: choice };
    setMap(next);
    try {
      localStorage.setItem(assignments, JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  }

  function preview(choice: Choice) {
    if (recording) return;
    stopAll();
    cue(choice);
  }

  function sound(key: Interaction) {
    if (active.current) cue(active.current[key]);
  }

  return { enabled, toggle, sound, map, assign, preview, recording };
}
