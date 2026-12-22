import { useLayoutEffect, useRef, type ReactNode } from "react";
import s from "./masonry.module.css";

// DOM and tab order stay in sort order. Repack when media, type or width changes.
export function Masonry({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const grid = ref.current!;
    const cards = Array.from(grid.children) as HTMLElement[];
    function layout() {
      const style = getComputedStyle(grid);
      const columns = style.gridTemplateColumns.split(" ").length;
      const gap = parseFloat(style.columnGap);
      const heights = Array<number>(columns).fill(0);
      // Assign by collapsed height so opening a note never moves other cards sideways.
      const collapsed = Array<number>(columns).fill(0);
      const sizes = cards.map((card) => {
        const height = card.getBoundingClientRect().height;
        const panel =
          card.querySelector("[data-disclosure]")?.getBoundingClientRect()
            .height ?? 0;
        return { height: Math.ceil(height), base: Math.ceil(height - panel) };
      });
      cards.forEach((card, i) => {
        const column = collapsed.indexOf(Math.min(...collapsed));
        const top = heights[column];
        collapsed[column] += sizes[i].base + gap;
        card.style.gridColumn = String(column + 1);
        card.style.gridRow =
          String(top + 1) + " / span " + Math.max(1, sizes[i].height);
        heights[column] += sizes[i].height + gap;
      });
    }
    // Clear stale explicit columns before measuring a narrower grid.
    function reset() {
      for (const card of cards) {
        card.style.gridColumn = "auto";
        card.style.gridRow = "auto";
      }
      layout();
    }
    reset();
    let width = grid.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width !== grid.clientWidth) {
        width = grid.clientWidth;
        reset();
      } else layout();
    });
    observer.observe(grid);
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [children]);
  return (
    <div className={s.grid} ref={ref}>
      {children}
    </div>
  );
}
