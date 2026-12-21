import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import s from "./workspace.module.css";

const headingSelector = ":is(h1,h2,h3,h4,h5,h6)";

function affectsHeading({ target, addedNodes, removedNodes }: MutationRecord) {
  const parent = target instanceof Element ? target : target.parentElement;
  if (parent?.closest(headingSelector)) return true;
  return [...addedNodes, ...removedNodes].some(node =>
    node instanceof Element && (node.matches(headingSelector) || node.querySelector(headingSelector))
  );
}

type Heading = { node: HTMLElement; title: string; level: number };

function useHeadings(viewport: RefObject<HTMLDivElement | null>) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const view = viewport.current;
    const article = view?.querySelector("article");
    if (!view || !article) return;
    let items: Heading[] = [];
    let frame = 0;
    const track = () => {
      frame = 0;
      if (!items.length) return;
      const line = view.getBoundingClientRect().top + 48;
      const bottom = view.scrollTop > 1 && view.scrollHeight - view.clientHeight - view.scrollTop <= 1;
      let active = 0;
      items.forEach(({ node }, index) => {
        if (bottom || node.getBoundingClientRect().top <= line) active = index;
      });
      setCurrent(active);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(track);
    };
    // Use the actual editor nodes so duplicate names, undo and column moves
    // need no anchor IDs or changes to the saved document.
    const read = () => {
      const nodes = article.querySelectorAll<HTMLElement>(
        "." + s.rich + " > [contenteditable] " + headingSelector,
      );
      const next = Array.from(nodes, node => ({
        node, title: node.innerText.trim().replace(/\s+/g, " "), level: Number(node.tagName[1]),
      })).filter(item => item.title);
      if (next.length !== items.length || next.some((item, i) =>
        item.node !== items[i].node || item.title !== items[i].title
      )) {
        items = next;
        setHeadings(items);
      }
      schedule();
    };
    const edits = new MutationObserver(records => {
      if (records.some(affectsHeading)) read();
    });
    edits.observe(article, { childList: true, subtree: true, characterData: true });
    const resize = new ResizeObserver(schedule);
    resize.observe(article);
    resize.observe(view);
    view.addEventListener("scroll", schedule);
    read();
    return () => {
      edits.disconnect();
      resize.disconnect();
      view.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, [viewport]);
  return { headings, current };
}

// Only preview text belonging to this section. Stop at the next heading
// and skip media controls, captions and other editor chrome.
function sectionExcerpt(node: HTMLElement) {
  for (let next = node.nextElementSibling; next; next = next.nextElementSibling) {
    if (next.matches(headingSelector) || next.querySelector(headingSelector)) break;
    if (!next.matches("p,ul,ol,blockquote,pre")) continue;
    const text = next.textContent.trim().replace(/\s+/g, " ");
    if (text) return text;
  }
}

export function NoteOutline({ viewport }: { viewport: RefObject<HTMLDivElement | null> }) {
  const { headings, current } = useHeadings(viewport);
  const root = useRef<HTMLElement>(null);
  const ticks = useRef<HTMLDivElement>(null);
  const touch = useRef(false);
  const keyboard = useRef(false);
  const [preview, setPreview] = useState<HTMLElement>();
  const index = headings.findIndex(heading => heading.node === preview);
  const item = headings[index];
  const card = useRef<HTMLButtonElement>(null);

  // Scroll only the rail for long documents. The page stays in place until
  // a tick is activated, even when navigating the previews with arrow keys.
  useLayoutEffect(() => {
    const rail = ticks.current;
    if (!rail || item || rail.contains(document.activeElement) || rail.matches(":hover")) return;
    const tick = rail.children[current] as HTMLElement | undefined;
    if (!tick) return;
    const bottom = tick.offsetTop + tick.offsetHeight;
    if (tick.offsetTop < rail.scrollTop) rail.scrollTop = tick.offsetTop;
    else if (bottom > rail.scrollTop + rail.clientHeight) rail.scrollTop = bottom - rail.clientHeight;
  }, [current, item, headings.length]);

  useLayoutEffect(() => {
    const rail = ticks.current;
    const tick = rail?.children[index] as HTMLElement | undefined;
    const panel = card.current;
    const content = panel?.firstElementChild;
    if (!rail || !tick || !panel || !content) return;
    // Place the first preview immediately. Retarget the same card between
    // ticks, including when one excerpt wraps onto more lines than another.
    const position = () => {
      const y = tick.offsetTop + tick.offsetHeight / 2 - rail.scrollTop;
      const height = content.getBoundingClientRect().height;
      if (panel.style.height) panel.dataset.glide = "";
      panel.style.setProperty("--tick-y", y + "px");
      panel.style.height = height + "px";
    };
    const observer = new ResizeObserver(position);
    observer.observe(rail);
    observer.observe(content);
    rail.addEventListener("scroll", position);
    position();
    return () => {
      observer.disconnect();
      rail.removeEventListener("scroll", position);
    };
  }, [index]);

  useEffect(() => {
    if (!preview) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setPreview(undefined);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreview(undefined);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [preview]);

  if (headings.length < 2) return null;
  function jump(node: HTMLElement) {
    setPreview(undefined);
    const view = viewport.current;
    if (!view || !node.isConnected) return;
    const top = view.scrollTop + node.getBoundingClientRect().top - view.getBoundingClientRect().top - 32;
    view.scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  const excerpt = item && sectionExcerpt(item.node);
  return (
    <nav ref={root} className={s.noteOutline} aria-label="Table of contents"
      onPointerLeave={event => {
        keyboard.current = false;
        if (event.pointerType !== "touch") setPreview(undefined);
      }}
      onWheel={() => { keyboard.current = false; }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPreview(undefined); }}>
      <div ref={ticks} className={s.outlineTicks}>
        {headings.map(({ node, title, level }, i) => (
          <button key={i} type="button" aria-label={title} aria-current={current === i ? "location" : undefined}
            data-level={level} data-preview={index === i || undefined}
            data-distance={index >= 0 && Math.abs(index - i) <= 3 ? Math.abs(index - i) : undefined}
            tabIndex={i === current ? 0 : -1}
            onPointerEnter={event => {
              if (!keyboard.current && event.pointerType !== "touch") setPreview(node);
            }}
            onPointerMove={event => {
              if (event.pointerType !== "touch" && keyboard.current) {
                keyboard.current = false;
                setPreview(node);
              }
            }}
            onPointerDown={event => { touch.current = event.pointerType === "touch"; }}
            onFocus={event => {
              if (event.currentTarget.matches(":focus-visible")) {
                keyboard.current = true;
                setPreview(node);
              }
            }}
            onClick={event => {
              if (touch.current && event.detail && preview !== node) setPreview(node);
              else jump(node);
            }}
            onKeyDown={event => {
              const target = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: headings.length - 1 }[event.key];
              if (target === undefined) return;
              event.preventDefault();
              keyboard.current = true;
              const button = ticks.current?.children[target] as HTMLButtonElement | undefined;
              button?.focus();
            }}
          />
        ))}
      </div>
      {item && (
        <button ref={card} type="button" className={s.outlineCard} tabIndex={-1}
          aria-label={"Go to " + item.title} onClick={() => jump(item.node)}>
          <span className={s.outlineContent}>
            <strong>{item.title}</strong>
            {excerpt && <span>{excerpt}</span>}
          </span>
        </button>
      )}
    </nav>
  );
}
