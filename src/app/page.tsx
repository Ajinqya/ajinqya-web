import { productTheme } from "@/lib/product-theme";
import { Greeting } from "@/components/greeting";
import { LastGame, LastTrack } from "@/components/last-track";
import { homeUpdate } from "@/lib/home-update";
import styles from "./page.module.css";

export const metadata = { title: "Ajinkya — Designer and builder" };

export default function Home() {
  return <main className={styles.home} style={productTheme("site").style}>
    <Greeting />
    <article>
      <header>
        <h1>Hey, I’m Ajinkya.</h1>
        <p>I build software for a living and lead design at <a href="https://www.clueso.io/">Clueso</a>.</p>
        <p>I’m particular about pixels and how finely I chop my onions. I also play guitar, take photos and spend a lot of time looking at typefaces.</p>
      </header>
      <section>
        <h2>Now</h2>
        <p>I’m building Workbench, a home for the ideas I usually send myself on WhatsApp.</p>
        <dl><LastTrack plain /><LastGame plain fallback={homeUpdate.lastGame} /></dl>
      </section>
      <section>
        <h2>Projects</h2>
        <a href="https://clueso.design/">Clueso Design</a>
      </section>
      <section>
        <h2>Writing</h2>
        <a href="https://www.clueso.io/blog/the-clueso-brand">The Clueso brand: How we built our visual identity</a>
      </section>
      <footer>
        <a href="mailto:hello@ajinqya.com">Email</a>
        <a href="https://x.com/ajinqya">X</a>
        <a href="https://github.com/ajinqya">GitHub</a>
        <a href="https://www.linkedin.com/in/ajinkyagajbhiye">LinkedIn</a>
        <a href="/workbench">Workbench</a>
      </footer>
    </article>
  </main>;
}
