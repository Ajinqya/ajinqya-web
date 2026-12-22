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
      const sizes = cards.map((card) =>
        Math.ceil(card.getBoundingClientRect().height),
      );
      cards.forEach((card, i) => {
        const top = Math.min(...heights);
        const column = heights.indexOf(top);
        card.style.gridColumn = String(column + 1);
        card.style.gridRow =
          String(top + 1) + " / span " + Math.max(1, sizes[i]);
        heights[column] += sizes[i] + gap;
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
