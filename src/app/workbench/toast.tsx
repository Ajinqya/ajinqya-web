import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { toastDefaults, type Changes } from "@/lib/workbench-foundations";
import { Button } from "./button";
import s from "./workspace.module.css";

type NoticeOptions = { action?: {label:string; run:()=>void}; detail?: string; persistent?: boolean };
export type Notice = NoticeOptions & { text: string; tone: "success" | "error" | "neutral" };
type Item = Notice & { id: number; leaving?: boolean };

// The fill is the clock. Only the primary preview completes the shared notice.
function ExitTimer({ id, exit, remove }: { id: number; exit: number; remove: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => remove(id), exit);
    return () => clearTimeout(timer);
  }, [id, exit, remove]);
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

function stays(item: Notice, recipe: typeof toastDefaults) {
  return item.persistent ?? (recipe[`${item.tone}Dismiss`] === "Persistent");
}

export function useToast(changes: Changes, { composer = false, pinned, initial }: {
  composer?: boolean; pinned?: Notice & { progress: number }; initial?: Notice;
} = {}) {
  const r = useMemo(() => ({ ...toastDefaults, ...changes.toast }), [changes.toast]);
  const next = useRef(0);
  const [items, setItems] = useState<Item[]>(() => initial ? [{ ...initial, id: 0 }] : []);
  const [expanded, expand] = useState(false);
  const [hovered, hover] = useState<number>();
  const [focused, focus] = useState<number>();
  const notify = useCallback((text: string, tone: Notice["tone"] = "success", options: NoticeOptions = {}) => {
    const item = { ...options, text, tone, id: ++next.current };
    setItems(previous => {
      // Replace can supersede a timed message, never an outstanding manual notice.
      const keep = r.behavior === "Replace" ? previous.filter(old => stays(old, r)) : previous;
      return [...keep, item];
    });
  }, [r]);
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
            const { tone, text, detail } = pinned ?? item;
            const icon = r[`${tone}Icon`];
            const depth = visible.length - index - 1;
            const timed = !stays(pinned ?? item, r);
            const paused = leaving || hovered === id || focused === id || (compact && (expanded || depth > 0));
            return (
              <div key={id} className={s.toastSlot} style={{ "--depth": depth } as React.CSSProperties}>
                {!mirror && leaving && <ExitTimer id={id} exit={r.exit} remove={remove} />}
                <div className={s.toast} data-tone={tone} data-leaving={leaving || undefined}
                  onMouseEnter={() => hover(id)} onMouseLeave={() => hover(undefined)}
                  onFocus={() => focus(id)} onBlur={() => focus(undefined)}>
                  {timed && <div aria-hidden="true" className={s.toastProgress}>
                    <div style={pinned
                      ? { animation: "none", transform: `scaleX(${pinned.progress / 100})` }
                      : { animationDuration: r[tone] + "ms", animationPlayState: paused ? "paused" : "running" }}
                      onAnimationEnd={pinned || mirror ? undefined : () => dismiss(id)} />
                  </div>}
                  {icon !== "none" && <Icon name={icon} size={r.icon} />}
                  <span className="text-pretty" role={pinned || mirror ? undefined : tone === "error" ? "alert" : "status"}>
                    {text}
                    {detail && <span className={s.toastDetail}>{detail}</span>}
                  </span>
                  {item.action && <Button size="sm" onClick={()=>{item.action?.run();dismiss(id)}}>{item.action.label}</Button>}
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
