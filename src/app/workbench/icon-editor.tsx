import {
  useCallback, useEffect, useId, useRef, useState,
  type CSSProperties, type KeyboardEvent, type PointerEvent,
} from "react";
import { Icon } from "@/components/ui/icon";
import { drawing, type DrawingName } from "@/lib/icon-drawings";
import {
  changeParts, contours, initialFrame, move, resultPath, scale, sizes, validFrame,
  type Bounds, type Frame,
} from "@/lib/icon-transforms";
import type { Theme } from "./appearance";
import s from "./icon-editor.module.css";
import { ScrollArea } from "./scroll-area";

const labels: Partial<Record<DrawingName, string[]>> = {
  "arrow-down-tray": ["Shaft", "Arrowhead", "Tray"],
  "arrow-out-of-door": ["Door", "Shaft", "Arrowhead"],
  books: ["Left book", "Middle book", "Leaning book"],
  pause: ["Left bar", "Right bar"],
  "connected-circles": ["Top node", "Bottom node", "Right node", "Left edge", "Top edge", "Bottom edge"],
  "six-dots": ["Top left", "Top right", "Middle left", "Middle right", "Bottom left", "Bottom right"],
  swatches: ["Front card", "Middle card", "Back card"],
  tongue: ["Mouth", "Tongue", "Crease"],
  "trash-can": ["Lid", "Handle", "Bin", "Left line", "Right line"],
  "magnifying-glass": ["Lens", "Handle"],
  pencil: ["Pencil", "Ferrule", "Baseline"],
  clock: ["Face", "Hands"],
  tag: ["Tag", "Eyelet"],
  "split-panel": ["Panel", "Divider"],
  "frame-plus": ["Top left", "Top right", "Bottom right", "Bottom left", "Horizontal", "Vertical"],
};

const directions = {
  ArrowLeft: [-1, 0, "arrow-left"],
  ArrowUp: [0, -1, "arrow-up"],
  ArrowDown: [0, 1, "arrow-down"],
  ArrowRight: [1, 0, "arrow-right"],
} as const;
const anchors = ["Top left", "Top", "Top right", "Left", "Centre", "Right", "Bottom left", "Bottom", "Bottom right"];
const fields = ["x", "y", "width", "height"] as const;

type Props = {
  name: DrawingName;
  size: number;
  theme: Theme;
  mode: "light" | "dark";
  note?: string;
  close: (saved: boolean) => void;
};

type Drag = { start: DOMPoint; frame: Frame; ids: number[]; pointer: number };
const empty = { x: 0, y: 0, width: 0, height: 0 };

function localPoint(e: PointerEvent<SVGElement>, svg: SVGSVGElement) {
  return new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
}

function Value({ label, value, set, disabled, positive }: {
  label: string; value: number; set: (n: number) => void; disabled?: boolean; positive?: boolean;
}) {
  const [draft, type] = useState<string | null>(null);
  const display = Number(value.toFixed(5));
  return <label className={s.value}>
    {label}
    <input type="number" aria-label={label} disabled={disabled} step="any"
      value={draft ?? display} onChange={e => type(e.target.value)}
      onBlur={() => {
        const n = Number(draft);
        if (draft && Number.isFinite(n) && n !== display && (!positive || n > 0)) set(n);
        type(null);
      }}
      onKeyDown={e => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.closest("dialog")?.focus({ preventScroll: true });
        }
        if (e.key === "Escape") { e.preventDefault(); type(null); }
      }} />
  </label>;
}

function Comparison({ name, size, path, theme }: Pick<Props, "name" | "size" | "theme"> & {path: string}) {
  return <div className={s.compare}>
    {(["light", "dark"] as const).map(mode => (
      <div className={s.sheet} key={mode} style={theme.pair[mode] as CSSProperties} aria-label={mode + " preview"}>
        <span>px</span>
        {sizes.map(px => <span key={px} data-active={px === size}>{px}</span>)}
        <span>Before</span>
        {sizes.map(px => <Icon key={px} name={name} size={px} />)}
        <span>After</span>
        {sizes.map(px => {
          const affected = px === size || (size === 20 && drawing(name, px).grid === 20);
          return affected ? <svg key={px} width={px} height={px} viewBox={`0 0 ${size} ${size}`}
            fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
            <path d={path} vectorEffect="non-scaling-stroke" />
          </svg> : <Icon key={px} name={name} size={px} />;
        })}
      </div>
    ))}
  </div>;
}

export function IconEditor({ name, size, theme, mode, note, close }: Props) {
  const canvas = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const pattern = useId();
  // Capture the opening geometry. Never silently rebase an edit during Fast Refresh.
  const [sources] = useState(() => new Map(sizes.map(px => [px, drawing(name, px)])));
  const before = sources.get(size)!;
  const [original] = useState(() => initialFrame(before, size));
  const [history, setHistory] = useState([original]);
  const [index, setIndex] = useState(0);
  const [preview, setPreview] = useState<Frame | null>(null);
  const [selected, select] = useState<number[]>([0]);
  const [grouping, group] = useState(false);
  const [ready, setReady] = useState(false);
  const [bounds, setBounds] = useState<Bounds>(empty);
  const [clipped, setClipped] = useState(false);
  const [grid, showGrid] = useState(true);
  const [guides, showGuides] = useState(true);
  const [snap, setSnap] = useState(false);
  const [division, subdivide] = useState(4);
  const [step, setStep] = useState(0.25);
  const [anchor, setAnchor] = useState(4);
  const [dark, setDark] = useState(mode === "dark");
  const [reason, explain] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const frame = preview ?? history[index];
  const source = sources.get(frame.from)!;
  const paths = contours(source, size, frame);
  const visible = paths.map((_, i) => i).filter(i => !frame.parts[i].hidden);
  const ids = selected.filter(i => visible.includes(i));
  if (!ids.length) ids.push(visible[0]);
  const arrow = paths.length !== 3 ? [] : name === "arrow-down-tray" ? [0, 1] : name === "arrow-out-of-door" ? [1, 2] : [];
  const chosen = ids.map(i => paths[i]).join("");
  const after = visible.map(i => paths[i]).join("");
  const dirty = after !== resultPath(before, size, original);
  const measure = useCallback((node: SVGPathElement | null) => {
    if (node) setBounds(node.getBBox());
  }, []);
  const check = useCallback((node: SVGPathElement | null) => {
    if (!node) return;
    const b = node.getBBox();
    setClipped(Math.min(b.x, b.y, size - b.x - b.width, size - b.y - b.height) < 0.49999);
  }, [size]);

  const open = useCallback((el: HTMLDialogElement | null) => {
    if (!el) return;
    el.showModal();
    setReady(true);
    canvas.current?.focus({ preventScroll: true });
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const protect = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [dirty]);

  function cancel() {
    if (!saving && (!dirty || confirm("Discard your changes to " + name + "?"))) close(false);
  }
  function commit(next: Frame) {
    if (!validFrame(next)) { setError("Keep at least one visible path and use a positive size."); return; }
    setError("");
    if (JSON.stringify(next) === JSON.stringify(history[index])) return;
    const frames = [...history.slice(0, index + 1), next].slice(-150);
    setHistory(frames);
    setIndex(frames.length - 1);
  }
  function seek(next: number) {
    if (!history[next] || drag.current) return;
    setError("");
    setIndex(next);
  }
  function pick(i: number, multi: boolean) {
    const next = !multi ? [i] : ids.includes(i)
      ? ids.length === 1 ? ids : ids.filter(id => id !== i) : [...ids, i];
    select(next);
    return next;
  }
  function nudge(key: keyof typeof directions, amount = step) {
    const [dx, dy] = directions[key];
    commit(move(frame, ids, dx * amount, dy * amount));
  }
  function keys(e: KeyboardEvent<HTMLDialogElement>) {
    e.stopPropagation();
    if (saving || drag.current || (e.target as Element).matches("input, textarea, select")) return;
    if (Object.hasOwn(directions, e.key)) {
      e.preventDefault();
      nudge(e.key as keyof typeof directions, e.shiftKey ? 1 : step);
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      seek(index + (e.shiftKey ? 1 : -1));
    }
  }
  function startDrag(e: PointerEvent<SVGPathElement>, i: number) {
    if (e.button !== 0 || drag.current || saving) return;
    const svg = canvas.current!;
    svg.focus({ preventScroll: true });
    if (e.shiftKey || (grouping && !ids.includes(i))) { pick(i, true); return; }
    const active = ids.includes(i) ? ids : pick(i, false);
    svg.setPointerCapture(e.pointerId);
    drag.current = { pointer: e.pointerId, start: localPoint(e, svg), ids: active, frame };
  }
  function dragged(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const point = localPoint(e, e.currentTarget);
    const delta = (v: number) => snap ? Math.round(v * division) / division : v;
    const next = move(d.frame, d.ids, delta(point.x - d.start.x), delta(point.y - d.start.y));
    if (validFrame(next)) return next;
  }
  function adjust(field: typeof fields[number], value: number) {
    if (field === "x" || field === "y") {
      commit(move(frame, ids, field === "x" ? value - bounds.x : 0, field === "y" ? value - bounds.y : 0));
      return;
    }
    const x = bounds.x + bounds.width * (anchor % 3) / 2;
    const y = bounds.y + bounds.height * Math.floor(anchor / 3) / 2;
    commit(scale(frame, ids, x, y, field === "width" ? value / bounds.width : 1,
      field === "height" ? value / bounds.height : 1));
  }
  async function apply() {
    if (!dirty || !reason.trim() || clipped || saving || preview) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/icon-edits", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, size, frame, reason, before, reference: source, after }),
      });
      if (!response.ok) {
        setError(response.status === 409 ? "The drawing changed. Reload before applying."
          : "Couldn’t save. Use the local development server and check file access.");
        setSaving(false);
        return;
      }
      close(true);
    } catch {
      setSaving(false);
      setError("Couldn’t confirm the save. Check the local library before retrying.");
    }
  }

  return (
    <dialog ref={open} className={s.editor} aria-label={"Edit " + name}
      onCancel={e => { e.preventDefault(); cancel(); }} onKeyDown={keys}>
      <header className={s.header}>
        <div className={s.row}>
          <Icon name={name} size={size} />
          <h2>{name}</h2>
          <span>{size}px {size === 20 ? "master" : before.grid === 20 ? "new fit" : "fit"}</span>
        </div>
        <div className={s.row}>
          <button disabled={!index || saving} onClick={() => seek(index - 1)} title="Undo (⌘Z)">Undo</button>
          <button disabled={!history[index + 1] || saving} onClick={() => seek(index + 1)} title="Redo (⇧⌘Z)">Redo</button>
          <button disabled={!dirty || saving} onClick={() => { commit(original); select([0]); }}>Reset</button>
          <button aria-label="Close editor" disabled={saving} onClick={cancel}><Icon name="x" size={16}/></button>
        </div>
      </header>

      <div className={s.body} inert={saving}>
        <div className={s.left}>
          <div className={s.row}>
            <button aria-pressed={grid} onClick={() => showGrid(!grid)}>Grid</button>
            <select value={division} onChange={e => subdivide(+e.target.value)} aria-label="Grid spacing">
              <option value={1}>1px</option><option value={2}>½px</option><option value={4}>¼px</option>
            </select>
            <button aria-pressed={guides} onClick={() => showGuides(!guides)}>Guides</button>
            <button aria-pressed={snap} title="Snap drag distances to grid steps" onClick={() => setSnap(!snap)}>Snap</button>
            <button className={s.mode} aria-label="Dark canvas" aria-pressed={dark} onClick={() => setDark(!dark)}>
              <Icon name={dark ? "moon" : "sun"} size={16} />
            </button>
          </div>
          <div className={s.stage} style={theme.pair[dark ? "dark" : "light"] as CSSProperties}>
            <svg className={s.canvas} ref={canvas} viewBox={`0 0 ${size} ${size}`} tabIndex={0}
              aria-label="Path canvas. Use arrow keys to nudge selected paths."
              fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
              onPointerMove={e => { const next = dragged(e); if (next) setPreview(next); }}
              onPointerUp={e => {
                if (drag.current?.pointer !== e.pointerId) return;
                const next = dragged(e);
                drag.current = null;
                setPreview(null);
                if (next) commit(next);
              }}
              onLostPointerCapture={() => { drag.current = null; setPreview(null); }}>
              <defs>
                <pattern id={pattern} width={1} height={1} patternUnits="userSpaceOnUse">
                  {Array.from({ length: division }, (_, i) => (
                    <path key={i} d={`M${i / division} 0v1 M0 ${i / division}h1`}
                      opacity={i ? 0.09 : 0.28} strokeWidth={i ? 0.03 : 0.075}/>
                  ))}
                </pattern>
              </defs>
              {grid && <rect width={size} height={size} fill={`url(#${pattern})`} stroke="none"/>}
              {guides && <path d={`M0 ${size / 2}h${size} M${size / 2} 0v${size}`}
                stroke="var(--border-neutral-strong)" strokeWidth={0.055} opacity={0.65} strokeDasharray=".2 .15"/>}
              {visible.map(i => <path key={i} d={paths[i]} className={s.part}
                data-active={ids.includes(i)} onPointerDown={e => startDrag(e, i)} />)}
              {ready && <>
                <path key={"selection" + chosen} ref={measure} d={chosen} opacity={0} pointerEvents="none"/>
                <path key={"all" + after} ref={check} d={after} opacity={0} pointerEvents="none"/>
              </>}
              {guides && <rect x={bounds.x - 0.5} y={bounds.y - 0.5} width={bounds.width + 1} height={bounds.height + 1}
                pointerEvents="none" stroke="var(--border-neutral-strong)" strokeWidth={0.045} strokeDasharray=".14 .12"/>}
            </svg>
          </div>
          <Comparison name={name} size={size} path={after} theme={theme} />
        </div>

        <ScrollArea><div className={s.tools}>
          <div>
            <div className={s.row}>
              <strong>Paths</strong>
              <button className={s.mode} aria-pressed={grouping} onClick={() => group(!grouping)}>Multi</button>
              <button onClick={() => select(visible)}>Select all</button>
              {!!arrow.length && <button disabled={arrow.some(i => !visible.includes(i))} onClick={() => select(arrow)}>Arrow</button>}
              <button disabled={ids.length === visible.length} onClick={() => {
                commit(changeParts(frame, ids, p => ({ ...p, hidden: true })));
                select([]);
              }}>Hide</button>
            </div>
            <div className={s.chips}>
              {paths.map((path, i) => {
                const hidden = frame.parts[i].hidden;
                const names = name === "pencil" && paths.length === 2 ? ["Pencil", "Baseline"] : labels[name];
                const label = names && (names.length === paths.length || (name === "trash-can" && i < 3))
                  ? names[i] : "Path " + (i + 1);
                return <button key={i} aria-pressed={ids.includes(i)}
                  onClick={e => {
                    if (hidden) {
                      commit(changeParts(frame, [i], p => ({ ...p, hidden: false })));
                      select([i]);
                    } else pick(i, e.shiftKey || grouping);
                  }}>
                  <svg aria-hidden="true" width={20} height={20} viewBox={`0 0 ${size} ${size}`}
                    fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                    <path opacity=".2" d={after}/><path d={path}/>
                  </svg>
                  {hidden && "Show "}{label}
                </button>;
              })}
            </div>
            <p>{grouping ? "Tap names to group paths, then drag the selection." : "Drag a path. Shift-click or use Multi to group paths."}</p>
          </div>

          <div>
            <div className={s.row}>
              <strong>Nudge</strong>
              <Value label="Step" value={step} positive set={setStep}/>
              <div className={s.pad}>
                {Object.entries(directions).map(([key, [,, icon]]) => (
                  <button key={key} aria-label={"Move " + icon.slice(6)}
                    onClick={() => nudge(key as keyof typeof directions)}><Icon name={icon} size={16}/></button>
                ))}
              </div>
            </div>
            <div className={s.fit}>
              <div className={s.fields}>
                {fields.map(field => <Value key={field} label={field.length === 1 ? field.toUpperCase() : field === "width" ? "Width" : "Height"}
                  value={bounds[field]} positive={field.length > 1} disabled={field.length > 1 && bounds[field] === 0}
                  set={value => adjust(field, value)} />)}
              </div>
              <div className={s.anchors} role="group" aria-label="Resize anchor">
                {anchors.map((label, i) => <button aria-label={label + " anchor"} title={label}
                  key={label} aria-pressed={anchor === i} onClick={() => setAnchor(i)} />)}
              </div>
            </div>
            <p>Path bounds in px, excluding the 1px stroke. Shift + arrow moves 1px.</p>
          </div>

          <div>
            <div className={s.row} role="group" aria-label="Start from">
              <strong>Start from</strong>
              {sizes.filter(px => px === size || sources.get(px)!.grid === px).map(px =>
                <button key={px} aria-pressed={px === frame.from}
                  aria-label={"Start from " + px + "px"}
                  title={px === size ? "Original drawing" : "Scale this drawing to " + size + "px"}
                  onClick={() => {
                    if (px === frame.from) return;
                    commit(initialFrame(sources.get(px)!, px));
                    select([0]);
                  }}>{px}px</button>)}
            </div>
            {frame.from !== size && <p>Scaled from {frame.from}px. The original {frame.from}px drawing stays unchanged.</p>}
            {note && <ScrollArea className={s.note}><p>Note: {note}</p></ScrollArea>}
            <label className={s.reason}>Why this change?
              <textarea rows={2} maxLength={500} value={reason} onChange={e => explain(e.target.value)}
                placeholder="What should carry over to similar icons?" />
            </label>
            <p>Applying saves the paths and your reason in the local project.</p>
          </div>
        </div></ScrollArea>
      </div>

      <footer className={s.footer}>
        <span role="status">{error || (clipped ? "Move the stroke inside the canvas to apply."
          : size === 20 ? "Updates the master and inherited sizes. Fitted sizes stay unchanged."
          : "Updates only the " + size + "px drawing.")}</span>
        <button className={s.apply} disabled={!ready || !dirty || !reason.trim() || clipped || saving || !!preview}
          onClick={apply}>{saving ? "Applying…" : "Apply to library"}</button>
      </footer>
    </dialog>
  );
}
