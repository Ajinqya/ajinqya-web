import guides from "../../../packages/design/usage.json";
import { Accordion, AccordionGroup } from "./accordion";
import { UsageGuide } from "./usage-guide";
import { useMemo, useState, type CSSProperties } from "react";
import { copyPayload } from "@/lib/studio-decisions";
import { CopyDecisions, Properties, useProperties } from "./studio-properties";
import {
  scaleSettings, resolveDirection, variables,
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
import { defaultCurves, staticColors } from "@/lib/studio-colors";
import { StudioControls, type Tool } from "./studio-controls";
import { SpaceSpecimen } from "./studio-specimen";
import { CornerSpecimen } from "./studio-corners";
import type { ComponentName } from "./system-navigation";
import { ComponentEditor } from "./component-editor";
import { IconPlayground } from "./icon-playground";
import x from "./studio.module.css";
import { ScrollArea } from "./scroll-area";

export function DesignStudio({ theme, tool, component, draft, setDraft }: {
  draft: Direction; setDraft: (direction: Direction) => void;
  component?: ComponentName; theme: WorkbenchTheme; tool: Tool | "Components" | "Icons" | null }) {
  const { show: tune } = useProperties();
  const parent = theme.study?.parent ?? null;
  const reason = theme.study?.rationale ?? "";
  const isColor = tool === "Colors";
  const [bare, hideSurfaces] = useState(true);
  const [narrow, setNarrow] = useState(false);
  const [step, choose] = useState<Step>("md");
  const [copy, write] = useState("A voice of its own. 12:45");
  const [width, setWidth] = useState<"Full" | "Phone">("Full");
  const mode = "light";
  const { pair, issues, colors, blocked } = useMemo(() => resolveDirection(draft), [draft]);
  if (!tool) return null;
  // A dark specimen must not inherit the light workspace's black selection layer.
  const dark = { ...pair.dark, "--overlay-selected": pair.dark["--bg-neutral-strong"] };
  const editor: Theme = {
    ...theme, dark: false, changes: draft.changes, components: draft.changes,
    pair: { ...pair, dark },
    stage: changes => change({ ...draft, changes }),
  };
  if (tool === "Icons") return <IconPlayground theme={editor} />;

  const change = setDraft;
  function revision(): Revision {
    return { schema: 1, id: crypto.randomUUID(), parent, created: new Date().toISOString(),
      direction: { ...draft, scale: scaleSettings(draft), value: { ...draft.value, mode }, name: draft.name.trim() }, rationale: reason.trim() };
  }
  const type = typography(draft.changes.typography);
  const activeEditor = tool === "Components" ? component ?? "Button" : tool;
  const colorDecisions = colors && draft.colors && {
    schema: 1, section: "Colors", mode: "light", rationale: reason,
    staticColors,
    colors: { curves: defaultCurves, ...draft.colors, shades: colors.shades, inverted: colors.inverted,
      interactions: colors.interactions },
  };
  return (
    <ColorPickerSettings.Provider value={component === "Color Picker" ? {} : { edits: draft.changes.colorPicker, palette: pair.light }}>
    <AccordionGroup changes={draft.changes}>
    <div className={x.studio}>
      <header>
        <h1>{component ?? tool}</h1>
        {component && <p className={x.description}>{guides[component].use}</p>}
      </header>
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
      <div className={x.preview} data-phone={width === "Phone"}>
        {tool === "Typography" ? <div className={x.ladder} style={{ ...variables(draft, pair, mode, "cqi"), colorScheme: mode } as CSSProperties}>
          <small>{draft.name} · {draft.localFace ? draft.localFace + " / " : ""}{draft.changes.family ?? "Overused Grotesk"}</small>
          {steps.map(id => {
            const prefix = "--text-" + id + "-";
            const css = (key: string, fallback: string) => "var(" + prefix + key + ", " + fallback + ")";
            return <div key={id} data-active={step === id}>
              <Button size="sm" aria-label={"Edit text-" + id} aria-pressed={step === id}
                onClick={() => { choose(id); tune(); }}>text-{id}</Button>
              <span style={{ font: "var(--font-" + id + ")", color: "var(--" + (draft.styles?.[id]?.color ?? "text-neutral-normal") + ")",
                letterSpacing: css("tracking","normal"), wordSpacing: css("words","normal"),
                textAlign: css("align","start"), textTransform: css("casing","none"),
                textWrap: css("wrap","wrap"), fontVariantNumeric: css("numbers","normal"),
                fontOpticalSizing: css("optical","auto"), fontKerning: css("kerning","auto"),
                fontVariantLigatures: css("ligatures","normal"), textDecoration: css("decoration","none"),
              } as CSSProperties}>{copy || "Aa"}</span>
              <small>{type.size(id)} px{steps.indexOf(id) >= 4 && draft.narrow < 100 ? " max" : ""} · {draft.styles?.[id]?.leading ?? type.leading[type.line(id)]}
                {scaleSettings(draft).fixed.includes(id) && " · Fixed"}</small>
            </div>;
          })}
        </div> : (
          <SpaceSpecimen scope="candidate" direction={draft} vars={variables(draft, pair, mode, "cqi")} bare={bare}
            onWidth={setNarrow} />
        )}
      </div>
      </>}
      {component && <UsageGuide key={component} name={component} />}
      {(blocked || isColor) && issues.length > 0 && (
        <Accordion className={x.issues} defaultOpen={false} label={blocked ? issues[0] : issues.length + (issues.length === 1 ? " colour warning" : " colour warnings") + " · " + draft.name}>
          {!blocked && <small>These checks use the current component recipes. You can still edit the draft.</small>}
          <ScrollArea className={x.issueList}><ul>{issues.map((issue, i) => <li key={i}>{issue}</li>)}</ul></ScrollArea>
        </Accordion>
      )}
      {tool !== "Colors" && tool !== "Components" && <Properties>
          <StudioControls palette={pair.light} draft={draft} change={change}
            tab={tool} step={step} choose={choose} narrow={narrow} />
          {blocked && <small role="status">{issues[0]}</small>}
      </Properties>}
    </div>
    </AccordionGroup>
    </ColorPickerSettings.Provider>
  );
}
