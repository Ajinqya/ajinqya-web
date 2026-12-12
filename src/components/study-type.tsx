import { Select } from "@base-ui/react/select";
import { ChevronLeft, ChevronRight, ChevronsUpDown, Plus } from "lucide-react";
import { useState, type CSSProperties, type ChangeEvent } from "react";
import type { Study } from "@/lib/tokens/study";
import "./study-fonts.css";
import styles from "./color-study.module.css";

export const bundled = [
  "Aileron",
  "Aspekta",
  ...[
    "Arvo",
    "Crimson Text",
    "DM Sans",
    "Figtree",
    "Funnel Display",
    "Fustat",
    "Geist",
    "IBM Plex Sans",
    "Lato",
    "Libre Baskerville",
    "Manrope",
    "Mona Sans",
    "Noto Serif",
    "Petrona",
    "Plus Jakarta Sans",
    "Rethink Sans",
    "Space Grotesk",
    "Tomorrow",
  ],
].sort();

const stack = (face: string) =>
  face === "Aileron" || face === "Aspekta"
    ? "var(--font-" + face.toLowerCase() + ")"
    : JSON.stringify(face);
export function typeStyle(study: Study, face: string) {
  return {
    "--study-heading": stack(face),
    "--study-body": stack(face),
    "--study-title-size": (study.titleSize ?? 42) / 16 + "rem",
    "--study-body-size": (study.bodySize ?? 18) / 16 + "rem",
    "--leading": study.leading ?? 1.65,
    "--tracking": (study.tracking ?? 0) / 100 + "em",
    "--measure": (study.measure ?? 62) + "ch",
    "--weight": face === "Aspekta" ? (study.weight ?? 400) : 400,
  } as CSSProperties;
}

const controls = [
  ["bodySize", "Size", 13, 26, 1, 18, "px"],
  ["titleSize", "Title", 24, 68, 1, 42, "px"],
  ["leading", "Line height", 1.15, 2.1, 0.05, 1.65, ""],
  ["tracking", "Tracking", -2, 5, 0.25, 0, "%"],
  ["measure", "Measure", 36, 85, 1, 62, "ch"],
  ["weight", "Weight", 200, 800, 25, 400, ""],
] as const;

export function StudyType({
  study,
  change,
  preview,
  extra,
  addFont,
}: {
  study: Study;
  change: (s: Study) => void;
  preview: (name: string | null) => void;
  extra: string[];
  addFont: (name: string) => void;
}) {
  const [error, setError] = useState("");
  const names = [...bundled, ...extra];
  const current = study.font ?? study.bodyFont ?? "Aspekta";
  const face = names.includes(current) ? current : "Aspekta";
  function pick(name: string) {
    preview(null);
    change({ ...study, font: name, titleFont: name, bodyFont: name });
  }
  async function attach(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const name =
      file.name.replace(/\.[^.]+$/, "").replace(/[^\w -]/g, "") + " (local)";
    try {
      const font = await new FontFace(name, await file.arrayBuffer()).load();
      document.fonts.add(font);
      addFont(name);
      setError("");
      pick(name);
    } catch {
      setError("This font could not be opened. Try a different file.");
    }
  }
  const step = (delta: number) =>
    pick(names[(names.indexOf(face) + delta + names.length) % names.length]);
  return (
    <>
      <div className={styles.picker}>
        <button
          aria-label="Previous font"
          title="Previous font"
          onClick={() => step(-1)}
        >
          <ChevronLeft size={16} />
        </button>
        <Select.Root
          value={face}
          modal={false}
          onOpenChange={() => preview(null)}
          onValueChange={(name) => name && pick(name)}
        >
          <Select.Trigger aria-label="Typeface" className={styles.trigger}>
            <Select.Value />
            <ChevronsUpDown size={14} />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner
              className={styles.position}
              alignItemWithTrigger={false}
              sideOffset={4}
            >
              <Select.Popup
                className={styles.popup}
                onPointerLeave={() => preview(null)}
              >
                <Select.List>
                  {names.map((name) => (
                    <Select.Item
                      key={name}
                      value={name}
                      className={styles.option}
                      style={{ fontFamily: stack(name) }}
                      onPointerMove={(e) => {
                        if (e.pointerType === "mouse") preview(name);
                      }}
                      onFocus={() => preview(name)}
                    >
                      <Select.ItemText>{name}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
        <button
          aria-label="Next font"
          title="Next font"
          onClick={() => step(1)}
        >
          <ChevronRight size={16} />
        </button>
        <label title="Add local font">
          <Plus size={16} />
          <input
            aria-label="Add local font"
            className="sr-only"
            type="file"
            accept=".woff,.woff2,.ttf,.otf"
            onChange={attach}
          />
        </label>
      </div>
      {current !== face && (
        <small>Reattach {current} to replace Aspekta.</small>
      )}
      {error && <small role="alert">{error}</small>}
      <details className={styles.advanced}>
        <summary>Typesetting</summary>
        <div className={styles.ranges}>
          {controls.map(([key, label, min, max, step, base, unit]) =>
            key === "weight" && face !== "Aspekta" ? null : (
              <label key={key}>
                {label}{" "}
                <output>
                  {study[key] ?? base}
                  {unit}
                </output>
                <input
                  type="range"
                  aria-label={label}
                  min={min}
                  max={max}
                  step={step}
                  value={study[key] ?? base}
                  onChange={(e) =>
                    change({ ...study, [key]: e.target.valueAsNumber })
                  }
                />
              </label>
            ),
          )}
        </div>
      </details>
    </>
  );
}
