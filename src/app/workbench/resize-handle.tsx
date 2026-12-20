import { useRef, type CSSProperties } from "react";
import { resizeDefaults, resizeVariables } from "@/lib/workbench-foundations";
import s from "./workspace.module.css";

// Place on the edge of a positioned panel. The owner supplies its available width.
export function ResizeHandle({ label, controls, width, min, max, onChange, edge = "right",
  preview = "Live", settings = resizeDefaults }: {
  label: string;
  controls: string;
  width: number;
  min: number;
  max: number;
  onChange: (width: number) => void;
  edge?: "left" | "right";
  preview?: "Live" | "Hover" | "Dragging";
  settings?: typeof resizeDefaults;
}) {
  const drag = useRef<{ id: number; x: number; start: number; original: number } | null>(null);
  const direction = edge === "right" ? 1 : -1;
  const clamp = (value: number) => Math.max(min, Math.min(max, Math.round(value)));
  const now = clamp(width);
  const resize = (value: number) => {
    const next = clamp(value);
    if (next !== width) onChange(next);
  };
  return <div className={s.resizeHandle} data-edge={edge} role="separator" tabIndex={0}
    data-appearance={settings.appearance} data-preview={preview}
    style={resizeVariables(settings) as CSSProperties}
    aria-orientation="vertical" aria-label={label} aria-controls={controls}
    aria-valuemin={min} aria-valuemax={max} aria-valuenow={now} aria-valuetext={now + "px"}
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0 || drag.current) return;
      event.preventDefault();
      const el = event.currentTarget;
      el.focus({ preventScroll: true });
      el.setPointerCapture(event.pointerId);
      drag.current = { id: event.pointerId, x: event.clientX, start: now, original: width };
      el.dataset.dragging = "";
    }}
    onPointerMove={event => {
      const d = drag.current;
      if (d?.id === event.pointerId) resize(d.start + direction * (event.clientX - d.x));
    }}
    onPointerCancel={event => {
      if (drag.current?.id === event.pointerId) onChange(drag.current.original);
    }}
    onLostPointerCapture={event => {
      if (drag.current?.id !== event.pointerId) return;
      drag.current = null;
      delete event.currentTarget.dataset.dragging;
    }}
    onKeyDown={event => {
      const d = drag.current;
      if (event.key === "Escape" && d) {
        event.preventDefault();
        onChange(d.original);
        event.currentTarget.releasePointerCapture(d.id);
        return;
      }
      if (d) return;
      const step = (event.shiftKey ? 1 : settings.step) * direction;
      if (event.key === "ArrowRight") resize(now + step);
      else if (event.key === "ArrowLeft") resize(now - step);
      else if (event.key === "Home") resize(min);
      else if (event.key === "End") resize(max);
      else return;
      event.preventDefault();
    }}
  />;
}
