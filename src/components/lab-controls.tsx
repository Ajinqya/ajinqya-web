"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Icon } from "@/components/ui/icon";
import styles from "./lab-controls.module.css";

type Box = Pick<DOMRect, "left" | "top" | "width" | "height">;
function fit(box: Box) {
  const width = Math.min(window.innerWidth, Math.max(260, box.width));
  const height = Math.min(window.innerHeight, Math.max(140, box.height));
  return {
    width,
    height,
    left: Math.max(0, Math.min(window.innerWidth - width, box.left)),
    top: Math.max(0, Math.min(window.innerHeight - height, box.top)),
  };
}

export function LabControls({
  title,
  children,
  trigger,
  startLeft = true,
  panelId,
}: {
  title: string;
  children: ReactNode;
  trigger?: ReactNode;
  startLeft?: boolean;
  panelId?: string;
}) {
  const fallbackId = useId();
  const id = panelId ?? fallbackId;
  const panel = useRef<HTMLElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    rect: Box;
    edge: string;
  } | null>(null);
  useEffect(() => {
    const resize = () => setBox((current) => current && fit(current));
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  function start(event: PointerEvent<HTMLElement>, edge = "") {
    if (
      !event.isPrimary ||
      event.button !== 0 ||
      (event.target as Element).closest("button")
    )
      return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      rect: panel.current!.getBoundingClientRect(),
      edge,
    };
  }
  function update(event: PointerEvent<HTMLElement>) {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    const { edge, x, y, rect } = drag.current;
    const dx = event.clientX - x,
      dy = event.clientY - y;
    if (!edge) {
      setBox(
        fit({
          left: rect.left + dx,
          top: rect.top + dy,
          width: rect.width,
          height: rect.height,
        }),
      );
      return;
    }
    const right = rect.left + rect.width,
      bottom = rect.top + rect.height;
    const left = edge.includes("w")
      ? Math.max(0, Math.min(rect.left + dx, right - 260))
      : rect.left;
    const top = edge.includes("n")
      ? Math.max(0, Math.min(rect.top + dy, bottom - 140))
      : rect.top;
    setBox(
      fit({
        left,
        top,
        width:
          (edge.includes("e") ? Math.min(innerWidth, right + dx) : right) -
          left,
        height:
          (edge.includes("s") ? Math.min(innerHeight, bottom + dy) : bottom) -
          top,
      }),
    );
  }
  return (
    <div className={styles.dock} data-left={startLeft}>
      <button
        type="button"
        className={styles.trigger}
        popoverTarget={id}
        title={title}
        aria-label={title}
      >
        {trigger ?? <Icon name="settings" />}
      </button>
      <section
        ref={panel}
        style={
          box
            ? { ...box, right: "auto", bottom: "auto", maxHeight: "none" }
            : undefined
        }
        onPointerMove={update}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        id={id}
        popover="auto"
        className={styles.panel}
        aria-label={title}
      >
        <header
          onPointerDown={(e) => start(e)}
          onDoubleClick={(e) => {
            if (!(e.target as Element).closest("button")) setBox(null);
          }}
        >
          <h2>{title}</h2>
          <button
            type="button"
            popoverTarget={id}
            popoverTargetAction="hide"
            title="Close controls"
            aria-label="Close controls"
          >
            <Icon name="close" size="sm" />
          </button>
        </header>
        <div className={styles.body}>{children}</div>
        {["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((edge) => (
          <span
            key={edge}
            aria-hidden="true"
            className={styles.handle}
            data-edge={edge}
            style={{ cursor: edge + "-resize" }}
            onPointerDown={(e) => start(e, edge)}
          />
        ))}
      </section>
    </div>
  );
}
