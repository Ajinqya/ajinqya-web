import { useEffect, useState } from "react";
import { Button } from "./button";
import { Modal } from "./modal";
import { clearLuna, preference } from "./luna-client";
import d from "./daily.module.css";

export function useLunaSettings(owner: string | undefined, configured: boolean) {
  const [open, show] = useState(false);
  const [issue, report] = useState(false);
  const [choice, set] = useState(() => {
    try {
      return owner ? localStorage.getItem(preference(owner)) : null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    if (!owner) return;
    function sync(e: StorageEvent) {
      if (e.key === preference(owner!) || e.key === null) {
        set(e.newValue);
        if (e.newValue !== "on") clearLuna(owner!);
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [owner]);
  const enabled = (choice === "on" || choice === "all") && configured;
  const [includeAll, scope] = useState(choice === "all");
  function configure() {
    scope(choice === "all");
    show(true);
  }
  function choose(value: "on" | "off" | "all") {
    if (!owner) return;
    try {
      localStorage.setItem(preference(owner), value);
      if (value !== choice) clearLuna(owner);
      set(value);
      show(false);
      report(false);
    } catch {
      report(true);
    }
  }
  return {
    owner: enabled ? owner : undefined,
    all: enabled && choice === "all",
    invite: owner && configured && !choice ? configure : undefined,
    settings: owner ? configure : undefined,
    dialog: open && (
      <Modal title="GPT-6 Luna" close={() => show(false)}>
        <div className={d.lunaSettings}>
          <p>Choose what Workbench can send to OpenAI from this browser.</p>
          <label className={d.lunaScope}>
            <input type="checkbox" checked={includeAll} onChange={(e) => scope(e.target.checked)} />
            Include all saved text
          </label>
          <p>
            {includeAll
              ? "Includes Personal and Work thoughts, replies and notes with attachments. Search also includes to-dos, Taste and Profile text."
              : "Uses Personal text only. Workbench sorts thoughts automatically and can get it wrong."}
          </p>
          <ul>
            <li>
              Ask sends up to eight relevant matches and six recent exchanges to OpenAI when you ask a
              question.
            </li>
            <li>Home reviews up to eight thoughts for daily questions and suggested actions.</li>
            <li>Review to-dos checks the thought you open.</li>
            <li>
              Opening the past week uses up to 24 completed to-dos, their timing and your reflections.
            </li>
          </ul>
          <p>
            Files, drafts and archived entries stay out. API charges apply. You choose which to-dos to save.
          </p>
          {!configured && <p>Set OPENAI_API_KEY on the server and reload Workbench.</p>}
          {issue && <p role="alert">Allow browser storage to change this setting.</p>}
          <div className={d.end}>
            <Button size="lg" onClick={() => choose("off")}>
              {enabled ? "Turn off Luna" : "Keep it local"}
            </Button>
            <Button
              size="lg"
              variant="solid"
              disabled={!configured}
              onClick={() => choose(includeAll ? "all" : "on")}
            >
              {enabled ? "Save changes" : "Use Luna"}
            </Button>
          </div>
        </div>
      </Modal>
    ),
  };
}

export function LunaStatus({
  state,
  label,
}: {
  state: { pending: boolean; problem: string; retry: () => void };
  label: string;
}) {
  if (!state.pending && !state.problem) return null;
  return (
    <div className={d.line} role="status">
      <small>{state.problem || label}</small>
      {state.problem && (
        <Button size="lg" onClick={state.retry}>
          Try again
        </Button>
      )}
    </div>
  );
}
