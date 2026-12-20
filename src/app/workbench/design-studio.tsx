import { useMemo, useState, type CSSProperties } from "react";
import { copyPayload } from "@/lib/studio-decisions";
import { CopyDecisions, Properties, useProperties } from "./studio-properties";
import {
  cssExport, workbenchDirection, scaleSettings, resolveDirection, revisions, storageKey, variables,
  type Direction, type Revision,
} from "@/lib/design-studio";
import {
  steps, typography, type Step,
} from "@/lib/workbench-foundations";
import type { Theme, WorkbenchTheme } from "./appearance";
import { Button } from "./button";
import { Input } from "./input";
import { Tabs } from "./tabs";
import { ColorPickerSettings } from "./color-picker";
import { ColorEditor } from "./studio-graph";
import { colorCss, defaultColors, defaultCurves, interactionValues, staticColors } from "@/lib/studio-colors";
import { StudioControls, type Tool } from "./studio-controls";
import { SpaceSpecimen } from "./studio-specimen";
import { CornerSpecimen } from "./studio-corners";
import type { ComponentName } from "./system-navigation";
import { ComponentEditor } from "./component-editor";
import { IconPlayground } from "./icon-playground";
import x from "./studio.module.css";
import { ScrollArea } from "./scroll-area";

function library() {
  try {
    return revisions(localStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

function exportFile(name: string, data: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: "text/plain" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function DesignStudio({ theme, tool, component, draft, setDraft }: {
  draft: Direction; setDraft: (direction: Direction) => void;
  component?: ComponentName; theme: WorkbenchTheme; tool: Tool | "Components" | "Icons" | null }) {
  const { show: tune } = useProperties();
  const [saved, setSaved] = useState(library);
  const current = workbenchDirection;
  const isColor = tool === "Colors";
  const [baseline, pin] = useState<Direction | null>(null);
  const [parent, setParent] = useState<string | null>(theme.study?.parent ?? null);
  const [reason, setReason] = useState(theme.study?.rationale ?? "");
  const [notice, setNotice] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [epoch, reset] = useState(0);
  const [bare, hideSurfaces] = useState(true);
  const [narrow, setNarrow] = useState(false);
  const [step, choose] = useState<Step>("md");
  const [copy, write] = useState("A voice of its own. 12:45");
  const [width, setWidth] = useState<"Full" | "Phone">("Full");
  const mode = "light";
  const { pair, issues, colors, blocked } = useMemo(() => resolveDirection(draft), [draft]);
  const original = useMemo(() => baseline && resolveDirection(baseline), [baseline]);
  if (!tool) return null;
  // A dark specimen must not inherit the light workspace's black selection layer.
  const dark = { ...pair.dark, "--overlay-selected": pair.dark["--bg-neutral-strong"] };
  const editor: Theme = {
    ...theme, dark: false, changes: draft.changes, components: draft.changes,
    pair: { ...pair, dark },
    stage: changes => change({ ...draft, changes }),
  };
  if (tool === "Icons") return <IconPlayground theme={editor} />;

  function change(next: Direction) {
    setNotice(undefined);
    setDraft(next);
  }
  function load(next: Direction, version?: Revision) {
    change(next.colors ? next : { ...next, colors: defaultColors });
    pin(null);
    setParent(version?.id ?? null);
    setReason(version?.rationale ?? "");
    reset(n => n + 1);
  }
  function revision(): Revision {
    return { schema: 1, id: crypto.randomUUID(), parent, created: new Date().toISOString(),
      direction: { ...draft, scale: scaleSettings(draft), value: { ...draft.value, mode }, name: draft.name.trim() }, rationale: reason.trim() };
  }
  async function save() {
    if (saving || blocked || !draft.name.trim() || !saved) return;
    setSaving(true);
    try {
      const version = revision();
      function append() {
        const latest = library();
        if (!latest) throw Error();
        const json = JSON.stringify([version, ...latest]);
        const list = revisions(json);
        localStorage.setItem(storageKey, json);
        return list;
      }
      // Read the latest versions inside the lock, including saves from other tabs.
      const list = navigator.locks ? await navigator.locks.request(storageKey, append) : append();
      setSaved(list);
      setParent(version.id);
      setNotice("Version saved in this browser");
    } catch {
      setNotice("Couldn’t save this version. Export JSON to keep your changes");
    } finally {
      setSaving(false);
    }
  }
  function preview() {
    if (blocked) return;
    theme.tryDirection({
      direction: { ...draft, value: { ...draft.value, mode } },
      parent, rationale: reason,
    });
    location.hash = "";
  }
  const activeEditor = tool === "Components" ? component ?? "Button" : tool;
  const colorDecisions = colors && draft.colors && {
    schema: 1, section: "Colors", mode: "light", rationale: reason,
    staticColors,
    colors: { curves: defaultCurves, ...draft.colors, shades: colors.shades, inverted: colors.inverted,
      interactions: colors.interactions },
  };
  return (
    <ColorPickerSettings.Provider value={component === "Color Picker" ? {} : { edits: draft.changes.colorPicker, palette: pair.light }}>
    <div className={x.studio}>
      <h1>{component ?? tool}</h1>
      <CopyDecisions key={"copy-" + activeEditor} editor={activeEditor} read={(scope, changesOnly) => {
        if (!changesOnly && scope === "All") return { ...revision(), section: tool, component, mode, issues };
        if (!changesOnly && scope === "Colors") return { ...colorDecisions, issues };
        return copyPayload(draft, scope, changesOnly);
      }} />
      {tool === "Colors" ? (
        draft.colors && colors && <ColorEditor colors={draft.colors} resolved={colors} changes={draft.changes}
          change={next => change({ ...draft, colors: next })} />
      ) : tool === "Corners" ? (
        <CornerSpecimen draft={draft} vars={variables(draft, pair, mode)} />
      ) : tool === "Components" ? (
        <div style={variables(draft, pair, mode) as CSSProperties}>
          <ComponentEditor key={component} component={component ?? "Button"} theme={editor} draft={draft} change={change} />
        </div>
      ) : <>
      <div className={x.between}>
        {tool === "Typography" ? <div className={x.row}>
          <Input changes={theme.components} aria-label="Sample text" value={copy} placeholder="Sample text"
            onChange={e => write(e.target.value)} />
        </div> : (
          <Button size="sm" variant="outline" aria-pressed={bare} onClick={() => hideSurfaces(!bare)}>
            Spacing only
          </Button>
        )}
        <Tabs label="Preview width" options={["Full", "Phone"] as const} value={width} change={setWidth} />
      </div>
      {tool === "Space" && <small>
        Can you tell which rows belong to each heading without borders and fills?
      </small>}
      {baseline && <Button size="sm" onClick={() => pin(null)}>Stop comparing with {baseline.name}</Button>}
      <div className={x.canvases} data-single={!baseline}>
        {[
          ...(baseline && original ? [{ d: baseline, p: original.pair, scope: "baseline" as const }] : []),
          { d: draft, p: pair, scope: "candidate" as const },
        ].map(({ d, p, scope }) => {
          const type = typography(d.changes.typography);
          const vars = variables(d, p, mode, "cqi");
          return <div key={scope} className={x.preview} data-phone={width === "Phone"}>
            {tool === "Typography" ? <div className={x.ladder} style={{ ...vars, colorScheme: mode } as CSSProperties}>
              <small>{d.name} · {d.localFace ? d.localFace + " / " : ""}{d.changes.family ?? "Overused Grotesk"}</small>
              {steps.map(id => {
                const prefix = "--text-" + id + "-";
                const css = (key: string, fallback: string) => "var(" + prefix + key + ", " + fallback + ")";
                return <div key={id} data-active={step === id}>
                  <Button size="sm" aria-label={"Edit text-" + id} aria-pressed={step === id}
                    onClick={() => { choose(id); tune(); }}>text-{id}</Button>
                  <span style={{ font: "var(--font-" + id + ")", color: "var(--" + (d.styles?.[id]?.color ?? "text-neutral-normal") + ")",
                    letterSpacing: css("tracking","normal"), wordSpacing: css("words","normal"),
                    textAlign: css("align","start"), textTransform: css("casing","none"),
                    textWrap: css("wrap","wrap"), fontVariantNumeric: css("numbers","normal"),
                    fontOpticalSizing: css("optical","auto"), fontKerning: css("kerning","auto"),
                    fontVariantLigatures: css("ligatures","normal"), textDecoration: css("decoration","none"),
                  } as CSSProperties}>{copy || "Aa"}</span>
                  <small>{type.size(id)} px{steps.indexOf(id) >= 4 && d.narrow < 100 ? " max" : ""} · {d.styles?.[id]?.leading ?? type.leading[type.line(id)]}
                    {scaleSettings(d).fixed.includes(id) && " · Fixed"}</small>
                </div>;
              })}
            </div> : (
              <SpaceSpecimen scope={scope} direction={d} vars={vars} bare={bare}
                onWidth={scope === "candidate" ? setNarrow : undefined} />
            )}
          </div>;
        })}
      </div>
      </>}
      {(blocked || isColor) && issues.length > 0 && (
        <details className={x.issues}>
          <summary>{blocked ? issues[0] : issues.length + (issues.length === 1 ? " colour warning" : " colour warnings") + " · " + draft.name}</summary>
          {!blocked && <small>These checks use the current component recipes. You can save and preview the draft.</small>}
          <ScrollArea className={x.issueList}><ul>{issues.map((issue, i) => <li key={i}>{issue}</li>)}</ul></ScrollArea>
        </details>
      )}
      <details className={x.versions} key={tool}>
        <summary>Versions and export</summary>
        <section className={x.block}>
        <div className={x.between}>
          <h2>Versions</h2>
          <div className={x.row}>
            {draft !== current && <Button size="sm" onClick={() => load(current)}>Reset to Workbench</Button>}
            {!isColor && draft !== current && <Button size="sm" disabled={blocked} onClick={preview}>Try in Workbench</Button>}
            <Button size="sm" onClick={() => {
              const data = isColor && colors ? { ...colorDecisions,
                resolved: { ...colors.values, ...interactionValues(colors.interactions) } }
                : { ...revision(), resolved: { light: variables(draft, pair, "light"), dark: variables(draft, pair, "dark") } };
              exportFile(isColor ? "colors.json" : "workbench.json", JSON.stringify(data, null, 2));
            }}>Export JSON</Button>
            <Button size="sm" disabled={blocked} onClick={() => isColor && colors
              ? exportFile("colors.css", colorCss(colors)) : exportFile("workbench.css", cssExport(draft))}>Export CSS</Button>
          </div>
        </div>
        <div className={x.save}>
          <Input changes={theme.components} aria-label="Version name" maxLength={50} placeholder="Name this version"
            value={draft.name} onChange={e => change({ ...draft, name: e.target.value })} />
          <Input changes={theme.components} aria-label="Rationale" placeholder="Why keep this version?" maxLength={400}
            value={reason} onChange={e => { setReason(e.target.value); setNotice(undefined); }} />
          <Button variant="solid" disabled={saving || !saved || !draft.name.trim() || blocked} onClick={save}>Save version</Button>
        </div>
        <small role="status">{!saved ? "Can’t read saved versions. Your earlier data is intact." :
          notice ?? "Versions stay in this browser. Restoring a version only replaces this draft."}</small>
        {saved?.map((v, index) => isColor && !v.direction.colors ? null : (
          <div className={x.version} key={v.id}>
            <div>
              <strong>v{saved.length - index} · {v.direction.name}</strong>
              <small>{new Date(v.created).toLocaleString()} {v.parent && "· from v" + (saved.length - saved.findIndex(item => item.id === v.parent))}</small>
              {v.rationale && <p>{v.rationale}</p>}
            </div>
            <div className={x.row}>
              {(tool === "Typography" || tool === "Space") && <Button size="sm" onClick={() => pin(v.direction)}>Compare</Button>}
              <Button size="sm" variant="outline" onClick={() => load(v.direction, v)}>Restore</Button>
            </div>
          </div>
        ))}
      </section>
      </details>
      {tool !== "Colors" && tool !== "Components" && <Properties>
          <StudioControls key={epoch} palette={pair.light} draft={draft} change={change}
            tab={tool} step={step} choose={choose} narrow={narrow} />
          {blocked && <small role="status">{issues[0]}</small>}
      </Properties>}
    </div>
    </ColorPickerSettings.Provider>
  );
}
