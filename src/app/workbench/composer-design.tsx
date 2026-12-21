import { useEffect, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import { Properties, PropertyActions, PropertyGroup } from "./studio-properties";
import { cornerDefaults, spaceDefaults, spaceLimits, workbenchDirection, type Direction } from "@/lib/design-studio";
import {
  composer,
  composerParts,
  composerRole,
  selectionCss,
  composerChecks,
  composerInputFont,
  composerText,
  textFont,
  modes,
  type Changes,
  type ComposerPart,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { TextChoice, ColorChoice, MetricFields } from "./component-fields";
import { Button, ButtonRules } from "./button";
import { Editor } from "./editor";
import { Preview } from "./media";
import { CaptureActions } from "./capture-actions";
import { Tabs, TabRules } from "./tabs";
import { SingleSelect } from "./select";
import x from "./studio.module.css";
import s from "./workspace.module.css";

export function ComposerRules({
  changes,
  sample = false,
  scope,
}: {
  changes: Changes;
  sample?: boolean;
  scope?: "baseline" | "candidate";
}) {
  const ref = (part: ComposerPart) =>
    "var(--" + composerRole(part, changes) + ")";
  const root = "." + s.shell +
    (scope ? " [data-study=" + scope + "]" : " ." + (sample ? s.samples : s.bottom)) +
    " ." + s.compose;
  const input = composerInputFont(changes);
  const tools = textFont(
    changes.composerText?.controls ?? composerText.controls,
  );
  const control = root + " ." + s.toolbar + " button." + s.action;
  const send = (sample || scope ? root : ":is(" + root + ", ." + s.shell + " ." + s.writerBar + ")") + " ." + s.primary;
  return (
    <style>{`
    ${root} {background:${ref("background")};border-color:${ref("border")};color:${ref("input")}}
    ${root} :is(textarea,[contenteditable=true]) {font:${input};color:inherit}
    ${root} textarea::placeholder,${root} [contenteditable]::before {color:${ref("placeholder")};opacity:1}
    ${root} .${s.tools} {background:${ref("background")}}
    ${root} .${s.toolbar} {border-color:${ref("border")}}
    ${root} .${s.rich} a {color:var(--text-accent-normal)}
    ${root} .${s.rich} code {background:${ref("selection")}}
    ${control} {font:${tools};--glyph-color:${ref("controls")};background:transparent}
    ${control}[aria-pressed=true] {--glyph-color:${ref("active")};background:${selectionCss(changes.composer?.selection)}}
    ${control}:enabled:is(:hover,[data-state=Hover],:active,[data-state=Pressed]) {--glyph-color:${ref("active")}}
    ${control}:focus-visible {outline-color:${ref("focus")}}
    ${send} {--glyph-color:${ref("icon")};background:${ref("action")}}
    ${send}:focus-visible {outline:1px solid ${ref("focus")};outline-offset:2px}
  `}</style>
  );
}

type Props = { theme: Theme; draft: Direction; change: (draft: Direction) => void };

export function ComposerEditor({ theme, draft, change }: Props) {
  const { changes, pair } = theme;
  const [state, setState] = useState("Empty");
  const [narrow, setNarrow] = useState(false);
  return (
    <>
      <ComposerRules changes={changes} sample />
      <div className={x.row + " " + s.composerOptions}>
        <Tabs label="Composer width" options={["Wide", "Narrow"]}
          value={narrow ? "Narrow" : "Wide"} change={value => setNarrow(value === "Narrow")} />
        <SingleSelect<string>
          label="Preview state"
          options={["Empty", "Filled", "Hover", "Pressed", "Focus", "Listening", "Processing"]}
          value={state}
          change={setState}
        />
      </div>
      <div className={s.samples + " " + s.composerSamples} data-study="candidate" data-narrow={narrow}>
        <ButtonRules scope="candidate" changes={changes} />
        <TabRules scope="candidate" changes={changes} />
        {modes.map((mode) => {
          const checks = composerChecks(pair[mode], changes).filter(
            (c) => c.min === 4.5,
          );
          const weakest = checks.reduce((a, b) => (a.score < b.score ? a : b));
          return (
            <div key={mode}>
              <small title={weakest.name}>
                {mode} · {weakest.score.toFixed(2)}:1 min
              </small>
              <div
                className={s.compose}
                style={{ ...pair[mode], colorScheme: mode } as CSSProperties}
                data-state={state}
              >
                <ComposerPreview key={state} state={state} setState={setState} />
              </div>
            </div>
          );
        })}
      </div>
      <Properties>
        <ComposerControls theme={theme} draft={draft} change={change} setNarrow={setNarrow} />
      </Properties>
    </>
  );
}

function ComposerPreview({ state, setState }: { state: string; setState: (state: string) => void }) {
  const fixed = state === "Listening" || state === "Processing";
  const [work, setWork] = useState(false);
  const [text, setText] = useState(state === "Empty" || fixed ? "" : "Try a quieter type scale.");
  const [files, setFiles] = useState<File[]>([]);
  const [voice, setVoice] = useState<"Listening" | "Processing" | null>(null);
  const phase = fixed ? state : voice;
  useEffect(() => {
    if (voice !== "Processing") return;
    const timer = setTimeout(() => setVoice(null), 1200);
    return () => clearTimeout(timer);
  }, [voice]);
  const empty = !text.trim() && !files.length;
  return (
    <>
      <Editor autofocus={false} body={text} change={value => setText(value)} placeholder="Write a message…" />
      {files.map((file, i) => <Preview key={i} file={file}
        remove={() => setFiles(files.filter((_, j) => j !== i))} />)}
      <div className={s.tools} data-dictating={!!phase}>
        <CaptureActions add={batch => setFiles([...files, ...batch])}
          dictate={() => setVoice("Listening")} work={work} change={setWork} state={state}
          recording={phase ? {
            preview: true, phase: phase === "Listening" ? "listening" : "sending",
            cancel: () => fixed ? setState("Empty") : setVoice(null),
            done: () => fixed ? setState("Processing") : setVoice("Processing"),
          } : undefined} />
        <div className={s.submission} inert>
          {!phase && <Button data-state={state} aria-label="Open as page"
            leading={<Icon name="arrow-up-right" size={16} />} />}
          {!empty && !phase && <Button data-state={state} aria-label="Save draft"
            leading={<Icon name="clock" size={16} />} />}
          <Button aria-label="Send" variant="solid" className={s.primary} leading={<Icon name="arrow-up" size={16} />}
            data-state={state} disabled={empty || !!phase} />
        </div>
      </div>
    </>
  );
}

function ComposerControls({ theme, draft, change, setNarrow }: Props & { setNarrow: (n: boolean) => void }) {
  const { changes, stage, pair } = theme;
  const space = draft.space ?? spaceDefaults;
  const corners = draft.corners ?? cornerDefaults;
  const radius = corners.composer ?? ("unit" in space ? space.radius : 8);
  const initial = workbenchDirection;
  const layoutChanged = !("unit" in space) &&
    (space.inset !== spaceDefaults.inset || space.narrowInset !== spaceDefaults.narrowInset);
  const changed = layoutChanged || radius !== initial.corners?.composer ||
    JSON.stringify(changes.composer) !== JSON.stringify(initial.changes.composer) ||
    JSON.stringify(changes.composerText) !== JSON.stringify(initial.changes.composerText);
  return (
    <div className={s.propertyGroups}>
      <PropertyActions>
        {changed && <Button size="sm" onClick={() => change({
          ...draft,
          changes: { ...changes, composer: initial.changes.composer, composerText: initial.changes.composerText },
          space: "unit" in space ? space : { ...space, inset: spaceDefaults.inset, narrowInset: spaceDefaults.narrowInset },
          corners: { ...corners, composer: initial.corners?.composer },
        })}>Reset composer</Button>}
      </PropertyActions>
      <PropertyGroup label="Layout" defaultOpen>
        {"unit" in space ? <small>Switch to Workbench spacing in Space to edit padding.</small> :
          <MetricFields ranges={{ inset: spaceLimits.inset, narrowInset: spaceLimits.narrowInset }}
            labels={{ inset: "Wide padding" }} values={space} edit={(key, value) => {
              setNarrow(key === "narrowInset");
              change({ ...draft, space: { ...space, [key]: value } });
            }} />}
        <MetricFields ranges={{ radius: [0, 48, 1] }} values={{ radius }}
          edit={(_, composer) => change({ ...draft, corners: { ...corners, composer } })} />
      </PropertyGroup>
      <PropertyGroup label="Typography">
        {(["input", "controls"] as const).map((part) => {
          const text = changes.composerText?.[part] ?? composerText[part];
          return (
            <TextChoice
              key={part}
              label={composer[part][0]}
              text={text}
              legacy={
                part === "input" &&
                !!changes.type?.reading &&
                !changes.composerText?.input
              }
              edit={(patch) =>
                stage({
                  ...changes,
                  composerText: {
                    ...changes.composerText,
                    [part]: { ...text, ...patch },
                  },
                })
              }
            />
          );
        })}
      </PropertyGroup>
      <PropertyGroup label="Colors">
        {composerParts.map((part) => {
          const [label, options] = composer[part];
          return (
            <ColorChoice
              key={part}
              component="Composer"
              label={label}
              options={options}
              current={part === "selection" ? changes.composer?.selection ?? "overlay-selected" : composerRole(part, changes)}
              pair={pair}
              edit={(role) =>
                stage({
                  ...changes,
                  composer: { ...changes.composer, [part]: role },
                })
              }
            />
          );
        })}
      </PropertyGroup>
    </div>
  );
}
