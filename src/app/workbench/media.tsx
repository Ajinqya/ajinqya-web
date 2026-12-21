import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { cloud, download, type Attachment } from "./store";
import { Tooltip } from "./controls";
import { Button } from "./button";
import type { Phase } from "./dictation";
import { CaptureActions } from "./capture-actions";
import s from "./workspace.module.css";

export function Preview({
  file,
  remove,
  expanded = false,
}: {
  file: Attachment | File;
  remove?: () => void;
  expanded?: boolean;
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
    <div className={s.preview} data-expanded={expanded || undefined}>
      {url && file.type.startsWith("image/") && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" />
      )}
      {expanded && url && file.type.startsWith("video/") && <video controls preload="metadata" src={url} />}
      {url && file.type.startsWith("audio/") && <audio controls src={url} />}
      <a href={url || undefined} download={file.name}>
        {file.name}
        {failed ? " · Unavailable" : ""}
      </a>
      {remove && (
        <Tooltip label="Remove attachment">
          <Button aria-label="Remove attachment" size="md" onClick={remove}
            leading={<Icon name="x" size={16} />} />
        </Tooltip>
      )}
    </div>
  );
}

function release(stream?: MediaStream) {
  stream?.getTracks().forEach((track) => track.stop());
}

const messages: Record<number, string> = {
  401: "Sign in again to dictate.",
  403: "Only the Workbench owner can dictate.",
  413: "This clip is too large. Try a shorter recording.",
  415: "This audio format isn’t supported.",
  422: "Couldn't make out what you said. Try recording again",
  429: "Groq’s transcription limit was reached. Retry later.",
  503: "Transcription isn’t configured on this server.",
};

function transcriptionError(code: unknown) {
  switch (code) {
    case "owner_timeout":
      return "Sign-in check timed out. Retry your clip.";
    case "owner_response":
    case "owner_invalid":
    case "owner_connection":
      return "Couldn’t verify your Workbench account. Retry your clip.";
    case "upload_connection":
      return "Workbench couldn’t read the upload. Retry your clip.";
    case "groq_key":
      return "Groq rejected the API key. Check the key in Vercel.";
    case "groq_access":
      return "Groq denied transcription access. Check the project permissions.";
    case "groq_timeout":
      return "Transcription took too long. Choose Retry to use the same recording";
    case "groq_connection":
      return "Workbench couldn’t connect to Groq. Retry your clip.";
    case "groq_response":
    case "groq_invalid":
      return "Groq couldn’t transcribe this clip. Retry later.";
    default:
      return "Couldn’t transcribe this clip.";
  }
}

export function Media({
  add,
  work,
  change,
  locked,
  active,
  setActive,
  insert,
  error,
  demo,
}: {
  add: (files: File[]) => void;
  work: boolean;
  change?: (work: boolean) => void;
  locked: boolean;
  active: boolean;
  setActive: (value: boolean) => void;
  error: (message: string) => void;
  insert: (text: string) => void;
  demo: boolean;
}) {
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
        signal: AbortSignal.any([signal, AbortSignal.timeout(50000)]),
      });
      if (!response.ok) {
        const details = await response.json().catch(() => null);
        if (signal.aborted) return;
        if (response.status === 429 || response.status >= 500)
          setPhase("retry");
        else cancel();
        error(messages[response.status] ?? transcriptionError(details?.error));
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
        "Stop and transcribe sends your audio to Groq. Workbench keeps only the text you save. Start recording?",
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
          ? "Allow microphone access for Workbench in your browser. If it’s already on, check your device settings"
          : "Couldn’t start recording. Check your microphone.",
      );
    }
  }

  return (
    <CaptureActions add={add} dictate={start} work={work} change={change} locked={locked}
      recording={active ? {
        phase, stream: recorder?.stream, seconds, cancel,
        done: () => clip ? void transcribe(clip) : recorder?.done(),
      } : undefined} />
  );
}
