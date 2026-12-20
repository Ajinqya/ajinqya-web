import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  accordionEasings, accordionLevels, accordionRanges, itemRanges, modes, navigationRecipes, navigationVariables,
  resizeColors, resizeRanges, resizeStyles, scrollColors, scrollRanges, sectionRanges,
} from "@/lib/workbench-foundations";
import { objectName } from "@/lib/icon-drawings";
import type { Theme } from "./appearance";
import { Accordion, AccordionGroup } from "./accordion";
import { ColorChoice, MetricFields, TextChoice } from "./component-fields";
import { Input } from "./input";
import { IconPicker } from "./icon-picker";
import { NavigationItem } from "./navigation-item";
import { ResizeHandle } from "./resize-handle";
import { ScrollArea } from "./scroll-area";
import { foundations, componentGroups } from "./system-navigation";
import { SectionNavigation } from "./section-navigation";
import { SingleSelect } from "./select";
import { Properties, PropertyGroups } from "./studio-properties";
import type { Destination } from "./system-navigation";
import { Tabs } from "./tabs";
import s from "./workspace.module.css";

function Samples({ theme, children }: { theme: Theme; children: ReactNode }) {
  return <div className={s.buttonModes + " " + s.navigationSamples}>
    {modes.map(mode => (
      <div key={mode} style={{ ...theme.pair[mode], ...navigationVariables(theme.changes) } as CSSProperties}>
        <small>{mode}</small>
        {children}
      </div>
    ))}
  </div>;
}

function Toggle({ label, value, change }: { label: string; value: boolean; change: (value: boolean) => void }) {
  return <label className={s.setting}>
    {label}
    <input type="checkbox" checked={value} onChange={event => change(event.target.checked)} />
  </label>;
}

export function AccordionEditor({ theme }: { theme: Theme }) {
  const { changes, stage } = theme;
  const { accordion } = navigationRecipes(changes);
  const [current, select] = useState<Destination>("Accordion");
  const [content, setContent] = useState("Typography, colors and spacing set the defaults for every component.");
  const [example, setExample] = useState("Navigation");
  const row = (name: Destination) => (
    <NavigationItem data-page={name} active={current === name} onClick={() => select(name)}>{name}</NavigationItem>
  );
  return <>
    <div className={s.buttonOptions}>
      <Tabs label="Accordion content" options={["Navigation", "Content", "Nested"]} value={example} change={setExample} />
    </div>
    {example === "Content" && <label className={s.setting}>
      Sample content
      <Input changes={changes} value={content} onChange={event => setContent(event.target.value)} />
    </label>}
    <Samples theme={theme}>
      <div className={s.accordionSample}>
        <AccordionGroup changes={changes} key={[example, accordion.section.expanded, accordion.section.exclusive,
          accordion.category.expanded, accordion.category.exclusive].join("-")}>
          <Accordion label="Foundations" preferred={example === "Content"}>
            {example === "Content" ? <p>{content}</p> :
              <>{row("Typography")}{row("Colors")}</>}
          </Accordion>
          <Accordion label="Components" preferred={example !== "Content"}>
            {example === "Content" ? <p>Choose a component to adjust its appearance and behavior.</p> : <>
              <Accordion label="Displaying data" preferred>
                {example === "Nested" ? <Accordion label="Disclosures">{row("Accordion")}</Accordion> : row("Accordion")}
                {row("KBD")}
              </Accordion>
              <Accordion label="Feedback" preferred={false}>{row("Toast")}</Accordion>
            </>}
          </Accordion>
        </AccordionGroup>
      </div>
    </Samples>
    <Properties>
      <PropertyGroups labels={["Level 1 · Section", "Level 2 · Category"]}>
        {(_, index) => {
          const level = accordionLevels[index];
          const r = accordion[level];
          const update = (patch: Partial<typeof r>) => stage({ ...changes,
            accordion: { ...changes.accordion, [level]: { ...changes.accordion?.[level], ...patch } },
          });
          return <>
            <TextChoice label="Text" text={r.text}
              edit={patch => update({ text: { ...r.text, ...patch } })} />
            {level === "category"
              ? <MetricFields ranges={accordionRanges.category} group="primary" values={accordion.category}
                  edit={(key, value) => update({ [key]: value })} />
              : <MetricFields ranges={accordionRanges.section} group="primary" values={accordion.section}
                  edit={(key, value) => update({ [key]: value })} />}
            <Toggle label="Show guide" value={r.guide} change={guide => update({ guide })} />
            <div className={s.setting}>
              Icon position
              <Tabs label="Icon position" options={["Start", "End"] as const} value={r.placement}
                change={placement => update({ placement })} />
            </div>
            <div className={s.tabIconChoices}>
              <IconPicker sides={["Disclosure"] as const} icons={{ Disclosure: r.glyph }}
                change={({ Disclosure }) => update({ glyph: Disclosure ? objectName(Disclosure) : null })} />
            </div>
            <Toggle label="Open by default" value={r.expanded} change={expanded => update({ expanded })} />
            <Toggle label="One open at a time" value={r.exclusive} change={exclusive => update({ exclusive })} />
            <div className={s.setting}>
              Easing
              <SingleSelect label="Easing" options={Object.keys(accordionEasings) as (keyof typeof accordionEasings)[]}
                value={r.easing} change={easing => update({ easing })} />
            </div>
            <MetricFields ranges={{ duration: accordionRanges[level].duration, blur: accordionRanges[level].blur }}
              values={r} edit={(key, value) => update({ [key]: value })} />
          </>;
        }}
      </PropertyGroups>
    </Properties>
  </>;
}

export function NavigationItemEditor({ theme }: { theme: Theme }) {
  const { changes, stage } = theme;
  const { navigationItem: r } = navigationRecipes(changes);
  const [current, select] = useState("Typography");
  const update = (patch: Partial<typeof r>) =>
    stage({ ...changes, navigationItem: { ...changes.navigationItem, ...patch } });
  return <>
    <Samples theme={theme}>
      <div className={s.accordionSample}>
        {["Typography", "Colors", "Space"].map(label => <NavigationItem key={label}
          active={current === label} onClick={() => select(label)}>{label}</NavigationItem>)}
      </div>
    </Samples>
    <Properties>
      <PropertyGroups labels={["Size & type"]}>
        {() => <>
          <TextChoice label="Text" text={r.text} edit={patch => update({ text: { ...r.text, ...patch } })} />
          <MetricFields ranges={itemRanges} values={r} edit={(key, value) => update({ [key]: value })} />
          <Toggle label="Show guide" value={r.guide} change={guide => update({ guide })} />
        </>}
      </PropertyGroups>
    </Properties>
  </>;
}

export function SectionNavigationEditor({ theme }: { theme: Theme }) {
  const { changes, stage } = theme;
  const { sectionNavigation: r } = navigationRecipes(changes);
  const [current, select] = useState<Destination>("Accordion");
  const update = (patch: Partial<typeof r>) =>
    stage({ ...changes, sectionNavigation: { ...changes.sectionNavigation, ...patch } });
  return <>
    <Samples theme={theme}>
      <SectionNavigation changes={changes} current={current} select={select} preview
        onWidthChange={width => update({ width })} />
    </Samples>
    <Properties>
      <PropertyGroups labels={["Layout"]}>
        {() => <MetricFields ranges={sectionRanges} values={r} edit={(key, value) => update({ [key]: value })} />}
      </PropertyGroups>
    </Properties>
  </>;
}

const previewStates = ["Live", "Hover", "Dragging"] as const;
type PreviewState = (typeof previewStates)[number];

function ResizeSample({ theme, edge, preview }: { theme: Theme; edge: "left" | "right"; preview: PreviewState }) {
  const id = useId();
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(192);
  const [max, setMax] = useState(320);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setMax(Math.max(80, Math.floor(entry.contentRect.width))));
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);
  return <div className={s.resizeSample} ref={frame}>
    <div className={s.resizePanel} id={id} style={{ width: Math.min(max, width), marginLeft: edge === "left" ? "auto" : 0 }}>
      {Math.min(max, width)}px
      <ResizeHandle label="Panel width" preview={preview} controls={id} edge={edge} width={width} min={80} max={max}
        settings={navigationRecipes(theme.changes).resizeHandle} onChange={setWidth} />
    </div>
  </div>;
}

export function ResizeHandleEditor({ theme }: { theme: Theme }) {
  const { changes, stage } = theme;
  const [preview, setPreview] = useState<PreviewState>("Live");
  const { resizeHandle: r } = navigationRecipes(changes);
  const update = (patch: Partial<typeof r>) =>
    stage({ ...changes, resizeHandle: { ...changes.resizeHandle, ...patch } });
  const [edge, setEdge] = useState<"Left" | "Right">("Right");
  return <>
    <div className={s.buttonOptions}>
      <Tabs label="Resize edge" options={["Left", "Right"] as const} value={edge} change={setEdge} />
      <Tabs label="Preview state" options={previewStates} value={preview} change={setPreview} />
    </div>
    <Samples theme={theme}><ResizeSample preview={preview} theme={theme} edge={edge === "Left" ? "left" : "right"} /></Samples>
    <Properties>
      <PropertyGroups labels={["Appearance", "Colors", "Interaction"]}>
        {group => {
          if (group === "Colors") return (["rest", "hover", "dragging"] as const).map(key =>
            <ColorChoice key={key} component="Resize handle" label={{ rest: "Rest", hover: "Hover", dragging: "Dragging" }[key]}
              options={resizeColors} current={r[key]} pair={theme.pair} edit={role => update({ [key]: role })} />);
          if (group === "Interaction") return <MetricFields ranges={{ target: resizeRanges.target, step: resizeRanges.step }}
            values={r} edit={(key, value) => update({ [key]: value })} />;
          return <>
            <div className={s.setting}>Style
              <Tabs label="Handle style" options={resizeStyles} value={r.appearance} change={appearance => update({ appearance })} />
            </div>
            <MetricFields ranges={{ thickness: resizeRanges.thickness }} values={r}
              edit={(_, thickness) => update({ thickness })} />
          </>;
        }}
      </PropertyGroups>
    </Properties>
  </>;
}

export function ScrollAreaEditor({ theme }: { theme: Theme }) {
  const { changes, stage } = theme;
  const { scrollArea: r } = navigationRecipes(changes);
  const update = (patch: Partial<typeof r>) =>
    stage({ ...changes, scrollArea: { ...changes.scrollArea, ...patch } });
  const [visible, show] = useState(true);
  const { thickness, inset, opacity, topFade, bottomFade, fadeStrength } = scrollRanges;
  return <>
    <div className={s.buttonOptions}>
      <Toggle label="Keep preview scrollbar visible" value={visible} change={show} />
    </div>
    <Samples theme={theme}>
      <ScrollArea className={s.scrollSample} thumb={visible ? "always" : "auto"} settings={r}>
        <ol>{[...foundations, ...Object.values(componentGroups).flat()].map(name =>
          <li key={name}>{name}</li>)}</ol>
      </ScrollArea>
    </Samples>
    <Properties>
      <PropertyGroups labels={["Scrollbar", "Gradient fades"]}>
        {group => group === "Scrollbar" ? <>
          <MetricFields ranges={{ thickness, inset, opacity }} values={r}
            labels={{ thickness: "Thickness", inset: "Edge inset" }}
            edit={(key, value) => update({ [key]: value })} />
          {(["color", "hover"] as const).map(key =>
            <ColorChoice key={key} component="Scroll area" label={key === "color" ? "Color" : "Hover"}
              options={scrollColors} current={r[key]} pair={theme.pair} edit={role => update({ [key]: role })} />)}
        </> : <MetricFields ranges={{ topFade, bottomFade, fadeStrength }} values={r}
          edit={(key, value) => update({ [key]: value })} />}
      </PropertyGroups>
    </Properties>
  </>;
}
