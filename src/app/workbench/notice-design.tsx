import { Properties, PropertyGroups } from "./studio-properties";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  kbdDefaults, kbdRanges, modes, noticeVariables, toastChoices, toastColors, toastDefaults, toastRanges, type Role,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { Button } from "./button";
import { Range, TextChoice } from "./component-fields";
import { Kbd, searchShortcut, tooltipStyle } from "./controls";
import { Input } from "./input";
import { Tabs } from "./tabs";
import { Icon } from "@/components/ui/icon";
import { hex } from "@/lib/design-studio";
import { SingleSelect } from "./select";
import { useToast, type Notice } from "./toast";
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
  icon: "Icon size", shadow: "Opacity", duration: "Entrance", success: "Success duration", error: "Error duration",
  shadowX: "Horizontal offset", shadowY: "Vertical offset", spread: "Spread", blur: "Blur",
  neutral: "Neutral duration", peek: "Visible edge", glide: "Glide duration",
  offset: "Edge offset", exit: "Exit", distance: "Slide distance", limit: "Visible toasts", stackGap: "Stack gap",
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

type Recipe = typeof toastDefaults;
type ColorKey = keyof typeof toastColors;
type Tone = Notice["tone"];

function ToastPreview({ theme, notice, pinned, burst, play }: {
  theme: Theme; notice: Notice; pinned: boolean; burst: boolean; play: (burst: boolean) => void;
}) {
  const { notify, toast, mirror, waiting } = useToast(theme.changes, {
    composer: true, initial: notice, pinned: pinned ? notice : undefined,
  });
  useEffect(() => {
    if (!burst) return;
    const second = setTimeout(() => notify("Changes saved"), 450);
    const third = setTimeout(() => notify("Couldn't upload attachment", "error"), 900);
    return () => { clearTimeout(second); clearTimeout(third); };
  }, [burst, notify]);
  const r = { ...toastDefaults, ...theme.changes.toast };
  return <>
    <div className={s.buttonModes}>
      {modes.map(mode => (
        <div key={mode} className={s.toastStage}
          style={{ ...theme.pair[mode], ...noticeVariables(theme.changes, mode, theme.pair[mode]) } as CSSProperties}>
          <small>{mode}</small>
          <div>
            {r.position === "Automatic" && <div className={s.toastComposer}>Write a message…</div>}
            {mode === "light" ? toast : mirror}
          </div>
        </div>
      ))}
    </div>
    <div className={s.toastDemoActions}>
      <Button variant="outline" onClick={() => play(false)}>{toast ? "Replay" : "Show toast"}</Button>
      <Button variant="outline" onClick={() => play(true)}>Show 3 toasts</Button>
      {!pinned && <Button onClick={() => notify(notice.text, notice.tone)}>Add toast</Button>}
      {waiting > 0 && <span>{waiting} waiting</span>}
    </div>
  </>;
}

function ToastColor({ theme, label, field, value, update }: {
  theme: Theme; label: string; field: ColorKey; value: Recipe[ColorKey]; update: (patch: Partial<Recipe>) => void;
}) {
  const options: readonly Recipe[ColorKey][] = value.startsWith("#") ? [value, ...toastColors[field]] : toastColors[field];
  const swatch = (choice: Recipe[ColorKey]) => choice.startsWith("#") ? choice :
    theme.pair.light[`--${choice as Role}`];
  return <div className={s.setting}>
    {label}
    <div className={s.toastPalette}>
      <SingleSelect label={"Toast " + label} value={value} options={options} swatch={swatch}
        change={color => update({ [field]: color })} />
      <input type="color" aria-label={"Custom " + label.toLowerCase()}
        value={hex(swatch(value)).slice(0, 7)} onChange={event => update({ [field]: event.target.value })} />
    </div>
  </div>;
}

export function ToastEditor({ theme }: { theme: Theme }) {
  const { changes, stage } = theme;
  const r = { ...toastDefaults, ...changes.toast };
  const update = (patch: Partial<Recipe>) => stage({ ...changes, toast: { ...changes.toast, ...patch } });
  const [messages, setMessages] = useState({ error: "Sign in to Workbench to use dictation.", success: "Draft saved", neutral: "Working offline" });
  const [tone, setTone] = useState<Tone>("error");
  const [state, setState] = useState("Pinned");
  const [run, replay] = useState({ id: 0, burst: false });
  const play = (burst: boolean) => {
    if (burst) setState("Live");
    replay({ id: run.id + 1, burst });
  };
  const range = (key: keyof typeof toastRanges) => (
    <Range key={key} name={key === "padding" ? "Left padding" : labels[key]} value={r[key]}
      range={toastRanges[key]} unit={key === "shadow" ? "%" : key === "limit" ? "" :
        ["success", "error", "neutral", "duration", "exit", "glide"].includes(key) ? "ms" : "px"}
      edit={v => update({ [key]: v })} />
  );
  const color = (field: ColorKey, label: string) =>
    <ToastColor field={field} theme={theme} value={r[field]} label={label} update={update} />;
  const choice = (key: "position" | "motion" | "easing" | "behavior", label: string) => (
    <div className={s.setting}>
      {label}
      <SingleSelect label={label} value={r[key]} options={toastChoices[key]}
        change={value => update({ [key]: value })} />
    </div>
  );
  const iconKey = `${tone}Icon` as const;
  const type = tone === "error" ? "Error" : tone === "success" ? "Success" : "Neutral";
  return (
    <div className={s.buttonEditor}>
      <div className={s.buttonPreview}>
        <div className={s.buttonOptions}>
          <Tabs label="Toast type" options={["Error", "Success", "Neutral"] as const} value={type}
            change={v => { setTone(v.toLowerCase() as Tone); play(false); }} />
          <Tabs label="Toast preview" options={["Pinned", "Live"]} value={state}
            change={v => { setState(v); play(false); }} />
        </div>
        <ToastPreview key={[tone, state, run.id, r.behavior, r.motion, r.position].join("-")}
          theme={theme} notice={{ tone, text: messages[tone] }} pinned={state === "Pinned"}
          burst={run.burst} play={play} />
      </div>
      <Properties>
        <PropertyGroups labels={["Icon & colors", "Size & type", "Shadow", "Placement", "Motion", "Timing", "Multiple toasts"]}>
          {panel => {
            switch (panel) {
              case "Icon & colors": return <>
                <div className={s.setting}>{type} icon
                  <div className={s.toastIcons}>
                    {toastChoices[iconKey].map(icon => {
                      const title = icon.replaceAll("-", " ");
                      return <Button key={icon} size="sm" aria-label={title} title={title}
                        aria-pressed={r[iconKey] === icon} onClick={() => update({ [iconKey]: icon })}
                        leading={icon === "none" ? undefined : <Icon name={icon} size={16} />}>
                        {icon === "none" ? "None" : null}
                      </Button>;
                    })}
                  </div>
                </div>
                {color(`${tone}IconColor`, "Icon color")}
                {color(`${tone}Background`, "Background")}
                {color(`${tone}Border`, "Border")}
                {color(`${tone}Text`, "Text color")}
              </>;
              case "Size & type": return <>
                <label className={s.setting}>
                  Message
                  <Input changes={changes} value={messages[tone]} maxLength={240}
                    onChange={e => setMessages({ ...messages, [tone]: e.target.value })} />
                </label>
                <TextChoice label="Text" text={r.text} edit={patch => update({ text: { ...r.text, ...patch } })} />
                {(["width", "padding", "end", "vertical", "gap", "icon", "radius"] as const).map(range)}
              </>;
              case "Shadow": return <>
                {color("shadowColor", "Shadow color")}
                {(["shadow", "shadowX", "shadowY", "blur", "spread"] as const).map(range)}
              </>;
              case "Placement": return <>
                {choice("position", "Position")}
                {r.position === "Automatic" && <p>Above the composer, or at the top when there’s no composer.</p>}
                {range("offset")}
              </>;
              case "Motion": return <>
                {choice("motion", "Animation")}
                {r.motion !== "None" && <>
                  {choice("easing", "Easing")}
                  {r.motion === "Slide" && range("distance")}
                  {range("duration")}{range("exit")}
                </>}
              </>;
              case "Timing": return <>{range("success")}{range("error")}{range("neutral")}</>;
              case "Multiple toasts": return <>
                {choice("behavior", "When another toast arrives")}
                <p>{{
                  Replace: "Only the newest toast stays visible.",
                  Queue: "Show one at a time, in order.",
                  Stack: "Show several together. The rest wait for an opening.",
                  Compact: "Layer older toasts behind the latest. Hover, focus or tap to expand.",
                }[r.behavior]}</p>
                {(r.behavior === "Stack" || r.behavior === "Compact") && <>
                  {range("limit")}{range("stackGap")}
                  {r.behavior === "Compact" && range("peek")}
                  {r.motion !== "None" && range("glide")}
                </>}
              </>;
            }
          }}
        </PropertyGroups>
      </Properties>
    </div>
  );
}
