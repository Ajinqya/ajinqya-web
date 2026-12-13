"use client";

import { useEffect, useRef, useState } from "react";
import { PixelIntro } from "./pixel-intro";
import { IntroField } from "./intro-field";
import styles from "./homepage.module.css";

export const introDefaults = {
  mode: "Type", localTime: false,
  first: "Hi, I’m Ajinkya. I picked this font for its lowercase l.\nWelcome. I draw icons and play guitar.\nHi, I’m Ajinkya. I built this place for fun.",
  again: "Welcome back.\nGood to see you again.",
  duration: 2200,
  wipe: 720,
  easing: "Smooth",
};
const curves: Record<string, string> = {
  Smooth: "cubic-bezier(.65,0,.25,1)",
  Snappy: "cubic-bezier(.2,.9,.3,1)",
  Gentle: "ease-in-out",
  Linear: "linear",
};
type Settings = typeof introDefaults;
type Visit = "first" | "again";

export function makeIntro(settings: Settings, visit: Visit, preview?: string) {
  const lines = settings[visit].split("\n").map(line => line.trim()).filter(Boolean);
  let message = preview;
  if (!message) {
    const key = "workbench:greeting";
    let last = "";
    try { last = localStorage.getItem(key) ?? ""; } catch {}
    const pool = lines.filter(line => line !== last);
    message = pool[Math.floor(Math.random() * pool.length)] || lines[0] || "Welcome.";
    try { localStorage.setItem(key, message); } catch {}
  }
  return { ...settings, message, time: new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}), duration: visit === "again" ? Math.round(settings.duration * .75) : settings.duration };
}

export function HomeIntro({ run, finish }: {
  run: ReturnType<typeof makeIntro> | null;
  finish: () => void;
}) {
  useEffect(() => {
    if (!run) return;
    const timeout = window.setTimeout(finish, run.duration + run.wipe);
    window.addEventListener("keydown", finish);
    window.addEventListener("wheel", finish);
    window.addEventListener("touchmove", finish);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("keydown", finish);
      window.removeEventListener("wheel", finish);
      window.removeEventListener("touchmove", finish);
    };
  }, [run, finish]);
  const typeIntro = run && (run.mode === "Type" || run.mode === "Pixel");
  const timing = run && {
    "--read": run.duration + "ms", "--wipe": run.wipe + "ms", "--ease": curves[run.easing],
  };
  return <button type="button" className={styles.loader} aria-label="Skip introduction"
    data-mode={run?.mode} data-ready={!!run} style={{...timing} as React.CSSProperties} onClick={finish}>
    {run && <>
      {typeIntro ? <i className={styles.curtain}>
        {run.mode === "Pixel" && <PixelIntro duration={run.duration} />}
      </i> : <IntroField mode={run.mode} duration={run.duration} wipe={run.wipe} easing={curves[run.easing]} />}
      <span>{typeIntro ? run.message.split(" ").map((word,i,words) =>
        <em key={i}><b style={{animationDelay: (i/words.length)*run.duration*.24+"ms"}}>{word} </b></em>) : run.message}{run.localTime && <small>{run.time} / YOUR LOCAL TIME</small>}</span>
    </>}
  </button>;
}

export function IntroEditor({ settings, update, replay }: {
  settings: Settings;
  update: (settings: Settings) => void;
  replay: (run: ReturnType<typeof makeIntro>, panel: HTMLElement | null) => void;
}) {
  const [visit, setVisit] = useState<Visit>("first");
  const [line, setLine] = useState(0);
  const lines = settings[visit].split("\n");
  return <>
    <div className={styles.segment}>
      {["Type","Pixel","Field","Matrix","Inventory"].map(mode => <button key={mode} aria-pressed={settings.mode===mode}
        onClick={() => update({...settings,mode})}>{mode}</button>)}
    </div>
    <label className={styles.choice}>Local time<input type="checkbox" checked={settings.localTime} onChange={e=>update({...settings,localTime:e.target.checked})}/></label>
    <div className={styles.segment}>
      {(["first","again"] as const).map(v => <button key={v} aria-pressed={visit === v}
        onClick={() => { setVisit(v); setLine(0); }}>{v === "first" ? "First visit" : "Returning"}</button>)}
    </div>
    <div>Greetings
      <textarea aria-label="Greetings" rows={5} value={settings[visit]} placeholder="One greeting per line"
        onChange={e => { setLine(0); update({...settings, [visit]: e.target.value}); }} />
      <small>One per line. Returning greetings run 25% faster.</small>
    </div>
    {(["duration","wipe"] as const).map(key => <label key={key}>
      {key === "duration" ? "Greeting" : "Reveal"}
      <input type="range" min={key === "duration" ? 800 : 200} max={key === "duration" ? 6000 : 2000} step={20}
        value={settings[key]} onChange={e => update({...settings,[key]: e.target.valueAsNumber})}/>
      <output>{settings[key]}ms</output>
    </label>)}
    <label className={styles.choice}>Easing<select value={settings.easing} onChange={e => update({...settings,easing:e.target.value})}>
      {Object.keys(curves).map(name => <option key={name}>{name}</option>)}
    </select></label>
    <label className={styles.choice}>Preview<select value={line} onChange={e => setLine(Number(e.target.value))}>
      {lines.map((text,i) => <option key={i} value={i}>{text.trim() || "Welcome."}</option>)}
    </select></label>
    <button className={styles.action} onClick={e => replay(makeIntro(settings, visit, lines[line]?.trim() || "Welcome."), e.currentTarget.closest<HTMLElement>("[popover]"))}>Replay intro</button>
    <button onClick={() => { setLine(0); update(introDefaults); }}>Reset intro</button>
  </>;
}

// Orthographic drawing: each key shares the same projection and travel.
function keyboard(ctx: CanvasRenderingContext2D, travel: number[], compact: boolean) {
  const height = compact ? 644 : 500;
  if (ctx.canvas.height !== height) ctx.canvas.height = height;
  ctx.clearRect(0, 0, 1840, height);
  ctx.save();
  ctx.translate(compact ? -368 : 0, 36);
  ctx.scale(compact ? 2.8 : 2, compact ? 2.8 : 2);
  ctx.lineJoin = "round";
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = "#606060";
  ctx.setLineDash([4, 5]);
  ctx.stroke(new Path2D("M20 154H900 M86 202H834 M324 16V220 M596 16V220"));
  ctx.setLineDash([]);
  if (!compact) {
    ctx.font = "13px monospace";
    ctx.fillStyle = "#aaa";
    ctx.fillText("01 / KEYCAP", 42, 54);
    ctx.fillText("02 / SWITCH", 798, 112);
    ctx.stroke(new Path2D("M125 50H223L308 92 M788 108H704L610 141"));
  }
  ctx.strokeStyle = "#aaa";
  ctx.fillStyle = "#101010";
  ctx.fill(new Path2D("M195 159L255 128H725L665 159V180L195 180Z"));
  ctx.stroke(new Path2D("M195 159L255 128H725L665 159V180H195Z M195 159H665 M665 180L725 149V128"));
  for (let x = 202; x < 660; x += 6) {
    ctx.fillStyle = "#555";
    ctx.fillRect(x, 165, 1, 9);
  }
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(324 + 136 * i, 0);
    const lift = (i === 1 ? 64 : 25) * (1 - travel[i]);
    const part = (path: string, fill: string) => {
      const shape = new Path2D(path);
      ctx.fillStyle = fill;
      ctx.fill(shape);
      ctx.stroke(shape);
    };
    ctx.strokeStyle = "#888";
    part("M-44 141L-14 125H44V139L14 155H-44Z", "#191919");
    ctx.stroke(new Path2D("M-44 141H14L44 125 M14 141V155"));
    part("M-18 134V109H6L18 103V128L6 134Z", "#262626");
    ctx.stroke(new Path2D("M6 109V134 M-18 109L-6 103H18"));
    ctx.setLineDash([3, 4]);
    ctx.stroke(new Path2D("M-38 134V50 M38 127V42"));
    ctx.setLineDash([]);
    ctx.translate(0, -lift);
    ctx.strokeStyle = "#bdbdbd";
    part("M-74 124L-64 87L-18 63H72L78 101L28 128H-74Z", "#191919");
    part("M-74 128L-64 87H24L28 128Z", "#141414");
    part("M-64 87L-18 63H72L24 87Z", "#242424");
    ctx.stroke(new Path2D("M28 128L24 87L72 63 M-72 123H27L77 97"));
    ctx.transform(1, 0, -1.5, 0.65, 2, 75);
    ctx.strokeStyle = "#eee";
    ctx.lineWidth = 2;
    ctx.stroke(new Path2D(["M6 -8L-6 0L6 8","M5 -10L-5 10","M-6 -8L6 0L-6 8"][i]));
    ctx.restore();
  }
  ctx.restore();
}

export function KeyboardStudy() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let active = -1;
    let frame = 0;
    let compact = canvas.clientWidth < 650;
    const travel = [0, 0, 0];
    const draw = () => {
      let moving = false;
      travel.forEach((position, i) => {
        const delta = Number(i === active) - position;
        travel[i] += delta * 0.2;
        if (Math.abs(delta) > 0.005) moving = true;
      });
      keyboard(ctx, travel, compact);
      frame = moving ? requestAnimationFrame(draw) : 0;
    };
    function move(event: PointerEvent) {
      if (motion.matches) return;
      const bounds = canvas.getBoundingClientRect();
      const x = 460 + ((event.clientX - bounds.left) / bounds.width - 0.5) * 920 / (compact ? 1.4 : 1);
      active = event.type === "pointerleave" ? -1 : Math.round((x - 324) / 136);
      if (!frame) frame = requestAnimationFrame(draw);
    }
    draw();
    const resize = new ResizeObserver(() => {
      compact = canvas.clientWidth < 650;
      keyboard(ctx, travel, compact);
    });
    resize.observe(canvas);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", move);
    return () => {
      resize.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", move);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <canvas className={styles.keyboard} ref={ref} width={1840} height={460}
    role="img" aria-label="Exploded drawing of three keyboard switches with angle bracket and slash keys" />;
}

