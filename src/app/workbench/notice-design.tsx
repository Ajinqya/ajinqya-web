import { Properties, PropertyGroups } from "./studio-properties";
import { useCallback, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  kbdDefaults, kbdRanges, modes, toastDefaults, toastRanges,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { Button } from "./button";
import { Range, TextChoice } from "./component-fields";
import { Kbd, searchShortcut, tooltipStyle } from "./controls";
import { Input } from "./input";
import { Tabs } from "./tabs";
import { Toast, type Notice } from "./toast";
import s from "./workspace.module.css";

function Samples({ theme, children }: { theme: Theme; children: ReactNode }) {
  return (
    <div className={s.buttonModes + " " + s.controlSamples}>
      {modes.map(mode => (
        <div key={mode} style={theme.pair[mode] as CSSProperties}>
          <small>{mode}</small>
          <div className={s.toastSample}>{children}</div>
        </div>
      ))}
    </div>
  );
}

const labels = {
  padding: "Horizontal padding", height: "Minimum height", radius: "Corner radius", border: "Border width",
  vertical: "Vertical padding", end: "Right padding", gap: "Gap", width: "Maximum width",
  icon: "Icon size", shadow: "Shadow opacity", duration: "Entrance", success: "Success duration", error: "Error duration",
};

export function KbdEditor({ theme }: { theme: Theme }) {
  const { changes, stage } = theme;
  const r = { ...kbdDefaults, ...changes.kbd };
  const update = (patch: Partial<typeof r>) => stage({ ...changes, kbd: { ...changes.kbd, ...patch } });
  const [keys, setKeys] = useState(searchShortcut);
  const sample = keys.trim() || searchShortcut;
  return (
    <div className={s.buttonEditor}>
      <div className={s.buttonPreview}>
        <Samples theme={theme}>
          <Kbd>{sample}</Kbd>
          <span className={s.tooltip} style={tooltipStyle(changes)}>Search<Kbd>{sample}</Kbd></span>
        </Samples>
      </div>
      <Properties>
        <label className={s.setting}>
          Shortcut
          <Input changes={changes} value={keys} maxLength={16} onChange={e => setKeys(e.target.value)} />
        </label>
        <TextChoice label="Text" text={r.text} edit={patch => update({ text: { ...r.text, ...patch } })} />
        {(Object.keys(kbdRanges) as (keyof typeof kbdRanges)[]).map(key => (
          <Range key={key} name={labels[key]} value={r[key]} range={kbdRanges[key]} edit={v => update({ [key]: v })} />
        ))}
      </Properties>
    </div>
  );
}

function ToastSample({ theme, pinned, notice }: { theme: Theme; pinned: boolean; notice: Notice }) {
  const [visible, show] = useState(true);
  const dismiss = useCallback(() => show(false), []);
  return visible
    ? <Toast changes={theme.changes} notice={notice} pinned={pinned} dismiss={dismiss} />
    : <Button onClick={() => show(true)}>Show toast</Button>;
}

export function ToastEditor({ theme }: { theme: Theme }) {
  const { changes, stage } = theme;
  const r = { ...toastDefaults, ...changes.toast };
  const update = (patch: Partial<typeof r>) => stage({ ...changes, toast: { ...changes.toast, ...patch } });
  const [messages, setMessages] = useState({ error: "Sign in to Workbench to use dictation.", success: "Draft saved" });
  const [tone, setTone] = useState<Notice["tone"]>("error");
  const [state, setState] = useState("Pinned");
  const notice = useMemo(() => ({ tone, text: messages[tone] }), [messages, tone]);
  return (
    <div className={s.buttonEditor}>
      <div className={s.buttonPreview}>
        <div className={s.buttonOptions}>
          <Tabs label="Toast type" options={["Error", "Success"] as const} value={tone === "error" ? "Error" : "Success"}
            change={v => setTone(v === "Error" ? "error" : "success")} />
          <Tabs label="Toast preview" options={["Pinned", "Live"]} value={state} change={setState} />
        </div>
        <Samples theme={theme}>
          <ToastSample key={tone + state} theme={theme} pinned={state === "Pinned"}
            notice={notice} />
        </Samples>
      </div>
      <Properties>
        <PropertyGroups labels={["Size & type", "Timing"]}>
          {panel => panel === "Timing" ? (["duration", "success", "error"] as const).map(key => (
            <Range key={key} name={labels[key]} value={r[key]} range={toastRanges[key]} unit="ms"
              edit={v => update({ [key]: v })} />
          )) : <>
            <label className={s.setting}>
              Message
              <Input changes={changes} value={messages[tone]} maxLength={240}
                onChange={e => setMessages({ ...messages, [tone]: e.target.value })} />
            </label>
            <TextChoice label="Text" text={r.text} edit={patch => update({ text: { ...r.text, ...patch } })} />
            {(["width", "padding", "end", "vertical", "gap", "icon", "radius", "shadow"] as const).map(key => (
              <Range key={key} name={key === "padding" ? "Left padding" : labels[key]} value={r[key]}
                range={toastRanges[key]} unit={key === "shadow" ? "%" : "px"}
                edit={v => update({ [key]: v })} />
            ))}
          </>}
        </PropertyGroups>
      </Properties>
    </div>
  );
}
