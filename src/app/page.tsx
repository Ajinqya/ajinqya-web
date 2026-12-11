import { ArrowRight } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { Container } from "@/components/ui/layout";
import { Navbar } from "@/components/ui/navbar";
import { Button } from "@/components/ui/button";
import Image from "next/image";

import { ThemeToggle } from "@/components/theme-toggle";

const indexItems = [
  { label: "Work", description: "Product and visual design" },
  { label: "Software", description: "Tools, websites, and experiments" },
  { label: "Notes", description: "Ideas, process, and things learned" },
  { label: "Motion", description: "Movement, interaction, and studies" },
  { label: "Music", description: "Releases, sketches, and listening" },
  { label: "References", description: "Resources worth keeping" },
] as const;

const nowItems = [
  { label: "Building", value: "The first public version of Workbench" },
  { label: "Learning", value: "Better ways to make software with AI" },
  { label: "Returning to", value: "Motion, music, and careful interfaces" },
] as const;

function TextLink({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <a className="text-link group" href={href}>
      <span>{children}</span>
      <ArrowRight
        aria-hidden="true"
        className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1"
      />
    </a>
  );
}

export default function Home() {
  return (
    <main>
      <Navbar actions={<><ThemeToggle /><Button asChild className="wb-nav-action" size="sm"><a href="/design-lab">Design Lab</a></Button></>}>
          <a href="#index">
            Index
          </a>
          <a href="#now">
            Notes
          </a>
          <a href="#about">
            About
          </a>
      </Navbar>

      <Container asChild><section id="top" className="hero scroll-mt-20" aria-labelledby="hero-title">
        <div id="about" className="hero-copy scroll-mt-24">
          <Text as="h1" variant="display" id="hero-title" className="hero-title text-balance">
            Ajinkya Gajbhiye
          </Text>
          <Text as="p" tone="secondary" className="hero-description text-pretty">
            I design products, build software, and keep notes along the way.
          </Text>
          <div className="hero-actions">
            <TextLink href="#index">Explore the index</TextLink>
            <TextLink href="#about">About Ajinkya</TextLink>
          </div>
        </div>

        <figure className="hero-portrait"><Image src="/ajinkya-portrait.png" alt="Black-and-white halftone portrait of Ajinkya" width={800} height={800} priority sizes="(max-width: 680px) 100vw, 440px" /></figure>
      </section></Container>

      <Container asChild><section id="index" className="index-section scroll-mt-8" aria-labelledby="index-title">
        <div className="section-intro">
          <p className="section-label">Index</p>
          <Text as="h2" variant="heading" id="index-title" className="section-title text-balance">
            A living index of the practice.
          </Text>
          <span className="section-accent" aria-hidden="true" />
          <p className="section-description text-pretty">
            Work is only one part of the picture. Browse the things I make,
            study, collect, and return to.
          </p>
        </div>

        <ol className="index-list">
          {indexItems.map((item, index) => (
            <li key={item.label}>
              <a className="index-row group" href="#now">
                <span className="index-number tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="index-name">{item.label}</span>
                <span className="index-description text-pretty">{item.description}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="index-arrow size-5 transition-[color,transform] duration-200 ease-out group-hover:translate-x-1"
                />
              </a>
            </li>
          ))}
        </ol>
      </section></Container>

      <Container asChild><section id="now" className="now-section scroll-mt-8" aria-labelledby="now-title">
        <div className="now-heading">
          <Text as="h2" variant="heading" id="now-title" className="now-title">Now</Text>
          <p className="now-description text-pretty">
            What I’m working on, exploring, and paying attention to.
          </p>
          <p className="now-date tabular-nums">Updated July 2026</p>
        </div>

        <dl className="now-list">
          {nowItems.map((item) => (
            <div className="now-row" key={item.label}>
              <dt>{item.label}</dt>
              <span aria-hidden="true">—</span>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>

        <p className="closing-statement text-balance">
          The archive is still taking shape. Come back soon.
        </p>
      </section></Container>

      <Container asChild><footer className="site-footer">
        <a className="wordmark" href="#top" aria-label="Ajinqya, back to top">
          Ajinqya
        </a>
        <div className="footer-links">
          <TextLink href="mailto:hello@ajinqya.com">Email</TextLink>
          <TextLink href="https://www.linkedin.com/in/ajinkyagajbhiye">LinkedIn</TextLink>
          <TextLink href="https://github.com/ajinqya">GitHub</TextLink>
        </div>
        <p className="footer-meta tabular-nums">© 2026 Ajinkya Gajbhiye</p>
      </footer></Container>
    </main>
  );
}
