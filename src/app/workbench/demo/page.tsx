import { notFound } from "next/navigation";
import { DemoDesk } from "./demo-desk";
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
    ["Notes", "Ideas for a playable guitar\nMake the strings respond to touch.", "Personal"],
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
      collections:
        i === 3 || i === 6 || i === 7
          ? ["Design inspiration"]
          : i === 5
            ? ["Product ideas"]
            : [],
    },
  }));
  const thoughts = [
    "What if the strings on the guitar actually played?",
    "Start with one string. Get the sound and the vibration right first.",
    "Maybe the whole homepage could work like this. A few things I love, each with something you can do.",
    "Try it on the phone too. I want to strum it with my thumb.",
  ];
  const sessionEnd = Date.parse("2026-12-17T10:00Z");
  thoughts.forEach((body, i) => {
    initial.push({
      id: "thought-" + i,
      body,
      kind: "inbox",
      updated: new Date(sessionEnd - [26, 25, 12, 2][i] * 60000).toISOString(),
      revision: 1,
      meta: {
        replyTo: i === 3 ? "thought-0" : undefined,
        collections: ["Product ideas"],
      },
    });
  });
  const now=new Date();
  const day=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kolkata"}).format(now);
  initial.push({id:"prototype",kind:"note",revision:1,updated:now.toISOString(),
    body:"Build one prototype a month.",meta:{work:false}});
  for(const [i,title] of ["Make the first guitar string playable","Check the mobile layout","Review the type proofs"].entries()){
    initial.push({id:"task-"+i,kind:"note",revision:1,updated:now.toISOString(),body:"To-do",
      meta:{todo:{title,day,estimate:30,sourceId:["thought-1","thought-3","1"][i],
        completed:i===2?now.toISOString():undefined}}});
  }
  return <DemoDesk initial={initial} />;
}
