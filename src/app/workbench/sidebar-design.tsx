import { useState, type CSSProperties } from "react";
import { WorkbenchIcon } from "@/components/ui/workbench-icon";
import {
  assignment,
  modes,
  parts,
  sidebar,
  sidebarChecks,
  sidebarText,
  textFont,
  type ComponentText,
  type Changes,
  type Part,
  type Role,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { TextChoice, ColorChoice } from "./component-fields";
import { Tabs } from "./tabs";
import s from "./workspace.module.css";

// Write semantic references directly into selectors shared by the real and sample rows.
// Property names and role names come exclusively from the component contract.
export function SidebarRules({
  changes,
  sample = false,
}: {
  changes: Changes;
  sample?: boolean;
}) {
  const ref = (part: Part) => {
    const allowed: readonly Role[] = sidebar[part][1];
    const choice = assignment(part, changes);
    return "var(--" + (allowed.includes(choice) ? choice : allowed[0]) + ")";
  };
  const root = "." + s.shell + " ." + (sample ? s.example : s.side);
  const row = root + " :is(button,a):not([hidden])";
  const title = textFont(changes.sidebarText?.title ?? sidebarText.title);
  const rows = textFont(changes.sidebarText?.rows ?? sidebarText.rows);
  return (
    <style>{`
    ${root} {background:${ref("background")};border-color:${ref("divider")};color:${ref("title")}}
    ${root} strong {font:${title}}
    ${row} {font:${changes.type?.nav && !changes.sidebarText?.rows ? "var(--type-nav)" : rows}}
    ${row} {color:${ref("label")};background:transparent}
    ${row} small {color:${ref("count")}}
    ${row}[aria-current] {background:${ref("selection")}}
    ${row}:is([aria-current],:hover,:active,[data-state=hover],[data-state=pressed]):not(:disabled) {color:${ref("active")}}
    ${row}:is([aria-current],:hover,:active,[data-state=hover],[data-state=pressed]):not(:disabled) small {color:inherit}
    ${row}:is(:focus-visible,[data-state=focus]) {outline:1px solid ${ref("focus")};outline-offset:-1px}
  `}</style>
  );
}

export function SidebarEditor({ theme }: { theme: Theme }) {
  const { changes, pair, stage } = theme;
  const [state, setState] = useState("Rest");
  return (
    <>
      <SidebarRules changes={changes} sample />
      <div className={s.setting}>
        <h2>Sidebar</h2>
        <Tabs
          label="Sidebar state"
          options={["Rest", "Hover", "Pressed", "Focus"]}
          value={state}
          change={setState}
        />
      </div>
      <div className={s.samples}>
        {modes.map((mode) => {
          const checks = sidebarChecks(pair[mode], changes).filter(
            (c) => c.min === 4.5,
          );
          const weakest = checks.reduce((a, b) => (a.score < b.score ? a : b));
          return (
            <div key={mode}>
              <small title={weakest.name}>
                {mode} · {weakest.score.toFixed(2)}:1 min
              </small>
              <div className={s.example} style={pair[mode] as CSSProperties}>
                <strong>Workbench</strong>
                {(["Home", "Captures", "Notes"] as const).map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    tabIndex={-1}
                    aria-current={i === 1 ? "page" : undefined}
                    data-state={
                      state === "Rest" || i === 2
                        ? undefined
                        : state.toLowerCase()
                    }
                  >
                    <WorkbenchIcon name={name} />
                    {name}
                    {i > 0 && <small>{i === 1 ? 6 : 3}</small>}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <h2>Typography</h2>
      {(["title", "rows"] as const).map((part) => {
        const text = changes.sidebarText?.[part] ?? sidebarText[part];
        const label = part === "title" ? "Title" : "Rows";
        const edit = (patch: Partial<ComponentText>) =>
          stage({
            ...changes,
            sidebarText: {
              ...changes.sidebarText,
              [part]: { ...text, ...patch },
            },
          });
        const legacy =
          part === "rows" && changes.type?.nav && !changes.sidebarText?.rows;
        return (
          <TextChoice
            key={part}
            label={label}
            text={text}
            legacy={!!legacy}
            edit={edit}
          />
        );
      })}
      <h2 className={s.colorsTitle}>Colors</h2>
      {parts.map((part) => {
        const [label, options] = sidebar[part];
        const current = assignment(part, changes);
        return (
          <ColorChoice
            key={part}
            component="Sidebar"
            label={label}
            options={options}
            current={current}
            pair={pair}
            edit={(role) =>
              stage({
                ...changes,
                sidebar: { ...changes.sidebar, [part]: role },
              })
            }
          />
        );
      })}
    </>
  );
}
