import { useState, type CSSProperties, type ChangeEvent } from "react";
import type { Study } from "@/lib/tokens/study";
import "./study-fonts.css";
import styles from "./color-study.module.css";

const bundled = [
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
const local = [
  "Aeronaut",
  "Athelas",
  "Clamp",
  "Clash Grotesk",
  "FK Grotesk Neue",
  "General Sans",
  "Junction",
  "Nohemi",
  "Open Sauce One",
  "Ronzino",
  "Satoshi",
  "Thiccboi",
];
const stack = (face: string) =>
  face === "Aileron" || face === "Aspekta"
    ? "var(--font-" + face.toLowerCase() + ")"
    : JSON.stringify(face);

export function typeStyle(study: Study) {
  return {
    "--study-heading": stack(study.titleFont ?? "Aileron"),
    "--study-body": stack(study.bodyFont ?? "Aileron"),
    "--study-title-size": (study.titleSize ?? 36) / 16 + "rem",
    "--study-body-size": (study.bodySize ?? 16) / 16 + "rem",
  } as CSSProperties;
}

export function StudyType({
  study,
  change,
}: {
  study: Study;
  change: (next: Study) => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState<string[]>([]);
  const title = study.titleFont ?? "Aileron",
    body = study.bodyFont ?? "Aileron";
  const missing = [...new Set([title, body])].filter(
    (name) => !bundled.includes(name) && !loaded.includes(name),
  );
  async function attach(e: ChangeEvent<HTMLInputElement>, name: string) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setBusy(true);
    setError("");
    try {
      const face = await new FontFace(name, await file.arrayBuffer()).load();
      document.fonts.add(face);
      setLoaded((prev) => [...prev, name]);
    } catch {
      setError("Could not load " + name + ". Choose a valid font file.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className={styles.typeControls}>
        {(["title", "body"] as const).map((key) => {
          const heading = key === "title";
          const name = heading ? title : body;
          const size = heading
            ? (study.titleSize ?? 36)
            : (study.bodySize ?? 16);
          return (
            <div key={key}>
              <label>
                {heading ? "Titles" : "Body"}
                <select
                  value={name}
                  onChange={(e) =>
                    change({ ...study, [key + "Font"]: e.target.value })
                  }
                >
                  <optgroup label="Included">
                    {bundled.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Requires local file">
                    {local.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </optgroup>
                </select>
              </label>
              <label>
                {size}px
                <input
                  aria-label={heading ? "Title size" : "Body size"}
                  type="range"
                  min={heading ? 22 : 13}
                  max={heading ? 60 : 22}
                  value={size}
                  onChange={(e) =>
                    change({ ...study, [key + "Size"]: e.target.valueAsNumber })
                  }
                />
              </label>
            </div>
          );
        })}
      </div>
      {missing.map((name) => (
        <label key={name} className={styles.note}>
          {name} · fallback until attached · this tab only{" "}
          <input
            type="file"
            accept=".woff,.woff2,.ttf,.otf"
            disabled={busy}
            onChange={(e) => attach(e, name)}
          />
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
