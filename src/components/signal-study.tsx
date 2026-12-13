import { drawSignal } from "@/lib/signal-field";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "./ui/icon";
import { buttonDefaults, studyFills, studyRoles, type Study } from "@/lib/tokens/study";
import { ButtonEditor, buttonStyle, type PreviewState } from "./button-editor";
import styles from "./signal-study.module.css";

const defaults = { Amplitude: 68, Frequency: 3, Density: 76 };
const ranges = { Amplitude: [0, 100], Frequency: [1, 8], Density: [32, 120] };
const fields = Object.keys(defaults) as (keyof typeof defaults)[];

export function SignalStudy({ study, dark, change }: { study: Study; dark: boolean; change: (study: Study) => void }) {
  const [state, preview] = useState<PreviewState>("Live");
  const finish = { ...buttonDefaults, ...study.button };
  const canvas = useRef<HTMLCanvasElement>(null);
  const phase = useRef(0);
  const [playing, play] = useState(false);
  const [settings, set] = useState(defaults);
  const { normal, brand } = studyFills(dark, { ...study, darkness: study.darkness ?? 21 });
  const ink = studyRoles(normal, study.divider);
  const dimensional = study.finish !== "Flat";

  useEffect(() => {
    const node = canvas.current!;
    const ctx = node.getContext("2d")!;
    let frame = 0;
    let last = 0;
    function draw() {
      const { width: w, height: h } = node;
      ctx.fillStyle = normal;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = ink.line;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const x = w * i / 100;
        const tick = i % 10 ? 7 : 20;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, tick);
        ctx.moveTo(x, h);
        ctx.lineTo(x, h - tick);
      }
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      drawSignal(ctx, settings, brand, phase.current);
    }
    function animate(time: number) {
      if (last) phase.current += Math.min(64, time - last) / 850;
      last = time;
      draw();
      frame = requestAnimationFrame(animate);
    }
    draw();
    if (playing) frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [settings, normal, ink.line, brand, playing]);

  function download() {
    const link = document.createElement("a");
    link.href = canvas.current!.toDataURL();
    link.download = "ajinqya-signal.png";
    link.click();
  }
  return (
    <section className={styles.studio} aria-label="Signal studio" data-depth={dimensional}
      style={{
        "--paper": normal, "--line": ink.line, "--copy": ink.normal,
        "--brand": brand, "--action": buttonDefaults.start, color: ink.strong,
      } as CSSProperties}>
      <header><Icon name="audio-lines" size="sm" /> AJINQYA / EXPERIMENTS <span>FIG. 01</span></header>
      <div className={styles.intro}>
        <div>
          <h2>Signal field</h2>
          <p>A halftone study of a sine wave in motion.</p>
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.play} style={buttonStyle(finish)}
            data-state={dimensional ? state : "Live"} onClick={() => play(!playing)}>
            {playing ? <Icon name="pause" size="sm" /> : <Icon name="play" size="sm" />}
            {playing ? "Pause" : "Play"}
          </button>
          <button type="button" onClick={download}><Icon name="download" size="sm" /> Export PNG</button>
        </div>
      </div>
      {dimensional && <ButtonEditor value={finish} state={state} preview={preview}
        change={button => change({ ...study, button })} />}
      <canvas ref={canvas} width={1920} height={600} aria-label="Halftone waveform" role="img" />
      <div className={styles.controls}>
        {fields.map((key) => (
          <label key={key}>
            {key} <output>{settings[key]}{key === "Amplitude" && "%"}</output>
            <input type="range" aria-label={key} min={ranges[key][0]} max={ranges[key][1]}
              value={settings[key]} onChange={e => set({ ...settings, [key]: e.target.valueAsNumber })} />
          </label>
        ))}
        <button type="button" title="Reset signal" aria-label="Reset signal" onClick={() => {
          play(false);
          phase.current = 0;
          set({ ...defaults });
        }}><Icon name="reset" size="sm" /></button>
      </div>
    </section>
  );
}
