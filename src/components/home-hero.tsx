"use client";

import { useCallback, useRef, useEffect, useState } from "react";
import { LabControls } from "./lab-controls";
import { Pulldown } from "./pulldown";
import { SoftwareStudy } from "./software-study";
import { Guitar } from "./guitar";
import { HomeController } from "./home-controller";
import { HomeIntro, IntroEditor, introDefaults, makeIntro, KeyboardStudy } from "./home-intro";
import { Icon } from "./ui/icon";
import styles from "./homepage.module.css";

const sequence = ["Guitar", "Camera", "Books", "PS5", "Pulldown", "Layers", "Cursor", "Keyboard"] as const;
const drawings = ["Rotate", ...sequence] as const;
const previousStories = {
  Layers: "One screen first.\nThen a system.",
  Guitar: "Four bars.\nOn repeat.",
  Cursor: "Just one more\npixel.",
  Keyboard: "What if we built\nit for fun?",
};
const oldTitles = {
  Books: "What are you\nreading?",
  PS5: "One more game\nbefore bed?",
  Guitar: "I’ve had this guitar\nfor nine years.",
  Camera: "This was my\nfirst camera.",
  Pulldown: "My favourite part\nof back day.",
  Layers: "Do we actually\nneed this rule?",
  Cursor: "I ended up drawing\nmy own icons.",
  Keyboard: "I made this site\nfor fun.",
};
const introductionTitle = "Hey, I’m Ajinkya.\nHere’s what I’m into.";
const stories: Partial<typeof oldTitles> = {};
const labels = {
  Books: "Reading", PS5: "Gaming", Guitar: "Music", Camera: "Photography",
  Pulldown: "Training", Layers: "Design systems", Cursor: "Drawing icons", Keyboard: "Side projects",
};
const oldDescriptions = {
  Books: "I love reading, but lately I’ve spent more time deciding what to read next than actually reading. What’s the last book you couldn’t put down?",
  PS5: "I wanted to show the last game I played on my PS5 here. So I hooked it up to Discord and built a little tracker for this site.",
  Guitar: "Hey, I’m Ajinkya. I play guitar and sing a little. Sometimes I’ll listen to the same bit of a song over and over just to figure out how to play it.",
  Camera: "I got into photography with a Nikon D3100. I still like taking photos, so I drew my first camera for this page. The shutter works, too.",
  Pulldown: "I track my workouts in Hevy. Lat pulldowns are my favourite, so I put one here. The stack is set to my best so far, 70 kg.",
  Layers: "I lead design at Clueso. I usually try a design decision on a second screen before I make it a rule. This site has a lab where I try things out.",
  Cursor: "I like drawing icons. Sometimes I spend longer on a single curve than I do on the rest of the icon. I wrote about how we shaped the Clueso brand.",
  Keyboard: "I wanted a place to build things without having to explain why they needed to exist. That’s pretty much how this site started.",
};
const descriptions = {
  Books: "Lately I’ve spent more time deciding what to read than actually reading. What’s the last book you couldn’t put down?",
  PS5: "I play on my PS5 to switch off. Then I got curious about showing my last game here and ended up building a tracker with Discord.",
  Guitar: "I’ve played the same guitar for nine years. I still rewind the same few seconds of a song over and over until I can play it by ear.",
  Camera: "I got into photography with a Nikon D3100. When I drew it for this page, I couldn’t resist making the shutter work.",
  Pulldown: "I log my workouts in Hevy. Lat pulldowns are my favourite, and 70 kg is my best so far. Your turn.",
  Layers: "I lead design at Clueso. Before I make a design rule, I like to try it on a second screen and see where it breaks. That’s what the lab is for.",
  Cursor: "I can lose an evening to a single curve in an icon. I wrote about a few of the details we worked through while designing the Clueso brand.",
  Keyboard: "Sometimes I just want to build something because it sounds fun. That’s how this site started, and where I keep my experiments.",
};
const destinations = {
  Books: {label: "Suggest a book", href: "mailto:hello@ajinqya.com?subject=Book%20recommendation"},
  PS5: {label: "See what I played", href: "#last-game"},
  Guitar: {label: "My last listen", href: "#listening"},
  Camera: {label: "Click the shutter", href: "shutter"},
  Pulldown: {label: "Do a rep", href: "rep"},
  Layers: {label: "Open Design Lab", href: "/design-lab"},
  Cursor: {label: "Read the brand story", href: "https://www.clueso.io/blog/the-clueso-brand"},
  Keyboard: {label: "See my experiments", href: "#work"},
};
const actions = [
  { label: "By story", href: "auto" },
  { label: "Take a look around", href: "#work" },
  { label: "What’s new", href: "#now" },
  { label: "Play with color", href: "/design-lab?study=context" },
  { label: "Open Design Lab", href: "/design-lab" },

  { label: "Read my notes", href: "#notes" },
];
const drafts = [
  {
    name: "Corner",
    title: "A little corner\nof the internet.",
    body: "Hey, I’m Ajinkya. I lead design at Clueso, play guitar and take photos. This is my little corner of the internet to think out loud and build things for fun.",
  },
  {
    name: "Details",
    title: "Pixels, strings\nand other things.",
    body: "I’m Ajinkya. I lead design at Clueso. I’m as likely to spend an evening fiddling with a guitar riff as I am with the curve of a letter.",
  },
  {
    name: "Questions",
    title: "What happens\nif we try this?",
    body: "Hi, I’m Ajinkya. I lead design at Clueso. Most of what you’ll find here started with a small question I couldn’t quite leave alone.",
  },
  {
    name: "Notes",
    title: "Notes from\nmy workbench.",
    body: "I’m Ajinkya. I lead design at Clueso. Here’s a collection of things I’ve made, ideas I’m still working through and music I keep coming back to.",
  },
];
type Rule = { vertical: boolean; position: number; start: number; end: number };
const composition = { full: true, rules: [] as Rule[], scale: 128, horizontal: 26, vertical: 42, rows: 12, columns: 24, buttons: 24, frame: "None" };
const adjustments = [
  ["scale","Illustration",45,145,"%"],
  ["horizontal","Side margin",0,120,"px"],
  ["vertical","Top / bottom",0,120,"px"],
  ["rows","Row gap",0,64,"px"],
  ["columns","Column gap",0,96,"px"],
  ["buttons","Button gap",0,32,"px"],
] as const;

function RollLabel({ text }: { text: string }) {
  return <span className={styles.roll} aria-hidden="true">{text.split(" ").map((word,n) =>
    <b key={n}>{Array.from(word,(letter,i) =>
      <i key={i} data-letter={letter} style={{transitionDelay: (n*5+i)*7+"ms"}}>{letter}</i>)}</b>)}</span>;
}

const initial = {
  composition,
  layout: "Corners", intro: introDefaults, linked: true, introductionTitle, stories, descriptions,
  title: drafts[0].title, body: drafts[0].body, centered: false,
  mobileSize: 40,
  drawing: drawings[0] as typeof drawings[number], alignment: "right", action: actions[0].href,
  headline: { size: 56, weight: 300, leading: 0.95, tracking: -0.025, measure: 22 },
  paragraph: { size: 16, weight: 350, leading: 1.55, tracking: 0, measure: 48 },
};
const storageKey = "workbench:home-hero:v2";
type TypeStyle = typeof initial.headline;

function typeset(type: TypeStyle) {
  return {
    fontSize: type.size, fontWeight: type.weight, lineHeight: type.leading,
    letterSpacing: type.tracking + "em", maxWidth: type.measure + "ch",
  };
}

function useStories(drawing: typeof drawings[number], busy: boolean, preview: boolean) {
  const [position, setIndex] = useState(0);
  const offset = preview ? sequence.indexOf("PS5") : 0;
  const index = (position + offset) % sequence.length;
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const rotating = drawing === "Rotate";
  const kind = rotating ? sequence[index] : drawing;
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPaused(motion.matches || preview);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, [preview]);
  const meter = useRef<HTMLSpanElement>(null);
  const timer = useRef<Animation | null>(null);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [active, setActive] = useState(false);
  const interact = useCallback((holding = false) => {
    clearTimeout(idle.current);
    setActive(true);
    if (!holding) idle.current = setTimeout(() => setActive(false), 2200);
  }, []);
  useEffect(() => () => clearTimeout(idle.current), []);

  function select(next: number) {
    clearTimeout(idle.current);
    setActive(false);
    if (next === index) {
      setPaused(value => !value);
      return;
    }
    setIndex((next - offset + sequence.length) % sequence.length);
  }
  useEffect(() => {
    if (!rotating || !meter.current) return;
    const animation = meter.current.animate(
      [{transform:"scaleX(0)"},{transform:"scaleX(1)"}],
      {duration:9000,fill:"forwards"},
    );
    animation.pause();
    animation.onfinish = () => setIndex(value => (value + 1) % sequence.length);
    timer.current = animation;
    return () => {
      animation.cancel();
      timer.current = null;
    };
  }, [index, rotating]);
  useEffect(() => {
    const sync = () => {
      if (busy || paused || active || hovered || document.hidden) timer.current?.pause();
      else timer.current?.play();
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [busy, paused, active, hovered, rotating, index]);
  return { index, kind, rotating, paused, setPaused, setHovered, select, meter, interact };
}

function HeroStories({ index, kind, rotating, paused, select, meter, interact }: ReturnType<typeof useStories>) {
  return <figure className={styles.drawing}>
    <div className={styles.art} key={kind}
      onPointerDown={()=>interact(true)} onPointerMove={e=>interact(!!e.buttons)}
      onPointerUp={()=>interact()} onPointerCancel={()=>interact()} onPointerLeave={e=>{if(e.buttons)interact();}}
      onKeyDown={()=>interact()}>
      {kind === "Guitar" ? <Guitar /> : kind === "PS5" ? <HomeController /> :
        kind === "Pulldown" ? <Pulldown onRep={() => interact()} /> : kind === "Keyboard" ? <KeyboardStudy /> : <SoftwareStudy kind={kind} />}
    </div>
    <figcaption className={styles.story}>
      {rotating ? <div className={styles.tag} role="group" aria-label="Stories">
        {sequence.map((item,i) => {
          const current = i === index;
          const action = current ? (paused ? "Play" : "Pause") : "Show";
          return <button key={item} aria-current={current} onClick={()=>select(i)}
            aria-label={action+" "+labels[item]}>
            {current && <span className={styles.meter} ref={meter} />}
            <b>{labels[item]}</b>
          </button>;
        })}
      </div> : <span className={styles.fixedTag}>{labels[kind]}</span>}
    </figcaption>
  </figure>;
}

export function HomeHero({ introduction }: { introduction: boolean }) {
  const [tab, setTab] = useState("Hero");
  const [run, setRun] = useState<ReturnType<typeof makeIntro> | null | false>(introduction ? null : false);
  const panel = useRef<HTMLElement | null>(null);
  const finish = useCallback(() => {
    setRun(false);
    panel.current?.showPopover();
    panel.current = null;
  }, []);
  const [draft, setDraft] = useState(initial);
  const [preview, setPreview] = useState(false);
  const drawing = preview ? "Rotate" : draft.drawing;
  const story = useStories(drawing, run !== false, preview);
  const [role, setRole] = useState<"headline" | "paragraph">("headline");

  const [saved, setSaved] = useState(true);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (introduction && new URLSearchParams(location.search).get("story")==="ps5") setPreview(true);
      let returning = false;
      let settings = introDefaults;
      try {
        returning = !!localStorage.getItem("workbench:visited");

        if (introduction) localStorage.setItem("workbench:visited", "1");
        const current = localStorage.getItem(storageKey);
        const raw = current ?? localStorage.getItem("workbench:home-hero:v1");
        if (!raw) return;
        const data = JSON.parse(raw);
        if (typeof data?.title === "string" && typeof data.body === "string" && data.headline && data.paragraph) {
          if (!current) {
            const preset = ["I like taking\nsoftware apart.", "I make the tools\nI wish I had.", "I have opinions\nabout the letter l.", "I draw it first.\nThen I build it."];
            if (preset.includes(data.title)) data.title = initial.title;
            if (data.body === "I’m Ajinkya. I lead design at Clueso. I build little experiments to answer questions like this: why does the same gray look different on two backgrounds?") data.body = initial.body;
            data.drawing = initial.drawing;
            data.action = initial.action;
          }
          if (!data.intro) {
            data.linked = data.title === initial.title;
            if (data.body === "Hey, I’m Ajinkya. I lead design at Clueso. This is where I think out loud, share my work and build things just for the fun of it.") data.body = initial.body;
          }
          if (!data.intro?.mode && data.stories) {
            for (const [key, value] of Object.entries(previousStories)) {
              if (data.stories[key] === value) delete data.stories[key];
            }
          }
          // Only update untouched defaults in existing browser drafts.
          for (const key of sequence) {
            if (data.stories?.[key] === oldTitles[key]) delete data.stories[key];
            if (data.descriptions?.[key] === oldDescriptions[key]) delete data.descriptions[key];
          }
          data.descriptions = data.descriptions && {...descriptions, ...data.descriptions};
          data.stories = {...stories, ...data.stories};
          settings = {...introDefaults, ...data.intro};
          if (!data.descriptions) {
            settings.mode = "Matrix";
            settings.localTime = false;
            if (drafts.some(p=>p.title===data.title && p.body===data.body)) data.linked = true;
          }
          if (!data.layout) {
            settings.mode = "Type";
            data.headline = initial.headline;
            data.mobileSize = 40;
            data.centered = false;
          }
          data.descriptions ??= descriptions;
          if (data.accent && data.layout === "Framed") data.layout = "Corners";
          delete data.accent;
          data.intro = settings;
          setDraft({ ...initial, ...data });
        }
      } catch { setSaved(false); }
      finally {
        if (introduction) setRun(location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches
          ? false : makeIntro(settings, returning ? "again" : "first"));
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [introduction]);
  function update(change: Partial<typeof initial>) {
    if (change.drawing) setPreview(false);
    const next = { ...draft, ...change };
    setDraft(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(true);
    } catch { setSaved(false); }
  }
  const headline = role === "headline";
  const ranges = [
    ["size", "Size", headline ? 28 : 13, headline ? 96 : 24, 1, "px"],
    ["weight", "Weight", 300, 800, 10, ""],
    ["leading", "Line height", headline ? 0.95 : 1.1, headline ? 1.6 : 2, 0.01, ""],
    ["tracking", "Tracking", -0.08, 0.1, 0.005, "em"],
    ["measure", "Line width", headline ? 10 : 24, headline ? 36 : 72, 1, "ch"],
  ] as const;
  const unified = draft.layout === "Corners" || draft.layout === "Stack";
  const customTitle = draft.stories[story.kind];
  const title = draft.linked ? customTitle ?? draft.introductionTitle : draft.title;
  const [first, ...rest] = (title || initial.title).split("\n");
  const action = draft.action === "auto" ? destinations[story.kind] : actions.find(item=>item.href===draft.action) ?? actions[1];
  const description = draft.linked ? draft.descriptions[story.kind] : draft.body;
  const layout = { ...composition, ...draft.composition };
  function setRules(rules: Rule[]) {
    update({composition:{...layout,rules}});
  }
  const body = description.split(/(Clueso)/);
  return <>
    {run !== false && <HomeIntro run={run} finish={finish} />}
    <section className={styles.intro} aria-labelledby="name" data-centered={unified ? draft.layout === "Stack" : draft.centered}>
      <div className={styles.stage} data-align={unified ? undefined : draft.alignment} data-layout={draft.layout} data-unified={unified}
        data-full={layout.full} data-frame={layout.frame} style={{
          "--art-scale": layout.scale/100, "--margin-x": layout.horizontal+"px",
          "--margin-y": layout.vertical+"px", "--row-gap": layout.rows+"px",
          "--column-gap": layout.columns+"px", "--button-gap": layout.buttons+"px",
        } as React.CSSProperties}>
      {draft.layout === "Corners" && layout.rules.map(({vertical,position,start,end},i) =>
        <span key={i} aria-hidden="true" className={styles.rule} style={vertical
          ? {left:`calc(${position}% - ${position/100}px)`,top:start+"%",bottom:100-end+"%",width:1}
          : {top:`calc(${position}% - ${position/100}px)`,left:start+"%",right:100-end+"%",height:1}} />)}
      <div className={styles.lead}>
        <h1 id="name" style={{ ...typeset(draft.headline), fontSize: `var(--hero-size, ${draft.headline.size}px)`, ...{"--phone-size": draft.mobileSize + "px"} }}>
          {first}{rest.length > 0 && <span>{rest.join("\n")}</span>}
        </h1>
        {description && <p key={draft.linked ? "body"+story.kind : "body"} style={typeset(draft.paragraph)}>{body.map((part, i) => part === "Clueso"
          ? <a key={i} href="https://www.clueso.io/">Clueso</a> : part)}</p>}
      </div>
        <div className={styles.actions} onMouseEnter={()=>story.setHovered(true)} onMouseLeave={()=>story.setHovered(false)} onFocus={()=>story.interact()}>
          {action.href === "rep" || action.href === "shutter"
            ? <button className={styles.action} aria-label={action.label} onClick={e => {
              story.interact();
              e.currentTarget.closest("section")?.querySelector<HTMLElement>("[data-rep], canvas")?.click();
            }}><RollLabel key={action.label} text={action.label} /> <Icon name="arrow-right" size="sm" /></button>
            : <a className={styles.action} aria-label={action.label} href={action.href}><RollLabel key={action.label} text={action.label} /> <Icon name="arrow-right" size="sm" /></a>}
          <a className={styles.outlined} href="#index" aria-label="Explore the index"><RollLabel text="Explore the index" /> <Icon name="arrow-right" size="sm" /></a>
        </div>
      <HeroStories {...story} />
      </div>
    </section>
    <div className={styles.typesetter}>
      <LabControls title="Hero typesetting" startLeft={false}>
        <div className={styles.editor}>
          <div className={styles.segment}>
            {["Hero","Layout","Intro"].map(name => <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}
          </div>
          {tab === "Layout" ? <>
            <div className={styles.segment} role="group" aria-label="Composition">
              {["Corners","Stack","Framed","Diagonal"].map(name => <button key={name} aria-pressed={draft.layout===name}
                onClick={()=>update({layout:name})}>{name}</button>)}
            </div>
            {draft.layout === "Corners" ? <>
              <div className={styles.segment} role="group" aria-label="Frame">
                {["None","Outline","Guides"].map(frame => <button key={frame} aria-pressed={layout.frame===frame}
                  onClick={()=>update({composition:{...layout,frame}})}>{frame}</button>)}
              </div>
              <div className={styles.segment}>
                {["Contained","Full width"].map((name,i)=><button key={name} aria-pressed={layout.full===!!i}
                  onClick={()=>update({composition:{...layout,full:!!i}})}>{name}</button>)}
              </div>
              {adjustments.map(([key,label,min,max,unit]) => <label key={key}>{label}
                <input type="range" aria-label={label} min={min} max={max} value={layout[key]}
                  onChange={e=>update({composition:{...layout,[key]:e.target.valueAsNumber}})} />
                <output>{layout[key]}{unit}</output>
              </label>)}
              <div className={styles.segment}>
                {["Horizontal","Vertical"].map((name,i)=><button key={name}
                  onClick={()=>setRules([...layout.rules,{vertical:!!i,position:50,start:0,end:100}])}>+ {name} line</button>)}
              </div>
              {layout.rules.map((line,i)=><div key={i}>
                <div className={styles.save}>{line.vertical?"Vertical":"Horizontal"} {i+1}
                  <button aria-label={"Remove line "+(i+1)} onClick={()=>setRules(layout.rules.filter((_,n)=>n!==i))}><Icon name="x" size={14} /></button>
                </div>
                {(["position","start","end"] as const).map(key=><label key={key}>
                  {{position:"Position",start:"Start",end:"End"}[key]}
                  <input type="range" min={key==="end"?line.start+1:0} max={key==="start"?line.end-1:100}
                    value={line[key]} onChange={e=>setRules(layout.rules.map((item,n)=>n===i?{...item,[key]:e.target.valueAsNumber}:item))}/>
                  <output>{line[key]}%</output>
                </label>)}
              </div>)}
              <button onClick={()=>update({composition})}>Reset composition</button>
            </> : <button className={styles.action} onClick={()=>update({layout:"Corners"})}>Edit Corners</button>}
          </> : tab === "Intro" ? <IntroEditor settings={draft.intro} update={intro => update({intro})}
            replay={(preview, popover) => {
              panel.current = popover;
              popover?.hidePopover();
              setRun(preview);
            }} /> : <>
          <div className={styles.segment}>
            <button aria-pressed={draft.linked} onClick={() => update({linked:true})}>Stories</button>
            <button aria-pressed={!draft.linked} onClick={() => update({linked:false})}>Fixed copy</button>
          </div>
          <div className={styles.segment}>
            {drafts.map(({name, title, body}) => <button key={name} aria-pressed={!draft.linked && draft.title === title && draft.body === body}
              onClick={() => update({title, body, linked:false})}>{name}</button>)}
          </div>
          <label className={styles.choice}>Illustration
            <select value={drawing} onChange={e => update({drawing: drawings[e.target.selectedIndex]})}>
              {drawings.map(name => <option key={name}>{name}</option>)}
            </select>
          </label>
          {!unified && <div className={styles.segment} role="group" aria-label="Illustration position">
            {["Left", "Center", "Right"].map(place => <button key={place} aria-label={`Illustration ${place.toLowerCase()}`}
              aria-pressed={draft.alignment === place.toLowerCase()}
              onClick={() => update({alignment: place.toLowerCase()})}>{place}</button>)}
          </div>}
          <label className={styles.choice}>Action
            <select value={draft.action} onChange={e => update({action: e.target.value})}>
              {actions.map(item => <option key={item.href} value={item.href}>{item.label}</option>)}
            </select>
          </label>
          <div className={styles.segment}>
            <button aria-pressed={headline} onClick={() => setRole("headline")}>{draft.linked && customTitle === undefined ? "Shared headline" : "Headline"}</button>
            <button aria-pressed={!headline} onClick={() => setRole("paragraph")}>Paragraph</button>
          </div>
          <textarea aria-label={headline ? "Headline copy" : "Paragraph copy"} rows={headline ? 2 : 4}
            onFocus={() => { if (draft.linked) story.setPaused(true); }}
            value={headline ? title : description}
            onChange={e => update(headline ? draft.linked ? customTitle === undefined ? {introductionTitle:e.target.value} : {stories:{...draft.stories,[story.kind]:e.target.value}} : {title: e.target.value} : draft.linked ? {descriptions:{...draft.descriptions,[story.kind]:e.target.value}} : {body: e.target.value})} />
          {!unified && <div className={styles.segment}>
            <button aria-pressed={!draft.centered} onClick={() => update({centered: false})}>Left</button>
            <button aria-pressed={draft.centered} onClick={() => update({centered: true})}>Center</button>
          </div>}
          {headline && <label>
            Phone size
            <input type="range" aria-label="Phone size" min={24} max={64} value={draft.mobileSize}
              onChange={e => update({mobileSize: e.target.valueAsNumber})} />
            <output>{draft.mobileSize}px</output>
          </label>}
          {ranges.map(([key,label,min,max,step,unit]) => <label key={key}>
            {headline && key === "size" ? "Desktop size" : label}
            <input aria-label={headline && key === "size" ? "Desktop size" : label} type="range" min={min} max={max} step={step} value={draft[role][key]}
              onChange={e => update({[role]: {...draft[role], [key]: e.target.valueAsNumber}})} />
            <output>{draft[role][key]}{unit}</output>
          </label>)}
          </>}
          <div className={styles.save}>
            {saved ? "Saved in this browser" : "Changes not saved"}
            {tab === "Hero" && <button title="Reset hero" aria-label="Reset hero" onClick={() => update({...initial, intro:draft.intro})}><Icon name="reset" size="sm" /></button>}
          </div>
        </div>
      </LabControls>
    </div>
  </>;
}
