import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { toastDefaults, type Changes } from "@/lib/workbench-foundations";
import { Button } from "./button";
import s from "./workspace.module.css";

export type Notice = { text: string; tone: "success" | "error" | "neutral" };
type Item = Notice & { id: number; leaving?: boolean };

// Only visible notices get a timer. Studio's light and dark views share it.
function Timer({ item, paused, delay, exit, dismiss, remove }: {
  item: Item; paused: boolean; delay: number; exit: number;
  dismiss: (id: number) => void; remove: (id: number) => void;
}) {
  useEffect(() => {
    if (!item.leaving && paused) return;
    const timer = item.leaving
      ? setTimeout(() => remove(item.id), exit)
      : setTimeout(() => dismiss(item.id), delay);
    return () => clearTimeout(timer);
  }, [item, paused, delay, exit, dismiss, remove]);
  return null;
}

// Measure relative to the anchored edge, independent of scrolling or Studio layout.
// The wrapper translates separately from the toast's own entry and exit transforms.
function Pile({ children, compact, expanded, duration, top, expand, collapse }: {
  children: ReactNode; compact: boolean; expanded: boolean; duration: number; top: boolean;
  expand: () => void; collapse: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<Element, number>());
  useLayoutEffect(() => {
    const pile = root.current!;
    const bounds = pile.getBoundingClientRect();
    const animate = duration > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<Element, number>();
    for (const node of pile.children) {
      const rect = node.getBoundingClientRect();
      const transform = getComputedStyle(node).transform;
      const shift = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
      const target = (top ? rect.top - bounds.top : rect.bottom - bounds.bottom) - shift;
      next.set(node, target);
      const previous = positions.current.get(node);
      if (animate && previous === target) continue;
      for (const animation of node.getAnimations()) animation.cancel();
      if (animate && previous !== undefined) {
        const from = previous + shift - target;
        node.animate([{ transform: `translateY(${from}px)` }, { transform: "translateY(0)" }],
          { duration, easing: "cubic-bezier(.2,.8,.2,1)" });
      }
    }
    positions.current = next;
  });
  return <div ref={root} className={s.toastPile} data-compact={compact || undefined}
    data-folded={compact && !expanded || undefined}
    tabIndex={compact ? 0 : undefined}
    role={compact ? "group" : undefined} aria-label={compact ? "Notifications" : undefined}
    onPointerEnter={event => { if (compact && event.pointerType !== "touch") expand(); }}
    onPointerLeave={event => {
      if (event.pointerType !== "touch" && !event.currentTarget.matches(":focus-within")) collapse();
    }}
    onPointerDown={event => {
      if (compact && event.pointerType === "touch" && !expanded) {
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
      }
    }}
    onFocus={() => { if (compact) expand(); }}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) collapse(); }}>
    {children}
  </div>;
}

export function useToast(changes: Changes, { composer = false, pinned, initial }: {
  composer?: boolean; pinned?: Notice; initial?: Notice;
} = {}) {
  const r = { ...toastDefaults, ...changes.toast };
  const next = useRef(0);
  const [items, setItems] = useState<Item[]>(() => initial ? [{ ...initial, id: 0 }] : []);
  const [expanded, expand] = useState(false);
  const [hovered, hover] = useState<number>();
  const [focused, focus] = useState<number>();
  const notify = useCallback((text: string, tone: Notice["tone"] = "success") => {
    const item = { text, tone, id: ++next.current };
    setItems(previous => r.behavior === "Replace" ? [item] : [...previous, item]);
  }, [r.behavior]);
  const remove = useCallback((id: number) => setItems(list => list.filter(item => item.id !== id)), []);
  const dismiss = useCallback((id: number) => {
    if (r.motion === "None" || !r.exit || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return remove(id);
    setItems(list => list.map(item => item.id === id && !item.leaving ? { ...item, leaving: true } : item));
  }, [r.motion, r.exit, remove]);
  const stacked = r.behavior === "Stack" || r.behavior === "Compact";
  const visible = items.slice(0, stacked ? r.limit : 1);
  const compact = r.behavior === "Compact" && visible.length > 1;
  const position = r.position === "Automatic" ? (composer ? "Composer" : "Top center") : r.position;

  function region(mirror: boolean) {
    return visible.length > 0 && (
      <div className={s.toastRegion} data-position={position} data-motion={r.motion} data-behavior={r.behavior}>
        <Pile compact={compact} expanded={expanded} top={position.startsWith("Top")}
          duration={stacked && r.motion !== "None" ? r.glide : 0}
          expand={() => expand(true)} collapse={() => expand(false)}>
          {visible.map((item, index) => {
            const { id, leaving } = item;
            const { tone, text } = pinned ?? item;
            const icon = r[`${tone}Icon`];
            const depth = visible.length - index - 1;
            const paused = !!pinned || hovered === id || focused === id || (compact && (expanded || depth > 0));
            return (
              <div key={id} className={s.toastSlot} style={{ "--depth": depth } as React.CSSProperties}>
                {!mirror && <Timer item={item} paused={paused} delay={r[tone]} exit={r.exit}
                  dismiss={dismiss} remove={remove} />}
                <div className={s.toast} data-tone={tone} data-leaving={leaving || undefined}
                  onMouseEnter={() => hover(id)} onMouseLeave={() => hover(undefined)}
                  onFocus={() => focus(id)} onBlur={() => focus(undefined)}>
                  {icon !== "none" && <Icon name={icon} size={r.icon} />}
                  <span className="text-pretty" role={pinned || mirror ? undefined : tone === "error" ? "alert" : "status"}>
                    {text}
                  </span>
                  <Button size="sm" aria-label="Dismiss notification" leading={<Icon name="x" size={16} />}
                    onClick={() => dismiss(id)} />
                </div>
              </div>
            );
          })}
        </Pile>
      </div>
    );
  }
  return { notify, toast: region(false), mirror: initial && region(true), waiting: items.length - visible.length };
}
