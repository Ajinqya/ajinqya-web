import { useCallback, useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Attachment01Icon,
  Mic01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { cloud, download, type Attachment } from "./store";
import { Tooltip } from "./controls";
import { Button } from "./button";
import s from "./workspace.module.css";

export function Preview({
  file,
  remove,
}: {
  file: Attachment | File;
  remove?: () => void;
}) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let src = "";
    async function load() {
      try {
        const blob = file instanceof File ? file : await download(file);
        if (active) {
          src = URL.createObjectURL(blob);
          setUrl(src);
        }
      } catch {
        if (active) setFailed(true);
      }
    }
    void load();
    return () => {
      active = false;
      URL.revokeObjectURL(src);
    };
  }, [file]);
  return (
    <div className={s.preview}>
      {url && file.type.startsWith("image/") && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" />
      )}
      {url && file.type.startsWith("audio/") && <audio controls src={url} />}
      <a href={url || undefined} download={file.name}>
        {file.name}
        {failed ? " · Unavailable" : ""}
      </a>
      {remove && (
        <Tooltip label="Remove attachment">
          <button type="button" aria-label="Remove attachment" onClick={remove}>
            <HugeiconsIcon icon={Cancel01Icon} size={16} />
          </button>
        </Tooltip>
      )}
    </div>
  );
}

type Phase =
  "starting" | "listening" | "stopping" | "ready" | "sending" | "retry";

function Meter({ stream }: { stream: MediaStream }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !window.AudioContext) return;
    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    analyser.fftSize = 512;
    audio.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const levels = Array<number>(40).fill(2);
    ctx.fillStyle = getComputedStyle(ctx.canvas).color;
    const timer = setInterval(() => {
      analyser.getByteTimeDomainData(samples);
      let peak = 0;
      for (const sample of samples)
        peak = Math.max(peak, Math.abs(sample - 128));
      levels.shift();
      levels.push(Math.min(24, 2 + peak * 0.5));
      ctx.clearRect(0, 0, 160, 24);
      levels.forEach((h, i) => ctx.fillRect(i * 4, 12 - h / 2, 2, h));
    }, 80);
    return () => {
      clearInterval(timer);
      void audio.close();
    };
  }, [stream]);
  return <canvas ref={canvas} width={160} height={24} aria-hidden="true" />;
}

function release(stream?: MediaStream) {
  stream?.getTracks().forEach((track) => track.stop());
}

const messages: Record<number, string> = {
  401: "Sign in again to dictate.",
  403: "Only the Workbench owner can dictate.",
  413: "This clip is too large. Try a shorter recording.",
  415: "This audio format isn’t supported.",
  422: "No clear speech detected. Try again.",
  429: "Groq’s transcription limit was reached. Retry later.",
  503: "Transcription isn’t configured on this server.",
};

export function Media({
  add,
  active,
  setActive,
  insert,
  error,
  demo,
}: {
  add: (files: File[]) => void;
  active: boolean;
  setActive: (value: boolean) => void;
  error: (message: string) => void;
  insert: (text: string) => void;
  demo: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const informed = useRef(false);
  const current = useRef<AbortController | null>(null);
  const [phase, setPhase] = useState<Phase>("starting");
  const [seconds, setSeconds] = useState(0);
  const [recorder, setRecorder] = useState<{
    stream: MediaStream;
    done: () => void;
  }>();
  const [clip, setClip] = useState<Blob>();

  const cancel = useCallback(() => {
    current.current?.abort();
    current.current = null;
    setActive(false);
    setRecorder(undefined);
    setClip(undefined);
  }, [setActive]);

  useEffect(() => () => current.current?.abort(), []);
  useEffect(() => {
    if (!active) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") cancel();
    }
    function onHide() {
      if (document.hidden && !clip) cancel();
    }
    window.addEventListener("hashchange", cancel);
    document.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("hashchange", cancel);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [active, clip, cancel]);

  async function transcribe(audio: Blob) {
    const signal = current.current?.signal;
    if (!signal || signal.aborted) return;
    setPhase("sending");
    try {
      const auth = await cloud?.auth.getSession();
      const token = auth?.data.session?.access_token;
      if (signal.aborted) return;
      if (!token) {
        cancel();
        error(messages[401]);
        return;
      }
      const response = await fetch("/api/transcribe", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: audio,
        signal: AbortSignal.any([signal, AbortSignal.timeout(45000)]),
      });
      if (!response.ok) {
        if (signal.aborted) return;
        if (response.status === 429 || response.status >= 500)
          setPhase("retry");
        else cancel();
        error(messages[response.status] ?? "Couldn’t transcribe this clip.");
        return;
      }
      const { text } = await response.json();
      if (signal.aborted) return;
      cancel();
      insert(text);
    } catch {
      if (signal.aborted) return;
      setPhase("retry");
      error("Couldn’t reach transcription. Retry or discard the clip.");
    }
  }

  async function start() {
    if (current.current) return;
    if (demo || !cloud) return error("Sign in to Workbench to use dictation.");
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
      return error("Microphone recording isn’t supported in this browser.");
    const mimeType = [
      "audio/webm;codecs=opus",
      "audio/mp4",
      "audio/ogg;codecs=opus",
    ].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) return error(messages[415]);
    if (
      !informed.current &&
      !confirm(
        "Done sends your audio to Groq for transcription. Workbench keeps only the text you save. Start recording?",
      )
    )
      return;
    informed.current = true;
    const session = new AbortController();
    current.current = session;
    const { signal } = session;
    setActive(true);
    setPhase("starting");
    setSeconds(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (signal.aborted) return release(stream);
      signal.addEventListener("abort", () => release(stream), { once: true });
      const mic = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 64000,
      });
      const parts: Blob[] = [];
      let done = false;
      const started = performance.now();
      const timer = setInterval(() => {
        const elapsed = Math.floor((performance.now() - started) / 1000);
        setSeconds(Math.min(120, elapsed));
        if (elapsed >= 120 && mic.state === "recording") mic.stop();
      }, 250);
      signal.addEventListener(
        "abort",
        () => {
          clearInterval(timer);
          if (mic.state !== "inactive") mic.stop();
        },
        { once: true },
      );
      mic.ondataavailable = (event) => {
        if (!signal.aborted && event.data.size) parts.push(event.data);
      };
      mic.onerror = () => {
        if (signal.aborted) return;
        cancel();
        error("Recording was interrupted. Try again.");
      };
      mic.onstop = () => {
        clearInterval(timer);
        release(stream);
        if (signal.aborted) return;
        const audio = new Blob(parts, { type: mimeType });
        if (!audio.size || audio.size > 4000000) {
          cancel();
          return error(
            audio.size ? messages[413] : "No audio recorded. Try again.",
          );
        }
        setRecorder(undefined);
        setClip(audio);
        if (done) void transcribe(audio);
        else setPhase("ready");
      };
      mic.start();
      setPhase("listening");
      // Only an explicit Done can send audio. An interruption stops locally.
      setRecorder({
        stream,
        done: () => {
          done = true;
          setPhase("stopping");
          if (mic.state === "recording") mic.stop();
        },
      });
    } catch (reason) {
      if (signal.aborted) return;
      cancel();
      error(
        reason instanceof DOMException && reason.name === "NotAllowedError"
          ? "Microphone access denied. Check browser and system permissions."
          : "Couldn’t start recording. Check your microphone.",
      );
    }
  }

  if (active)
    return (
      <div className={s.dictation}>
        <Tooltip label="Cancel dictation">
          <Button
            aria-label="Cancel dictation"
            variant="outline"
            onClick={cancel}
            leading={<HugeiconsIcon icon={Cancel01Icon} />}
          />
        </Tooltip>
        <span role="status">
          {phase === "starting"
            ? "Opening microphone…"
            : phase === "sending"
              ? "Transcribing…"
              : phase === "retry"
                ? "Clip ready to retry"
                : phase === "ready"
                  ? "Recording stopped"
                  : phase === "stopping"
                    ? "Stopping…"
                    : "Recording"}
        </span>
        {phase === "listening" && recorder && (
          <Meter stream={recorder.stream} />
        )}
        <time>
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </time>
        <Button
          variant="solid"
          loading={phase === "sending"}
          disabled={phase === "starting" || phase === "stopping"}
          onClick={() => (clip ? void transcribe(clip) : recorder?.done())}
        >
          {phase === "retry" ? "Retry" : "Done"}
        </Button>
      </div>
    );

  return (
    <>
      <input
        hidden
        type="file"
        multiple
        ref={input}
        onChange={(e) => {
          add(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      <Tooltip label="Attach files or images">
        <Button
          variant="outline"
          aria-label="Attach files or images"
          onClick={() => input.current?.click()}
          leading={<HugeiconsIcon icon={Attachment01Icon} />}
        />
      </Tooltip>
      <Tooltip label="Dictate">
        <Button
          variant="outline"
          aria-label="Dictate"
          onClick={start}
          leading={<HugeiconsIcon icon={Mic01Icon} />}
        />
      </Tooltip>
    </>
  );
}
