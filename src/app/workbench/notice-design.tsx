import { Properties, PropertyGroups } from "./studio-properties";
import { useEffect, useEffectEvent, useState, type CSSProperties } from "react";
import {
  kbdColors, kbdDefaults, kbdRanges, modes, noticeVariables, sidebarVariables,
  toastChoices, toastColors, toastDefaults, toastRanges, type Role,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { Button } from "./button";
import { MetricFields, Range, TextChoice } from "./component-fields";
import { Kbd, searchShortcut, tooltipStyle } from "./controls";
import { Input } from "./input";
import { Menu } from "./menu";
import { Tabs } from "./tabs";
import { Icon } from "@/components/ui/icon";
import { hex } from "@/lib/design-studio";
import { ColorPicker } from "./color-picker";
import { SingleSelect } from "./select";
import { useToast, type Notice } from "./toast";
import s from "./workspace.module.css";

const labels = {
  padding: "Horizontal padding", height: "Minimum height", radius: "Corner radius", border: "Border width",
  paddingWithIcon: "Left padding with icon", detailGap: "Detail gap", vertical: "Vertical padding",
  end: "Right padding", gap: "Gap", width: "Maximum width",
  icon: "Icon size", shadow: "Opacity", duration: "Entrance", success: "Success duration", error: "Error duration",
  shadowX: "Horizontal offset", shadowY: "Vertical offset", spread: "Spread", blur: "Blur",
  progress: "Progress opacity", neutral: "Neutral duration", peek: "Visible edge", depthScale: "Scale step", glide: "Glide duration",
  offset: "Edge offset", exit: "Exit", distance: "Slide distance", limit: "Visible toasts", stackGap: "Stack gap",
};

export function KbdEditor({ theme }: { theme: Theme }) {
  const { changes, stage } = theme;
  const r = { ...kbdDefaults, ...changes.kbd };
  const update = (patch: typeof changes.kbd) => {
    const kbd = { ...changes.kbd, ...patch };
    if (!kbd.fill) delete kbd.fill;
    if (!kbd.borderColor) delete kbd.borderColor;
    if (!kbd.textColor) delete kbd.textColor;
    stage({ ...changes, kbd: Object.keys(kbd).length ? kbd : undefined });
  };
  const [keys, setKeys] = useState(searchShortcut);
  const sample = keys.trim() || searchShortcut;
  return (
    <div className={s.buttonEditor}>
      <div className={s.buttonPreview}>
        <div className={s.buttonModes + " " + s.controlSamples}>
          {modes.map(mode => (
            <div key={mode} style={{ ...theme.pair[mode], ...sidebarVariables(changes), ...noticeVariables(changes, theme.pair[mode], mode) } as CSSProperties}>
              <small>{mode}</small>
              <div className={s.kbdSamples}>
                <div className={s.keyRow}><Kbd>{sample}</Kbd><Kbd>Esc</Kbd><Kbd>↵</Kbd></div>
                <div className={s.searchSample}>
                  <Icon name="Search" size={16} />
                  Search
                  <Kbd>{sample}</Kbd>
                </div>
                <Menu changes={changes} style={{}} label={mode + " menu preview"} preview="Open" showTrigger={false}
                  actions={[
                    { label: "Search", shortcut: sample, run: () => {} },
                    { label: "Duplicate", shortcut: "⌘ D", run: () => {} },
                    { label: "Rename", shortcut: "↵", run: () => {} },
                  ]} />
                <span className={s.tooltip} style={tooltipStyle(changes)}>Search<Kbd>{sample}</Kbd></span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <Properties>
        <PropertyGroups labels={["Colors", "Size & type"]}>
          {panel => panel === "Colors" ? <>
            {(["fill", "borderColor", "textColor"] as const).map(key => {
              const label = { fill: "Fill color", borderColor: "Border color", textColor: "Text color" }[key];
              const fallback = key === "fill" ? "Transparent" : "Auto";
              return (
                <div className={s.setting} key={key}>
                  {label}
                  <div className={s.binding}>
                    <ColorPicker label={"KBD " + label} options={[fallback, ...kbdColors[key]]} family={kbdColors[key].family}
                      value={changes.kbd?.[key] ?? fallback}
                      swatch={role => role === "Transparent" || role === "Auto" ? undefined : theme.pair.light[`--${role}`]}
                      change={role => update({ [key]: role === fallback ? undefined : role })} />
                  </div>
                </div>
              );
            })}
          </> : <>
            <label className={s.setting}>
              Shortcut
              <Input changes={changes} value={keys} maxLength={16} onChange={e => setKeys(e.target.value)} />
            </label>
            <TextChoice label="Text" text={r.text} edit={patch => update({ text: { ...r.text, ...patch } })} />
            <MetricFields ranges={kbdRanges} values={r} edit={(key, value) => update({ [key]: value })} />
          </>}
        </PropertyGroups>
      </Properties>
    </div>
  );
}

type Recipe = typeof toastDefaults;
type ColorKey = keyof typeof toastColors;
type Tone = Notice["tone"];

const tones = ["error", "success", "neutral"] as const;

function ToastPreview({ theme, notice, samples, pinned, progress, scrub, burst, play }: {
  progress: number; scrub: (value: number) => void;
  theme: Theme; notice: Notice; samples: Record<Tone, Notice>; pinned: boolean; burst: boolean; play: (burst: boolean) => void;
}) {
  // Keep the tone being edited at the front after the burst.
  const [order] = useState(() => [...tones.filter(t => t !== notice.tone), notice.tone]);
  const { notify, toast, mirror, waiting } = useToast(theme.changes, {
    composer: true, initial: burst ? samples[order[0]] : notice, pinned: pinned ? { ...notice, progress } : undefined,
  });
  const send = useEffectEvent((tone: Tone) => notify(samples[tone].text, tone, { detail: samples[tone].detail }));
  useEffect(() => {
    if (!burst) return;
    const second = setTimeout(() => send(order[1]), 450);
    const third = setTimeout(() => send(order[2]), 900);
    return () => { clearTimeout(second); clearTimeout(third); };
  }, [burst, order]);
  const r = { ...toastDefaults, ...theme.changes.toast };
  return <>
    <div className={s.buttonModes}>
      {modes.map(mode => (
        <div key={mode} className={s.toastStage}
          style={{ ...theme.pair[mode], ...noticeVariables(theme.changes, theme.pair[mode], mode) } as CSSProperties}>
          <small>{mode}</small>
          <div>
            {r.position === "Automatic" && <div className={s.toastComposer}>Write a message…</div>}
            {mode === "light" ? toast : mirror}
          </div>
        </div>
      ))}
    </div>
    {pinned && r[`${notice.tone}Dismiss`] === "Auto hide" && (
      <div className={s.toastScrub}>
        <Range name="Preview progress" range={[0, 100, 1]} unit="%" value={progress} edit={scrub} />
      </div>
    )}
    <div className={s.toastDemoActions}>
      <Button variant="outline" onClick={() => play(false)}>{toast ? "Replay" : "Show toast"}</Button>
      <Button variant="outline" onClick={() => play(true)}>Show 3 toasts</Button>
      {!pinned && <Button onClick={() => notify(notice.text, notice.tone, { detail: notice.detail })}>Add toast</Button>}
      {waiting > 0 && <span>{waiting} waiting</span>}
    </div>
  </>;
}

function ToastColor({ theme, label, field, value, update }: {
  theme: Theme; label: string; field: ColorKey; value: Recipe[ColorKey]; update: (patch: Partial<Recipe>) => void;
}) {
  const swatch = (color: Recipe[ColorKey]) =>
    color.startsWith("#") ? color : theme.pair.light[`--${color as Role}`];
  return <div className={s.setting}>
    {label}
    <div className={s.toastPalette}>
      <ColorPicker label={"Toast " + label} value={value} options={toastColors[field]} swatch={swatch}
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
  const [details, setDetails] = useState({
    error: "Your draft is still here.", success: "Find it in Library.", neutral: "Changes will sync when you reconnect.",
  });
  const [lines, setLines] = useState("One line");
  const sample = (tone: Tone): Notice => ({
    tone, text: messages[tone], detail: lines === "Two lines" ? details[tone] : undefined,
  });
  const samples = { error: sample("error"), success: sample("success"), neutral: sample("neutral") };
  const [tone, setTone] = useState<Tone>("error");
  const [progress, setProgress] = useState(50);
  const [state, setState] = useState("Pinned");
  const [run, replay] = useState({ id: 0, burst: false });
  const play = (burst: boolean) => {
    if (burst) setState("Live");
    replay({ id: run.id + 1, burst });
  };
  const range = (key: keyof typeof toastRanges) => (
    <Range key={key} name={key === "padding" ? "Left padding without icon" : labels[key]} value={r[key]}
      range={toastRanges[key]} unit={["shadow", "depthScale", "progress"].includes(key) ? "%" : key === "limit" ? "" :
        ["success", "error", "neutral", "duration", "exit", "glide"].includes(key) ? "ms" : "px"}
      edit={v => update({ [key]: v })} />
  );
  const color = (field: ColorKey, label: string) =>
    <ToastColor field={field} theme={theme} value={r[field]} label={label} update={update} />;
  const choice = (key: Exclude<keyof typeof toastChoices, `${Tone}Icon`>, label: string) => (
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
          <Tabs label="Message layout" options={["One line", "Two lines"]} value={lines} change={setLines} />
          <Tabs label="Toast preview" options={["Pinned", "Live"]} value={state}
            change={v => { setState(v); play(false); }} />
        </div>
        <ToastPreview key={[tone, state, lines, run.id, r.behavior, r.motion, r.position].join("-")}
          theme={theme} notice={samples[tone]} samples={samples} pinned={state === "Pinned"}
          progress={progress} scrub={setProgress} burst={run.burst} play={play} />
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
                {color("progressColor", "Progress color")}
                {range("progress")}
              </>;
              case "Size & type": return <>
                <label className={s.setting}>
                  Message
                  <Input changes={changes} value={messages[tone]} maxLength={240}
                    onChange={e => setMessages({ ...messages, [tone]: e.target.value })} />
                </label>
                {lines === "Two lines" && <label className={s.setting}>
                  Detail
                  <Input changes={changes} value={details[tone]} maxLength={240}
                    onChange={e => setDetails({ ...details, [tone]: e.target.value })} />
                </label>}
                {lines === "Two lines" && range("detailGap")}
                <TextChoice label="Text" text={r.text} edit={patch => update({ text: { ...r.text, ...patch } })} />
                {range("width")}
                {range(r[iconKey] === "none" ? "padding" : "paddingWithIcon")}
                {(["end", "vertical", "gap", "icon", "radius"] as const).map(range)}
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
              case "Timing": return <>
                {tones.map(id => (
                  <div key={id}>
                    {choice(`${id}Dismiss`, id[0].toUpperCase() + id.slice(1))}
                    {r[`${id}Dismiss`] === "Auto hide" && range(id)}
                  </div>
                ))}
              </>;
              case "Multiple toasts": return <>
                {choice("behavior", "When another toast arrives")}
                <p>{{
                  Replace: "New messages replace timed toasts. Persistent toasts stay until dismissed.",
                  Queue: "Show one at a time, in order.",
                  Stack: "Show several together. The rest wait for an opening.",
                  Compact: "Layer older toasts behind the latest. Hover, focus or tap to expand.",
                }[r.behavior]}</p>
                {(r.behavior === "Stack" || r.behavior === "Compact") && <>
                  {range("limit")}{range("stackGap")}
                  {r.behavior === "Compact" && <>{range("peek")}{range("depthScale")}</>}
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
