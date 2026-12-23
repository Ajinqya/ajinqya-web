import { useRef, type CSSProperties } from "react";
import { resizeDefaults, resizeVariables } from "@/lib/workbench-foundations";
import s from "./workspace.module.css";

type Drag = { id: number; x: number; start: number; original: number };

// Place on the edge of a positioned panel. The owner supplies its available width.
export function ResizeHandle({ label, controls, width, min, max, onChange, onPreview, edge = "right",
  preview = "Live", settings = resizeDefaults }: {
  label: string;
  controls: string;
  width: number;
  min: number;
  max: number;
  onChange: (width: number) => void;
  // Supply a lightweight preview to defer onChange until pointer release.
  onPreview?: (width: number) => void;
  edge?: "left" | "right";
  preview?: "Live" | "Hover" | "Dragging";
  settings?: typeof resizeDefaults;
}) {
  const drag = useRef<Drag | null>(null);
  const direction = edge === "right" ? 1 : -1;
  const clamp = (value: number) => Math.max(min, Math.min(max, Math.round(value)));
  const widthAt = (d: Drag, x: number) => clamp(d.start + direction * (x - d.x));
  const now = clamp(width);
  const resize = (value: number) => {
    const next = clamp(value);
    if (next !== width) onChange(next);
  };
  function previewWidth(el: HTMLDivElement, value: number) {
    onPreview?.(value);
    const visible = clamp(value);
    el.ariaValueNow = String(visible);
    el.ariaValueText = visible + "px";
  }
  function finish(el: HTMLDivElement, id: number, clientX?: number) {
    const d = drag.current;
    if (d?.id !== id) return;
    drag.current = null;
    delete el.dataset.dragging;
    if (!onPreview) return;

    // A capped column can be narrower than its recipe. Preserve the full width
    // on cancellation, unexpected capture loss or a drag back to the start.
    const next = clientX === undefined ? d.start : widthAt(d, clientX);
    if (next === d.start || next === width) previewWidth(el, width);
    else onChange(next);
  }
  function cancel(el: HTMLDivElement, id: number) {
    if (!onPreview && drag.current?.id === id) onChange(drag.current.original);
    finish(el, id);
  }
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
      if (d?.id !== event.pointerId) return;
      const next = widthAt(d, event.clientX);
      if (onPreview) previewWidth(event.currentTarget, next);
      else if (next !== width) onChange(next);
    }}
    onPointerUp={event => finish(event.currentTarget, event.pointerId, event.clientX)}
    onPointerCancel={event => cancel(event.currentTarget, event.pointerId)}
    onLostPointerCapture={event => finish(event.currentTarget, event.pointerId)}
    onKeyDown={event => {
      const d = drag.current;
      if (event.key === "Escape" && d) {
        event.preventDefault();
        cancel(event.currentTarget, d.id);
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
