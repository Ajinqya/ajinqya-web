import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Attachment01Icon,
  Mic01Icon,
  StopIcon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { download, type Attachment } from "./store";
import { Tooltip } from "./controls";
import { Button } from "./button";
import { speechSnapshot } from "./entry-views";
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

// Browser speech recognition can be prefixed and isn't available everywhere.
type Recognition = {
  lang: string;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onend: () => void;
};

export function Media({
  add,
  active,
  setActive,
  error,
  insert,
  preview,
}: {
  add: (files: File[]) => void;
  active: boolean;
  setActive: (value: boolean) => void;
  error: (message: string) => void;
  insert: (text: string) => void;
  preview: (text: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const current = useRef<Recognition | null>(null);
  const informed = useRef(false);
  const stopping = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      const session = current.current;
      current.current = null;
      if (stopping.current) clearTimeout(stopping.current);
      session?.abort();
    };
  }, []);

  function toggle() {
    if (current.current) {
      if (stopping.current) return;
      const session = current.current;
      // Some engines never deliver an end event after a manual stop.
      stopping.current = setTimeout(() => {
        session.onend();
        session.abort();
      }, 2500);
      try {
        session.stop();
      } catch {
        session.onend();
        session.abort();
      }
      return;
    }
    const fallback =
      /Mac/.test(navigator.platform) && !navigator.maxTouchPoints
        ? "Try Edit > Start Dictation on your Mac."
        : "Try your keyboard’s microphone.";
    const browser = window as Window & {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Speech) {
      error("This browser doesn’t support speech input. " + fallback);
      return;
    }
    if (
      !informed.current &&
      !confirm(
        "Your browser may send audio to its speech service. Workbench keeps only the text. Start dictation?",
      )
    )
      return;
    informed.current = true;
    preview("");
    try {
      const session = new Speech();
      current.current = session;
      session.lang = navigator.language || "en-IN";
      session.interimResults = true;
      let text = "";
      function finish(message?: string) {
        if (current.current !== session) return;
        if (stopping.current) clearTimeout(stopping.current);
        stopping.current = null;
        current.current = null;
        setActive(false);
        preview("");
        if (text) insert(text);
        if (message) error(message);
        else if (!text) error("No speech detected. " + fallback);
      }
      session.onresult = (event) => {
        if (current.current !== session) return;
        const snapshot = speechSnapshot(event.results);
        if (snapshot) text = snapshot;
        preview(text.slice(-120));
        if (
          event.results.length &&
          Array.from(event.results).every((r) => r.isFinal)
        )
          finish();
      };
      session.onerror = (event) => {
        if (current.current !== session) return;
        if (event.error === "not-allowed")
          finish(
            "Microphone access denied. Check browser and system permissions.",
          );
        else if (event.error === "audio-capture")
          finish("No microphone available. Check your input device.");
        else if (event.error === "no-speech" || stopping.current) finish();
        else finish("Browser speech service unavailable. " + fallback);
      };
      session.onend = () => finish();
      setActive(true);
      session.start();
    } catch {
      current.current = null;
      setActive(false);
      error("Dictation couldn’t start. " + fallback);
    }
  }
  const label = active ? "Stop dictation" : "Dictate";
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
          size="md"
          variant="outline"
          aria-label="Attach files or images"
          onClick={() => input.current?.click()}
          leading={<HugeiconsIcon icon={Attachment01Icon} />}
        />
      </Tooltip>
      <Tooltip label={label}>
        <Button
          size="md"
          variant="outline"
          aria-label={label}
          aria-pressed={active}
          onClick={toggle}
          leading={<HugeiconsIcon icon={active ? StopIcon : Mic01Icon} />}
        />
      </Tooltip>
    </>
  );
}
