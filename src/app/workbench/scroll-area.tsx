import { createContext, useContext, useLayoutEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactElement, type ReactNode, type RefObject } from "react";
import * as Radix from "@radix-ui/react-scroll-area";
import s from "./workspace.module.css";

import { scrollDefaults, scrollVariables, type Changes } from "@/lib/workbench-foundations";
import { useControlChanges } from "./controls";

export const ScrollSettings = createContext<Changes["scrollArea"]>(undefined);

// Keep the viewport independent of fixed controls and the draggable thumb.
export function ScrollArea({ viewport, children, className, thumb = "hidden", settings, wrapViewport, viewportProps }: {
  viewport?: RefObject<HTMLDivElement | null>;
  viewportProps?: Pick<HTMLAttributes<HTMLDivElement>, "id" | "role" | "aria-label">;
  children: ReactNode;
  className?: string;
  thumb?: "hidden" | "auto" | "always";
  wrapViewport?: (viewport: ReactElement) => ReactElement;
  settings?: Changes["scrollArea"];
}) {
  const fallback = useRef<HTMLDivElement>(null);
  const ref = viewport ?? fallback;
  const studio = useContext(ScrollSettings);
  const controls = useControlChanges();
  const recipe = { ...scrollDefaults, ...(settings ?? studio ?? controls.scrollArea) };
  useLayoutEffect(() => {
    const el = ref.current!;
    const root = el.parentElement!;
    let timer: number;
    const update = () => {
      const remaining = el.scrollHeight - el.clientHeight - el.scrollTop;
      const length = (distance: number, limit: number) =>
        Math.min(limit, el.clientHeight / 4, distance < 1 ? 0 : distance) + "px";
      el.style.setProperty("--fade-top", length(el.scrollTop, recipe.topFade));
      el.style.setProperty("--fade-bottom", length(remaining, recipe.bottomFade));
    };
    const scroll = () => {
      update();
      if (thumb !== "auto") return;
      root.dataset.scrolling = "";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => delete root.dataset.scrolling, 500);
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    observer.observe(el.firstElementChild!);
    el.addEventListener("scroll", scroll);
    update();
    return () => {
      observer.disconnect();
      delete root.dataset.scrolling;
      el.removeEventListener("scroll", scroll);
      window.clearTimeout(timer);
    };
  }, [ref, recipe.topFade, recipe.bottomFade, thumb]);

  const area = <Radix.Viewport {...viewportProps} className={s.pageViewport} style={{ overflowY: "auto" }} ref={ref}>{children}</Radix.Viewport>;
  return <Radix.Root type="always" className={[s.pageScroll, className].filter(Boolean).join(" ")}
    style={scrollVariables(recipe) as CSSProperties} data-show-thumb={thumb === "always" || undefined}>
    {wrapViewport ? wrapViewport(area) : area}
    {thumb !== "hidden" && <Radix.Scrollbar orientation="vertical" className={s.pageScrollbar}>
      <Radix.Thumb forceMount className={s.pageThumb} />
    </Radix.Scrollbar>}
  </Radix.Root>;
}
