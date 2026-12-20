import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { featureId, latestFeatures, kinds, projects, type Change } from "@/lib/changelog";
import { Icon } from "@/components/ui/icon";
import { FeaturePreview } from "./feature-preview";
import { Button } from "./button";
import { ScrollArea } from "./scroll-area";
import { SingleSelect } from "./select";
import { cloud } from "./store";
import s from "./workspace.module.css";

const allProjects = "All projects";
const allKinds = "All changes";
const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

function age(date: string, now: Date) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = (Date.parse(date) - today) / 86400000;
  if (Math.abs(days) < 7) return relative.format(days, "day");
  if (Math.abs(days) < 30) return relative.format(Math.trunc(days / 7), "week");
  if (Math.abs(days) < 365) return relative.format(Math.trunc(days / 30), "month");
  return relative.format(Math.trunc(days / 365), "year");
}

export function useChangelog() {
  const [entries, setEntries] = useState<Change[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const token = (await cloud?.auth.getSession())?.data.session?.access_token;
      const response = await fetch("/api/changelog", {
        signal: controller.signal,
        headers: token ? { Authorization: "Bearer " + token } : {},
      });
      if (!response.ok) throw new Error("Changelog unavailable");
      const changes = await response.json();
      if (!controller.signal.aborted) setEntries(changes);
    }
    load().catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [attempt]);

  return { entries, failed, retry() { setFailed(false); setAttempt(n => n + 1); } };
}

const dismissalKey = "workbench:dismissed-feature:v1";

export function FeatureCard({ entries, collapsed }: { entries: Change[]; collapsed: boolean }) {
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(dismissalKey); } catch { return null; }
  });
  const [position, setPosition] = useState(0);
  const features = latestFeatures(entries);
  if (!features.length) return null;
  const count = features.length;
  const index = position % count;
  const current = features[index];
  const headline = current.title ?? current.text;
  const newest = featureId(features[0]);
  const hidden = collapsed || dismissed === newest;

  function move(step: -1 | 1) {
    setPosition(previous => (previous + count + step) % count);
  }

  function dismiss() {
    setDismissed(newest);
    try { localStorage.setItem(dismissalKey, newest); } catch { /* Session only. */ }
    document.querySelector<HTMLAnchorElement>('a[href="#changelog"]')?.focus();
  }

  return (
    <div className={s.featureReveal} data-hidden={hidden || undefined} inert={hidden}>
      <div>
        <section aria-label="New in Workbench" className={s.featureCard}
          aria-roledescription={count > 1 ? "carousel" : undefined}
          onKeyDown={event => {
            if (count < 2 || event.altKey || event.metaKey || event.ctrlKey) return;
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }}>
          <div>
            <h2>New in Workbench</h2>
            <Button variant="ghost" size="sm" aria-label="Dismiss New in Workbench"
              leading={<Icon name="close" />} onClick={dismiss} />
          </div>
          <a href={"#changelog/" + featureId(current)} aria-label={headline}>
            <FeaturePreview key={featureId(current)} preview={current.preview} />
            <span className={s.featureTitle}>{headline}</span>
          </a>
          {count > 1 && (
            <div className={s.featurePaging}>
              <Button size="sm" aria-label="Previous feature" leading={<Icon name="chevron-left" />}
                onClick={() => move(-1)} />
              <span aria-live="polite" aria-atomic="true">
                <span className="sr-only">{headline}, </span>
                {index + 1} of {count}
              </span>
              <Button size="sm" aria-label="Next feature" leading={<Icon name="chevron-right" />}
                onClick={() => move(1)} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function Changelog({ feed, target }: {
  feed: ReturnType<typeof useChangelog>;
  target: string;
}) {
  const { entries, failed, retry } = feed;
  const selected = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (!target || !selected.current) return;
    selected.current.focus({ preventScroll: true });
    selected.current.scrollIntoView({ block: "start" });
  }, [entries, target]);
  const [now] = useState(() => new Date());
  const [project, setProject] = useState(allProjects);
  const [kind, setKind] = useState(allKinds);

  const visible = entries?.filter(item =>
    (project === allProjects || item.project === project) &&
    (kind === allKinds || item.kind === kind)
  ) ?? [];
  const days = Object.groupBy(visible, item => item.date);

  return (
    <div className={s.changelog}>
      <header>
        <title>Changelog</title>
        <h1>Changelog</h1>
        <div className={s.changeFilters}>
          <SingleSelect size="sm" label="Project" value={project}
            options={[allProjects, ...Object.values(projects)]} change={setProject} />
          <SingleSelect size="sm" label="Change type" value={kind}
            options={[allKinds, ...kinds]} change={setKind} />
        </div>
      </header>
      <ScrollArea key={project + kind} viewportProps={{ role: "region", "aria-label": "Updates" }}>
        {failed ? <div role="alert">
          Couldn’t load the changelog.{" "}
          <Button onClick={retry}>Try again</Button>
        </div> : !entries ? <p role="status">Loading changes…</p> :
          !visible.length ? <div role="status">
            No changes match these filters.{" "}
            <Button onClick={() => { setProject(allProjects); setKind(allKinds); }}>Clear filters</Button>
          </div> : Object.entries(days).map(([date, items]) => (
            <section key={date} className={s.changeDay}>
              <h2>
                <time dateTime={date}>{day.format(new Date(date))}</time>
                <span>{age(date, now)}</span>
              </h2>
              <div>
                {items?.map((item, index) => {
                  const active = project === allProjects && kind === allKinds &&
                    item.project === projects.workbench && featureId(item) === target;
                  return (
                    <article key={index} ref={active ? selected : undefined}
                      tabIndex={active ? -1 : undefined} data-feature={active || undefined}>
                      {item.title && <h3>{item.title}</h3>}
                      <p>{item.text}</p>
                      <footer>{item.project}<span aria-hidden="true">·</span>{item.kind}</footer>
                      <div className={s.illustrationBox}>
                        <FeaturePreview preview={item.preview} />
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
      </ScrollArea>
    </div>
  );
}
