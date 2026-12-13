import { useEffect, useRef } from "react";

export function PixelIntro({ duration }: { duration: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const start = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      // A low-resolution backing grid keeps every step on a whole cell.
      const cell = w < 600 ? 8 : 12;
      const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
      if (canvas.width !== cols || canvas.height !== rows) {
        canvas.width = cols;
        canvas.height = rows;
      }
      ctx.clearRect(0, 0, cols, rows);
      ctx.fillStyle = "#fff";
      for (let x = 0; x < cols; x++) {
        const u = x / cols;
        const crest = .5 + .23 * Math.sin(u * 6 - t * 5) + .12 * Math.sin(u * 11 + t * 4);
        for (let y = 0; y < rows; y++) {
          const v = y / rows;
          const edge = Math.min(1, Math.max(0, Math.hypot((u-.5)*w/300, (v-.5)*h/120) - .85));
          const wave = Math.max(0, 1 - Math.abs(v - crest) * 4);
          const phase = Math.sin(x * 73 + y * 137) * .5 + .5;
          if (phase > wave * .76) continue;
          ctx.globalAlpha = edge * (.035 + .135 * wave ** 3) * Math.sin(Math.PI * t);
          ctx.fillRect(x, y, 1, 1);
        }
      }
      if (t < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [duration]);
  return <canvas ref={ref} aria-hidden="true" style={{imageRendering:"pixelated"}} />;
}
