import { useState, type CSSProperties } from "react";
import { HugeiconsIcon as Icon } from "@hugeicons/react";
import {
  ArrowUp02Icon,
  Attachment01Icon,
  Clock01Icon,
  Mic01Icon,
  PencilEdit02Icon,
  TextBoldIcon,
  TextItalicIcon,
  TextUnderlineIcon,
} from "@hugeicons/core-free-icons";
import {
  composer,
  composerParts,
  composerRole,
  composerChecks,
  composerText,
  textFont,
  modes,
  type Changes,
  type ComposerPart,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { TextChoice, ColorChoice } from "./component-fields";
import { Button } from "./button";
import { Tabs } from "./tabs";
import s from "./workspace.module.css";

export function ComposerRules({
  changes,
  sample = false,
}: {
  changes: Changes;
  sample?: boolean;
}) {
  const ref = (part: ComposerPart) =>
    "var(--" + composerRole(part, changes) + ")";
  const root =
    "." + s.shell + " ." + (sample ? s.samples : s.bottom) + " ." + s.compose;
  const input =
    changes.type?.reading && !changes.composerText?.input
      ? "var(--type-reading)"
      : textFont(changes.composerText?.input ?? composerText.input);
  const tools = textFont(
    changes.composerText?.controls ?? composerText.controls,
  );
  const control =
    root + " :is(button,select):not(." + s.primary + ",." + s.action + ")";
  const send = root + " ." + s.primary;
  return (
    <style>{`
    ${root} {background:${ref("background")};border-color:${ref("border")};color:${ref("input")}}
    ${root}:is(:focus-within,[data-state=Focus]) {border-color:${ref("focus")}}
    ${root} :is(textarea,[contenteditable]) {font:${input};color:inherit}
    ${root} textarea::placeholder,${root} [contenteditable]::before {color:${ref("placeholder")};opacity:1}
    ${root} .${s.tools} {background:${ref("background")}}
    ${root} .${s.toolbar} {border-color:${ref("border")}}
    ${root} .${s.rich} a {color:${ref("focus")}}
    ${root} .${s.rich} code {background:${ref("selection")}}
    ${root} .${s.tools} select {border:0;padding-block:0}
    ${control} {font:${tools};color:${ref("controls")};background:transparent;border-radius:5px}
    ${control}[aria-pressed=true] {color:${ref("active")};background:${ref("selection")}}
    ${control}:enabled:is(:hover,[data-state=Hover],:active,[data-state=Pressed]) {color:${ref("active")}}
    ${control}:focus-visible {outline-color:${ref("focus")}}
    ${send} {color:${ref("icon")};background:${ref("action")}}
    ${send}:focus-visible {outline:1px solid ${ref("focus")};outline-offset:2px}
  `}</style>
  );
}

export function ComposerEditor({ theme }: { theme: Theme }) {
  const { changes, stage, pair } = theme;
  const [state, setState] = useState("Empty");
  const [note, setNote] = useState(false);
  const empty = state === "Empty";
  return (
    <>
      <ComposerRules changes={changes} sample />
      <div className={s.setting}>
        <Tabs
          label="Composer mode"
          options={["Capture", "Note"]}
          value={note ? "Note" : "Capture"}
          change={(mode) => setNote(mode === "Note")}
        />
        <Tabs
          label="Preview state"
          options={["Empty", "Filled", "Hover", "Pressed", "Focus"]}
          value={state}
          change={setState}
        />
      </div>
      <div className={s.samples + " " + s.composerSamples}>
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
                inert
                className={s.compose}
                style={{ ...pair[mode], colorScheme: mode } as CSSProperties}
                data-state={state}
              >
                {note && (
                  <div className={s.toolbar}>
                    {[TextBoldIcon, TextItalicIcon, TextUnderlineIcon].map(
                      (icon, i) => (
                        <button
                          key={i}
                          aria-pressed={i === 0}
                          data-state={i === 0 ? state : undefined}
                        >
                          <Icon icon={icon} />
                        </button>
                      ),
                    )}
                  </div>
                )}
                <textarea
                  readOnly
                  rows={2}
                  placeholder={note ? "Start a note…" : "What’s on your mind?"}
                  value={empty ? "" : "Try a quieter type scale."}
                />
                <div className={s.tools}>
                  {!note && (
                    <Button
                      size="sm"
                      data-state={state}
                      leading={<Icon icon={PencilEdit02Icon} />}
                    >
                      Note
                    </Button>
                  )}
                  <select>
                    <option>Personal</option>
                  </select>
                  <button data-state={state}>
                    <Icon icon={Attachment01Icon} />
                  </button>
                  <button>
                    <Icon icon={Mic01Icon} />
                  </button>
                  <i />
                  {note && (
                    <Button
                      size="sm"
                      data-state={state}
                      disabled={empty}
                      leading={<Icon icon={Clock01Icon} />}
                    >
                      Save draft
                    </Button>
                  )}
                  <button
                    className={s.primary}
                    data-state={state}
                    disabled={empty}
                  >
                    <Icon icon={ArrowUp02Icon} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <h2>Typography</h2>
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
      <h2 className={s.colorsTitle}>Colors</h2>
      {composerParts.map((part) => {
        const [label, options] = composer[part];
        return (
          <ColorChoice
            key={part}
            component="Composer"
            label={label}
            options={options}
            current={composerRole(part, changes)}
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
    </>
  );
}
