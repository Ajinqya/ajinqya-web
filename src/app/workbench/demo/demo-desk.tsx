"use client";

import { useMemo } from "react";
import { Desk } from "../desk";
import { styleEntry } from "../memory";
import type { Entry } from "../store";
import type { Kind } from "../taste-model";

const examples: [string, Kind, string, string, number, string][] = [
  [
    "Phase shift",
    "Visual",
    "Studies",
    "The lines get closer together just where the shape turns.",
    360,
    "#182cba",
  ],
  ["Editorial No. 3", "Typeface", "Letterforms", "", 470, "#ec5229"],
  [
    "Night signal",
    "Song",
    "Listening",
    "The bass drops away before the last chorus. That little pause makes it feel twice as loud.",
    320,
    "#161616",
  ],
  ["Intervals", "Visual", "Studies", "", 424, "#c8d6ff"],
  [
    "The last train home",
    "Film",
    "Cinema",
    "The window frames the whole scene.",
    230,
    "#294039",
  ],
  ["Folded light", "Visual", "Studies", "", 520, "#f4d556"],
  [
    "Orbit",
    "Video",
    "Motion",
    "I can follow the same dot all the way through the cut.",
    320,
    "#4f206a",
  ],
  ["A page of small decisions", "Article", "Reading", "", 400, "#ddd7c7"],
  [
    "Counterforms",
    "Typeface",
    "Letterforms",
    "I keep looking at the white space inside the letters.",
    280,
    "#172826",
  ],
  ["Sunday afternoon", "Song", "Listening", "", 320, "#fb9f80"],
  [
    "Field recordings",
    "Other",
    "Listening",
    "You can hear the room around the piano.",
    210,
    "#303749",
  ],
  ["Afterimage", "Visual", "Studies", "", 450, "#b9df63"],
];

function poster(i: number, height: number, background: string, kind: Kind) {
  const ink = [3, 5, 7, 9, 11].includes(i) ? "#161616" : "#fff9ea";
  const repeats = (draw: (n: number) => string) =>
    Array.from({ length: 26 }, (_, n) => draw(n)).join("");
  const shape =
    kind === "Typeface" || kind === "Article"
      ? `<text y="55" text-anchor="middle" font-family="Georgia" font-size="184" letter-spacing="-14">${i === 1 ? "Ag" : i === 7 ? "¶" : "Rr"}</text>`
      : i % 3 === 0
        ? repeats(
            (n) =>
              `<ellipse rx="116" ry="54" transform="rotate(${n * 5 + i * 10}) translate(${n * 1.6 - 20} 0)" stroke="${ink}" fill="none"/>`,
          )
        : i % 3 === 1
          ? repeats(
              (n) =>
                `<rect x="${n * 12 - 154}" y="${-62 - 40 * Math.sin(n / 5 + i)}" width="8" height="${126 + 72 * Math.sin(n / 5 + i)}" rx="4"/>`,
            )
          : repeats(
              (n) =>
                `<circle cy="${n * 3 - 38}" r="${128 - n * 4}" fill="${n % 2 ? background : ink}"/>`,
            );
  return new File(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="${height}"><rect width="100%" height="100%" fill="${background}"/><g transform="translate(160 ${height / 2})" fill="${ink}">${shape}</g></svg>`,
    ],
    "sample.svg",
    { type: "image/svg+xml" },
  );
}

// In-memory files keep generated covers out of user storage.
export function DemoDesk({ initial }: { initial: Entry[] }) {
  const rows = useMemo(() => {
    const references = examples.map(
      ([title, category, collection, observation, height, bg], i): Entry => {
        const created = new Date(Date.UTC(2026, 11, 18 - i)).toISOString();
        const cover = Object.assign(poster(i, height, bg, category), {
          path: "demo-cover-" + i,
        });
        return {
          id: "demo-reference-" + i,
          revision: 1,
          body: "Memory",
          kind: "note",
          updated: i === 4 ? "2026-12-20T00:00:00Z" : created,
          meta: {
            work: false,
            created,
            collections: [collection],
            memory: { title, category, url: "", observation },
            files: [cover],
          },
        };
      },
    );
    return [
      ...initial,
      ...references,
      styleEntry(
        "Taste",
        "# Sample taste notes\n\n## Composition\n\nI like **repetition** with a small interruption.\n\n- A pause before the chorus\n- One line breaking the pattern",
      ),
      styleEntry(
        "Writing",
        "# Sample writing notes\n\nStart with a detail.\n\n> What caught my eye?",
      ),
      styleEntry(
        "Speaking",
        "# Sample speaking notes\n\n## Rhythm\n\nLeave a little space after the question.",
      ),
    ];
  }, [initial]);
  return <Desk initial={rows} demo />;
}
