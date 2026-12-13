"use client";

import { useEffect, useRef, useState } from "react";
import { SoftwareStudy } from "./software-study";
import styles from "./homepage.module.css";

export function HomeController() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const surface = canvas.current!;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    async function mount() {
      const [{ createStudy }, { defaults }] = await Promise.all([
        import("@/app/illustration-lab/hidden-line"),
        import("@/app/illustration-lab/controller"),
      ]);
      if (cancelled) return;
      const study = await createStudy();
      if (cancelled) return study.dispose();
      const view = { ...defaults, yaw: -26, pitch: 12, guides: false, spread: 0 };
      let frame = 0;
      function draw() {
        frame = 0;
        if (!surface.clientWidth || !surface.clientHeight) return;
        study.draw(surface, view, { progress: 1, lift: 0, press: 0 });
        setReady(true);
      }
      function rotate(dx: number, dy: number) {
        view.yaw += dx;
        view.pitch = Math.max(-90, Math.min(90, view.pitch + dy));
        if (!frame) frame = requestAnimationFrame(draw);
      }
      const observer = new ResizeObserver(() => {
        const ratio = Math.min(devicePixelRatio, 2);
        surface.width = Math.round(surface.clientWidth * ratio);
        surface.height = Math.round(surface.clientHeight * ratio);
        if (!frame) frame = requestAnimationFrame(draw);
      });
      let drag: { id: number; x: number; y: number } | null = null;
      surface.onpointerdown = event => {
        if (!event.isPrimary || event.button !== 0) return;
        surface.setPointerCapture(event.pointerId);
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      };
      surface.onpointermove = event => {
        if (!drag || drag.id !== event.pointerId) return;
        const speed = 290 / surface.clientWidth;
        rotate((event.clientX - drag.x) * speed, (drag.y - event.clientY) * speed);
        drag.x = event.clientX;
        drag.y = event.clientY;
      };
      surface.onlostpointercapture = () => { drag = null; };
      surface.onkeydown = event => {
        const delta = { ArrowLeft: [-8,0], ArrowRight: [8,0], ArrowUp: [0,8], ArrowDown: [0,-8] };
        if (!(event.key in delta)) return;
        event.preventDefault();
        const [x,y] = delta[event.key as keyof typeof delta];
        rotate(x,y);
      };
      observer.observe(surface);
      dispose = () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
        surface.onpointerdown = surface.onpointermove = surface.onlostpointercapture = surface.onkeydown = null;
        study.dispose();
      };
    }
    // The lightweight drawing remains visible during loading or without WebGL.
    mount().catch(() => { if (!cancelled) setReady(false); });
    return () => { cancelled = true; dispose?.(); };
  }, []);

  return <>
    {!ready && <SoftwareStudy kind="PS5" />}
    <canvas ref={canvas} className={styles.controller} aria-label="Rotate the DualSense controller"
      aria-hidden={!ready} tabIndex={ready ? 0 : -1}
      style={{visibility: ready ? "visible" : "hidden"}} />
  </>;
}
