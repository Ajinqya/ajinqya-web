import {
  useMemo,
  type ReactNode,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import {
  themeLibrary,
  type Library,
  type SavedTheme,
  type Appearance,
} from "@/lib/appearance";
import { starterPalettes } from "@/lib/brand";
import { resolveColors, starterSystem } from "@/lib/design-system";
import { Tabs } from "./tabs";
import { Slider } from "./controls";
import s from "./workspace.module.css";

import {
  resolveFoundation,
  failures,
  readChanges,
  typeVariables,
  typeIssues,
  controlSizeIssues,
  type Changes,
} from "@/lib/workbench-foundations";

const systemKey = "workbench:foundations:v2";
const key = "workbench:themes";
const query = "(prefers-color-scheme: dark)";
const eventName = "workbench:appearance-change";
function subscribe(listener: () => void) {
  const media = matchMedia(query);
  media.addEventListener("change", listener);
  window.addEventListener("storage", listener);
  window.addEventListener(eventName, listener);
  return () => {
    media.removeEventListener("change", listener);
    window.removeEventListener("storage", listener);
    window.removeEventListener(eventName, listener);
  };
}
function read(name: string) {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}

export function useAppearance(editing: boolean) {
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  const draft = useSyncExternalStore(
    subscribe,
    () => read("workbench-design-lab-v3"),
    () => null,
  );
  const previous = useSyncExternalStore(
    subscribe,
    () => read("workbench:appearance"),
    () => null,
  );
  const systemDark = useSyncExternalStore(
    subscribe,
    () => matchMedia(query).matches,
    () => true,
  );
  const library = useMemo(
    () => themeLibrary(raw, previous, draft),
    [raw, previous, draft],
  );
  const active = library.themes.find((t) => t.id === library.active)!;
  const [preview, inspect] = useState<SavedTheme | null>(null);
  const [error, setError] = useState("");
  const value = editing && preview ? preview.value : active.value;
  const dark = value.mode === "system" ? systemDark : value.mode === "dark";
  const brands = useMemo(
    () =>
      [false, true].map((dark) => {
        try {
          const tokens = JSON.parse(draft || "null")?.tokens;
          return resolveColors(
            tokens?.system ?? starterSystem,
            tokens?.palettes ?? starterPalettes,
            dark,
          ).primary;
        } catch {
          return resolveColors(starterSystem, starterPalettes, dark).primary;
        }
      }),
    [draft],
  );
  const brand = brands[Number(dark)];
  const stored = useSyncExternalStore(
    subscribe,
    () => read(systemKey),
    () => null,
  );
  const legacy = useSyncExternalStore(
    subscribe,
    () => (stored === null ? read("workbench:foundations:v1") : null),
    () => null,
  );
  const applied = useMemo(
    () => readChanges(stored ?? legacy, stored === null),
    [stored, legacy],
  );
  const [draftChanges, stage] = useState<Changes | null>(null);
  const changes = editing && draftChanges ? draftChanges : applied;
  const candidates = useMemo(
    () =>
      library.themes.map((item) => resolveFoundation(item, brands, changes)),
    [library, brands, changes],
  );
  const issues = useMemo(
    () => [
      ...typeIssues(changes.typography),
      ...controlSizeIssues(changes),
      ...candidates.flatMap((pair, i) => failures(library.themes[i], pair)),
    ],
    [candidates, library, changes],
  );
  const pair = candidates[library.themes.indexOf(active)];
  const proposed = useMemo(
    () =>
      editing && preview ? resolveFoundation(preview, brands, applied) : null,
    [editing, preview, brands, applied],
  );
  const themeIssues = useMemo(
    () => (proposed && preview ? failures(preview, proposed) : []),
    [proposed, preview],
  );
  const style = useMemo(() => {
    let safe = pair;
    if (issues.length) {
      const previous = resolveFoundation(active, brands, applied);
      safe = failures(active, previous).length
        ? resolveFoundation(active, brands, {})
        : previous;
    }
    const current = proposed && !themeIssues.length ? proposed : safe;
    return {
      components: current.changes,
      vars: {
        ...current[dark ? "dark" : "light"],
        ...typeVariables(issues.length ? applied : changes),
        colorScheme: dark ? "dark" : "light",
      } as CSSProperties,
    };
  }, [
    issues,
    active,
    brands,
    applied,
    pair,
    proposed,
    themeIssues,
    dark,
    changes,
  ]);
  function apply() {
    if (issues.length || !draftChanges || !editing) return;
    try {
      localStorage.setItem(systemKey, JSON.stringify(draftChanges));
      stage(null);
      setError("");
      window.dispatchEvent(new Event(eventName));
    } catch {
      setError("Could not save design decisions in this browser.");
    }
  }
  function save(next: Library) {
    if (
      themeIssues.length &&
      next.themes.some((t) => t.value === preview?.value)
    )
      return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setError("");
      inspect(null);
      window.dispatchEvent(new Event(eventName));
    } catch {
      setError("Could not save themes in this browser.");
    }
  }
  function colors(
    item: SavedTheme,
    night = item.value.mode === "system"
      ? systemDark
      : item.value.mode === "dark",
  ) {
    return (candidates[library.themes.indexOf(item)] ??
      resolveFoundation(item, brands, applied))[night ? "dark" : "light"];
  }
  return {
    ...library,
    active,
    changes,
    applied,
    stage,
    apply,
    issues,
    themeIssues,
    pair,
    dirty: draftChanges !== null,
    colors,
    brand,
    value,
    dark,
    style: style.vars,
    components: style.components,
    save,
    inspect,
    preview,
    error,
  };
}

export type Theme = ReturnType<typeof useAppearance>;
const swatches = [
  "",
  "brand",
  "#5387ed",
  "#269e84",
  "#e0ae49",
  "#e16c52",
  "#da78a5",
];
export function AppearanceControls({ theme }: { theme: Theme }) {
  const a = theme.value;
  function change(value: Appearance) {
    if (theme.preview) theme.inspect({ ...theme.preview, value });
  }
  function slider(
    name: "contrast" | "hue" | "tint" | "intensity",
    label: string,
  ) {
    return (
      <label className={s.slider}>
        {label}
        <Slider
          hue={name === "hue"}
          aria-label={label}
          max={name === "hue" ? 360 : 100}
          value={a[name]}
          onChange={(e) => change({ ...a, [name]: e.target.valueAsNumber })}
        />
        <output>
          {a[name]}
          {name === "hue" ? "°" : "%"}
        </output>
      </label>
    );
  }
  return (
    <div className={s.controls}>
      <div className={s.setting}>
        Mode
        <Tabs
          label="Mode"
          options={["system", "light", "dark"] as const}
          value={a.mode}
          change={(mode) => change({ ...a, mode })}
        />
      </div>
      <div className={s.setting}>
        Accent
        <div className={s.swatches}>
          {swatches.map((accent, i) => {
            const name = [
              "Neutral",
              "Brand",
              "Blue",
              "Jade",
              "Gold",
              "Coral",
              "Rose",
            ][i];
            return (
              <button
                key={name}
                title={name}
                aria-label={name}
                aria-pressed={a.accent === accent}
                style={{
                  background:
                    accent === "brand"
                      ? theme.brand
                      : accent || "var(--foreground)",
                }}
                onClick={() => change({ ...a, accent })}
              />
            );
          })}
          <input
            type="color"
            aria-label="Custom accent"
            title="Custom accent"
            value={a.accent.startsWith("#") ? a.accent : "#858585"}
            onChange={(e) => change({ ...a, accent: e.target.value })}
          />
        </div>
      </div>
      {slider("contrast", "Contrast")}
      {slider("tint", "Tint")}
      {slider("hue", "Tint hue")}
      {a.accent && slider("intensity", "Accent intensity")}
    </div>
  );
}

export function ThemeList({
  theme,
  edit,
  actions,
}: {
  theme: Theme;
  edit?: (item: SavedTheme) => void;
  actions?: (item: SavedTheme) => ReactNode;
}) {
  return (
    <div className={s.themeList}>
      {theme.themes.map((item) => {
        const colors = theme.colors(item);
        const selected = item.id === theme.active.id;
        return (
          <div className={s.themeRow} key={item.id}>
            <button
              aria-pressed={edit ? undefined : selected}
              onClick={() =>
                edit
                  ? edit(item)
                  : theme.save({ themes: theme.themes, active: item.id })
              }
            >
              <span className={s.sample} aria-hidden="true">
                {[
                  colors["--canvas"],
                  colors["--bg-neutral-strong"],
                  colors["--dim"],
                  colors["--bg-brand-strong"],
                ].map((color, i) => (
                  <span key={i} style={{ background: color }} />
                ))}
              </span>
              <span>{item.name}</span>
              <small>{item.value.mode}</small>
              {selected && <span className={s.current}>Active</span>}
            </button>
            {actions?.(item)}
          </div>
        );
      })}
      {theme.error && <p role="alert">{theme.error}</p>}
    </div>
  );
}
