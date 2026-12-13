import styles from "./color-study.module.css";
import { ArrowRight } from "./ui/icon";
import type { Study } from "@/lib/tokens/study";

export const essays = [
  {
    title: "The space between two lines",
    paragraphs: [
      "Consider a list of twelve songs. Each row holds a title, an artist and a duration. You can draw a line between every pair of songs and the list will be perfectly clear. Now take the lines away.",
      "At first the names drift apart. A title seems to belong to the artist above it. Move the artist two pixels closer to the title, then give the next song a little more air. Suddenly you can read the list again. The space has taken over the job of the line.",
      "There's a useful test for this. Look away from the screen for a moment, then try to find track 07. How quickly does your eye pick up the number? Does it travel across the row to 3:42, or slip down to the next track?",
      "A line still earns its place when the music changes. Between the last song on side A and the first on side B, a single hairline can say something that eleven identical ones couldn't. It marks a pause.",
      "I like that a small decision can carry so much of the structure. By the time somebody presses play, the list has already given them a sense of the record.",
    ],
  },
  {
    title: "Drawing a folder at sixteen pixels",
    paragraphs: [
      "A folder on a desk has thickness. Its lip catches the light, its tab bends a little, and its bottom edge carries the weight of everything inside. How much of that can survive in a square sixteen pixels wide?",
      "Start at the corner where the tab meets the lid. Draw a shallow diagonal. Even before the rest of the outline is in place, that small change of direction suggests a folder. Make it too steep and it starts to look like a step.",
      "The next decision belongs to the icons beside it. A circle and a square can have identical dimensions and still feel different in size. Place them in a row with the folder, then squint. The gaps between the shapes become easier to compare.",
      "At 800% zoom every curve becomes an argument. At actual size there is one useful question left. Can you tell which of these three folders is open while your attention is somewhere else?",
    ],
  },
];

function Drawing() {
  return (
    <svg
      className={styles.drawing}
      viewBox="0 0 180 160"
      role="img"
      aria-label="Exploded isometric drawing of three sheets"
    >
      <path
        d="M10 47v68M90 7v148M170 47v68"
        stroke="currentColor"
        strokeDasharray="2 4"
        fill="none"
      />
      {[68, 34, 0].map((y) => (
        <g key={y} transform={`translate(0 ${y})`} stroke="currentColor">
          <path
            d="M10 47 90 7 170 47 90 87Z"
            fill={y === 0 ? "var(--accent)" : "var(--paper)"}
          />
          {Array.from({ length: 7 }, (_, i) => (
            <path
              key={i}
              d={`M${20 + i * 10} ${42 - i * 5}l80 40`}
              opacity=".35"
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

export function ReadingStudy({
  study,
  face,
  index,
  next,
}: {
  study: Study;
  face: string;
  index: number;
  next: () => void;
}) {
  const essay = essays[index];
  return (
    <article
      className={styles.reading}
      data-layout={study.layout ?? "Drafting"}
    >
      <header>
        <span>AJINQYA / 0{index + 1}</span>
        <span>
          {face} · {study.bodySize ?? 18}px
        </span>
        <button onClick={next}>Next essay <ArrowRight size="sm" /></button>
      </header>
      <div className={styles.intro}>
        <h2>{study.specimen || essay.title}</h2>
        {(study.layout ?? "Drafting") === "Drafting" && <Drawing />}
      </div>
      <div className={styles.prose}>
        {(study.passage?.trim()
          ? study.passage.split(/\n+/)
          : essay.paragraphs
        ).map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
    </article>
  );
}
