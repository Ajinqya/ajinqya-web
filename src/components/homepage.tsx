import { HomeHero } from "./home-hero";
import { homeUpdate } from "@/lib/home-update";
import { ProjectArt } from "./project-art";
import { LastGame, LastTrack } from "./last-track";
import { Icon } from "./ui/icon";
import styles from "./homepage.module.css";

const projects = [
  { id: "signal", title: "Signal Field", description: "Shape a wave, set it in motion and export it." },
  { id: "clueso", title: "Clueso Design", description: "Tools we built for our design team." },
  { id: "context", title: "Color in context", description: "A study of color and contrast." },
] as const;

const notes = [
  ["What I ask AI to build first", "Give me one screen with real content. Then give me the same screen with a title that takes up three lines, a missing image and a painfully slow connection. The second version usually tells me more about the design."],
  ["When three text colors become one", "I put a title, a paragraph and a timestamp on a green panel. All three were readable. But at a glance, they looked equally important. Darkening the green gave me room to separate the three without making the timestamp harder to read."],
  ["The lowercase l", "I kept coming back to one little test while picking a typeface: Il1. In Overused Grotesk, I liked the lowercase l with a little curl at the bottom. I tried adding serifs to the capital I, too, then took them off. I like how the plain one reads in a sentence."],
  ["Starting with a screen", "I spent a long time naming colors before I knew what I needed them for. Now I start with a screen. If I use the same decision in a reading view and a dense toolbar, it might be worth turning into a rule."],
];

export function Homepage({ introduction = false }: { introduction?: boolean }) {
  const { date, building, thought, lastGame } = homeUpdate;
  return <div className={styles.site} id="top">
    <HomeHero introduction={introduction} />
    <div id="index" tabIndex={-1} className={styles.content}>
      <nav className={styles.index} aria-label="Explore">
        <a href="#work">Projects</a>
        <a href="#notes">Writing</a>
        <a href="#collection">Collection</a>
        <a href="#now">Latest</a>
      </nav>
      <div className={styles.entries}>
      <section id="work">
        <div className={styles.heading}>
          <h2>Projects</h2>
          <a className={styles.outlined} href="/design-lab">Design Lab <Icon name="arrow-right" size="sm" /></a>
        </div>
        <div className={styles.projects}>
          {projects.map(({ id, title, description }) =>
            <a href={id === "clueso" ? "https://clueso.design/" : `/design-lab?study=${id}`} key={id}>
              <figure data-kind={id}>
                <ProjectArt kind={id} />
              </figure>
              <h3>{title}<Icon name="arrow-right" size="sm" /></h3>
              <p>{description}</p>
            </a>)}
        </div>
      </section>
      <section id="notes">
        <div className={styles.heading}><h2>Writing</h2></div>
        <a className={styles.feature} href="https://www.clueso.io/blog/the-clueso-brand">
          The Clueso brand: How we built our visual identity
          <Icon name="arrow-right" size="sm" />
        </a>
        {notes.map(([title, body]) => <details key={title}>
          <summary>{title}<Icon name="plus" size="sm" /></summary>
          <p>{body}</p>
        </details>)}
      </section>
      <section id="collection">
        <div className={styles.heading}><h2>Collection</h2></div>
        <details>
          <summary>Three typefaces I keep coming back to<Icon name="plus" size="sm" /></summary>
          <div className={styles.specimens}>
            <div>Overused Grotesk<p>The one I chose for this site. Look at the little curl on the lowercase l.</p></div>
            <div>Aileron<p>One of the first faces I tried here. I still like its round shapes in a short headline.</p></div>
            <div>Aspekta<p>I like it most in small interface labels. For a long read, I prefer Overused.</p></div>
          </div>
        </details>
        <details>
          <summary>Off the clock<Icon name="plus" size="sm" /></summary>
          <p>I take photos, make videos and animations, and play guitar. I love reading too, though lately I’ve spent more time picking the next book than reading it.</p>
        </details>
      </section>
      <section id="now">
        <div className={styles.heading}>
          <h2>Latest updates</h2>
          <time dateTime={date}>{new Date(date).toLocaleDateString("en-GB", {
            day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
          })}</time>
        </div>
        <dl className={styles.update}>
          <div>
            <dt><Icon name="code" size="sm" />Building</dt>
            <dd><a href="/design-lab">{building} <Icon name="arrow-right" size="sm" /></a></dd>
          </div>
          <div>
            <dt><Icon name="bookmark" size="sm" />On my mind</dt>
            <dd>{thought}</dd>
          </div>
        </dl>
        <dl id="listening" className={styles.activity}>
          <LastTrack />
          <LastGame fallback={lastGame} />
        </dl>
      </section>
      </div>
      <footer>
        <div className={styles.links}>
          <a href="mailto:hello@ajinqya.com">Email <Icon name="arrow-right" size="sm" /></a>
          <a href="https://x.com/ajinqya">X <Icon name="arrow-right" size="sm" /></a>
          <a href="https://github.com/ajinqya">GitHub <Icon name="arrow-right" size="sm" /></a>
          <a href="https://www.linkedin.com/in/ajinkyagajbhiye">LinkedIn <Icon name="arrow-right" size="sm" /></a>
        </div>
        <a className={styles.outlined} href="#top">Back to top <Icon name="arrow-right" size="sm" /></a>
      </footer>
    </div>
  </div>;
}
