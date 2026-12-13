"use client";

import { useEffect, useRef } from "react";

function drawInstrument(ctx: CanvasRenderingContext2D, phase: number, signal: boolean) {
  ctx.save();
  ctx.translate(480, 240);
  ctx.strokeStyle = "#aaa";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-245, -150, 490, 300);
  ctx.strokeRect(-238, -143, 476, 286);
  for (const x of [-222, 222]) for (const y of [-126, 126]) {
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (signal) {
    ctx.strokeRect(-204, -107, 302, 214);
    ctx.fillStyle = "#777";
    for (let x = -190; x <= 90; x += 16) for (let y = -96; y <= 96; y += 16) {
      ctx.fillRect(x, y, 2, 2);
    }
    for (const y of [-74, 0, 74]) {
      ctx.beginPath();
      ctx.arc(162, y, 26, 0, Math.PI * 2);
      ctx.moveTo(162, y);
      ctx.lineTo(162 + 26 * Math.sin(phase + y), y - 26 * Math.cos(phase + y));
      ctx.stroke();
    }
    ctx.strokeStyle = "#eee";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const h = (i % 2 ? 1 : -1) * (56 + 20 * Math.sin(phase));
      ctx.lineTo(-203 + i * 50, h);
      ctx.lineTo(-153 + i * 50, h);
    }
    ctx.stroke();
  } else {
    ctx.stroke(new Path2D("M-238 -90H238 M-142 -90V143"));
    for (let i = 0; i < 3; i++) {
      ctx.strokeRect(-192, -121 + i * 77, 18, 18);
    }
    ctx.translate(44, 28);
    ctx.rotate(Math.sin(phase) * 0.2);
    ctx.stroke(new Path2D("M0 -90L-76 12L0 90L76 12Z M0 -90V0 M-8 0H8 M0 -8V8"));
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(-108, -90, 216, 180);
    ctx.setLineDash([]);
    for (const x of [-108,108]) for (const y of [-90,90]) ctx.strokeRect(x-7,y-7,14,14);
  }
  ctx.restore();
}

export function ProjectArt({ kind }: { kind: "context" | "clueso" | "signal" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = ref.current!;
    const ctx = node.getContext("2d")!;
    const { width, height } = node;
    let frame = 0;
    function draw(phase: number) {
      ctx.clearRect(0, 0, width, height);
      if (kind !== "context") return drawInstrument(ctx, phase, kind === "signal");
      // Isometric layers separated along the vertical projection axis.
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.strokeStyle = "#aaa";
      ctx.lineWidth = 2.5;
      const gap = 86 + 10 * Math.sin(phase);
      for (const x of [-224, 0, 224]) {
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(x, -gap - 48);
        ctx.lineTo(x, gap + 48);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      for (let i = 1; i >= -1; i--) {
        ctx.save();
        ctx.translate(0, i * gap);
        ctx.transform(1, .46, -1, .46, 0, 0);
        ctx.beginPath();
        ctx.roundRect(-116, -116, 232, 232, 10);
        ctx.fillStyle = ["#292929ed", "#484848", "#202020"][i + 1];
        ctx.fill();
        ctx.stroke();
        ctx.clip();
        ctx.strokeStyle = "#aaa";
        if (i === 0) {
          ctx.fillStyle = "#bbb";
          for (let x = -112; x < 116; x += 9) for (let y = -112; y < 116; y += 9) {
            ctx.fillRect(x, y, 3, 3);
          }
        } else {
          for (let r = 15; r <= 92; r += 7) {
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = "#eee";
          ctx.fillRect(-8, -8, 16, 16);
          for (const x of [-98,98]) for (const y of [-98,98]) {
            ctx.fillRect(x - 6, y, 14, 2);
            ctx.fillRect(x, y - 6, 2, 14);
          }
        }
        ctx.restore();
      }
      ctx.restore();
    }
    draw(0);
    const link = node.closest("a")!;
    function start() {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const startTime = performance.now();
      function tick(time: number) {
        draw((time - startTime) / 740);
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    function stop() { cancelAnimationFrame(frame); draw(0); }
    link.addEventListener("pointerenter", start);
    link.addEventListener("pointerleave", stop);
    return () => {
      cancelAnimationFrame(frame);
      link.removeEventListener("pointerenter", start);
      link.removeEventListener("pointerleave", stop);
    };
  }, [kind]);
  return <canvas aria-hidden="true" width={960} height={480} ref={ref} />;
}
