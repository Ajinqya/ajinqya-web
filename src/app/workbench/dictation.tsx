import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Button } from "./button";
import { Tooltip } from "./controls";
import { columns, voiceLevel } from "./voice-signal";
import s from "./workspace.module.css";

export type Phase = "starting" | "listening" | "stopping" | "ready" | "sending" | "retry";

function Waveform({ stream, processing, preview }: {
  stream?: MediaStream; processing: boolean; preview: boolean;
}) {
  const bars = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(columns);
  useEffect(() => {
    const root = bars.current;
    if (!root) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const history = Array<number>(columns).fill(0);
    // Fit the same 24-sample envelope to the available width without restarting the mic.
    const observer = new ResizeObserver(([entry]) => {
      setCount(Math.max(2, Math.min(180, Math.round(entry.contentRect.width / 4))));
    });
    observer.observe(root);
    const elements = root.children;
    let audio: AudioContext | undefined;
    let timer: number | undefined;
    function stop() {
      clearInterval(timer);
      void audio?.close();
      audio = undefined;
    }
    function start() {
      stop();
      if (reduced.matches) return;
      let analyser: AnalyserNode | undefined;
      if (!preview && !processing && stream && window.AudioContext) {
        try {
          audio = new AudioContext();
          analyser = audio.createAnalyser();
          analyser.fftSize = 512;
          audio.createMediaStreamSource(stream).connect(analyser);
        } catch {
          // An unavailable meter must not interrupt the recording.
          stop();
          return;
        }
      }
      const samples = new Uint8Array(512);
      const startTime = performance.now();
      function tick() {
        const ms = performance.now() - startTime;
        if (!processing) {
          let peak = 0;
          if (analyser) {
            analyser.getByteTimeDomainData(samples);
            for (const n of samples) peak = Math.max(peak, Math.abs(n - 128));
          }
          history.shift();
          history.push(preview
            ? Math.abs(Math.sin(ms / 190) * Math.cos(ms / 74))
            : Math.min(1, peak / 44));
        }
        const levels = history.map((_, i) => voiceLevel(history, i, processing ? ms : undefined));
        for (let i = 0; i < elements.length; i++) {
          const x = i * (columns - 1) / (elements.length - 1);
          const left = Math.floor(x);
          const amplitude = levels[left] + (levels[Math.ceil(x)] - levels[left]) * (x - left);
          const bar = elements[i] as HTMLElement;
          bar.style.transform = "scaleY(" + Math.max(0.08, amplitude) + ")";
        }
      }
      tick();
      timer = window.setInterval(tick, 40);
    }
    start();
    reduced.addEventListener("change", start);
    return () => {
      reduced.removeEventListener("change", start);
      observer.disconnect();
      stop();
    };
  }, [stream, processing, preview]);
  return <div className={s.display} aria-hidden="true">
    <div className={s.waveform} ref={bars}>
      {Array.from({ length: count }, (_, i) => <i key={i} />)}
    </div>
  </div>;
}

export type Recording = {
  phase: Phase;
  cancel: () => void;
  done: () => void;
} & ({ preview: true } | { preview?: false; stream?: MediaStream; seconds: number });

// The same five-by-seven dot rows as Voice's DisplayText in GlassDisplay.swift.
const digits: Record<string, number[]> = {
  "0": [14,17,19,21,25,17,14], "1": [4,12,4,4,4,4,14],
  "2": [14,17,1,2,4,8,31], "3": [30,1,1,14,1,1,30],
  "4": [2,6,10,18,31,2,2], "5": [31,16,16,30,1,1,30],
  "6": [14,16,16,30,17,17,14], "7": [31,1,2,4,8,8,8],
  "8": [14,17,17,14,17,17,14], "9": [14,17,17,15,1,1,14],
  ":": [0,4,4,0,4,4,0],
};

function Elapsed({ recording }: { recording: Recording }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!recording.preview || recording.phase !== "listening") return;
    const timer = setInterval(() => setElapsed(s => (s + 1) % 120), 1000);
    return () => clearInterval(timer);
  }, [recording.preview, recording.phase]);
  const seconds = recording.preview ? elapsed : recording.seconds;
  const text = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  return (
    <time dateTime={`PT${seconds}S`} aria-label="Elapsed time">
      <span className="sr-only">{text}</span>
      <svg aria-hidden="true" viewBox="0 0 24 7" width="36" height="11" fill="currentColor">
        {Array.from(text, (digit, i) => digits[digit].map((row, y) =>
          Array.from({ length: 5 }, (_, x) => row & (16 >> x)
            ? <circle key={x} cx={i * 6 + x + 0.5} cy={y + 0.5} r=".41" /> : null)))}
      </svg>
    </time>
  );
}

export function DictationBar({ start, recording, state }: {
  start?: () => void; recording?: Recording; state?: string;
}) {
  const phase = recording?.phase;
  const processing = phase === "sending" || phase === "stopping";
  const animating = phase === "listening" || processing;
  const action = !recording ? "Dictate" : phase === "retry" ? "Retry"
    : phase === "ready" ? "Done" : "Stop and transcribe";
  return (
    <div className={s.dictation} data-active={!!recording || undefined}
      aria-label={recording ? (recording.preview ? "Dictation preview" : "Dictation") : undefined}
      role={recording ? "group" : undefined}>
      <Tooltip label={action}>
        <Button variant={recording ? "solid" : "outline"} aria-label={action}
          data-state={recording ? undefined : state} disabled={phase === "starting" || processing}
          onClick={recording ? recording.done : start}
          leading={<Icon name={recording ? "check" : "microphone"} size={16} />} />
      </Tooltip>
      {recording && <>
        <Tooltip label="Cancel dictation">
          <Button aria-label="Cancel dictation" variant="outline" onClick={recording.cancel}
            leading={<Icon name="x" size={16} />} />
        </Tooltip>
        <span role="status" className={animating ? s.processing : undefined}>
          {phase === "starting" ? "Opening microphone…"
            : processing ? "Transcribing…"
            : phase === "retry" ? "Clip ready to retry"
            : phase === "ready" ? "Recording stopped. Choose Done to transcribe it"
            : "Recording"}
        </span>
        {animating && <Waveform stream={recording.preview ? undefined : recording.stream}
          processing={processing} preview={!!recording.preview} />}
        <Elapsed recording={recording} />
      </>}
    </div>
  );
}
