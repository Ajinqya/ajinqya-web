import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Attachment01Icon,
  Mic01Icon,
  StopIcon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { download, type Attachment } from "./store";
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
      {remove && <button
        type="button"
        title="Remove attachment"
        aria-label="Remove attachment"
        onClick={remove}
      >
        <HugeiconsIcon icon={Cancel01Icon} size={16} />
      </button>}
    </div>
  );
}

export function Media({
  add,
  active,
  setActive,
  error,
}: {
  add: (files: File[]) => void;
  active: boolean;
  setActive: (value: boolean) => void;
  error: (message: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  async function toggle() {
    if (active) {
      recorder.current?.stop();
      return;
    }
    setActive(true);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const mic = new MediaRecorder(stream);
      recorder.current = mic;
      const chunks: Blob[] = [];
      mic.ondataavailable = (e) => chunks.push(e.data);
      mic.onstop = () => {
        mic.stream.getTracks().forEach((t) => t.stop());
        if (!mounted.current) return;
        const ext = mic.mimeType.includes("mp4")
          ? "m4a"
          : mic.mimeType.includes("ogg")
            ? "ogg"
            : "webm";
        const file = new File(
          chunks,
          "Voice " +
            new Date().toLocaleTimeString().replaceAll(":", "-") +
            "." +
            ext,
          { type: mic.mimeType.split(";")[0] },
        );
        if (file.size) add([file]);
        else error("Recording was empty.");
        recorder.current = null;
        setActive(false);
      };
      mic.start();
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      setActive(false);
      error("Microphone unavailable. Check browser permissions.");
    }
  }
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
      <button
        type="button"
        title="Attach files or images"
        aria-label="Attach files or images"
        onClick={() => input.current?.click()}
      >
        <HugeiconsIcon icon={Attachment01Icon} size={18} />
      </button>
      <button
        type="button"
        title={active ? "Stop recording" : "Record voice"}
        aria-label={active ? "Stop recording" : "Record voice"}
        aria-pressed={active}
        onClick={toggle}
      >
        <HugeiconsIcon icon={active ? StopIcon : Mic01Icon} size={18} />
        {active ? " Stop" : ""}
      </button>
    </>
  );
}
