import { notFound } from "next/navigation";
import { Desk } from "../desk";
import type { Entry } from "../store";

export default function Demo() {
  if (process.env.NODE_ENV !== "development") notFound();
  const examples = [
    ["Discord", "Review the new video editor timeline", "Clueso", "attention"],
    ["Mail", "Reply about the type specimen proofs", "Personal", "attention"],
    ["Linear", "Check export states before release", "Clueso", "attention"],
    ["Notes", "What makes an interface feel expensive?", "Personal"],
    [
      "Notes",
      "Clueso brand guidelines\nSpacing, typography and tone",
      "Clueso",
    ],
    ["Notes", "Ideas for a playable guitar", "Personal"],
    [
      "Web",
      "George Wood’s website\nhttps://www.georgewood.me/",
      "Personal",
      "queue",
    ],
    [
      "Web",
      "Introducing Geist Pixel\nhttps://vercel.com/blog/introducing-geist-pixel",
      "Clueso",
      "queue",
    ],
    ["Web", "SJ’s personal archive\nhttps://www.sj.land/", "Personal", "queue"],
  ];
  const initial: Entry[] = examples.map(([source, body, space, group], i) => ({
    id: String(i),
    body,
    revision: 1,
    kind: source === "Notes" ? "note" : "inbox",
    updated: new Date(
      Date.parse("2026-12-14T08:00Z") -
        [5, 23, 55, 87, 192, 1610, 1720, 3200, 4420][i] * 60000,
    ).toISOString(),
    meta: {
      work: space === "Clueso",
      attention: group === "attention",
      queued: group === "queue",
      source,
    },
  }));
  return <Desk initial={initial} demo />;
}
