import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import type { PostPreview } from "@/lib/social-post";
import type { GraphProps } from "./connections";
import { Button } from "./button";
import { Input } from "./input";
import { ScrollArea } from "./scroll-area";
import {
  connector,
  edgePorts,
  layoutGraph,
  thoughtGraph,
  type Vertex,
} from "./thought-graph";
import s from "./thought-map.module.css";

const origin = { x: 0, y: 0, zoom: 1 };
const spaceName = (v: Vertex) => (v.entry?.meta?.work ? "Clueso" : "Personal");

export default function ThoughtMap({
  entries,
  previews,
  scan,
  suggestions,
  changes,
  open,
}: Pick<GraphProps, "entries" | "suggestions" | "changes" | "open"> & {
  previews: Map<string,PostPreview|null|undefined>;
  scan?: { status: string; retry: () => void };
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [size, resize] = useState({ width: 800, height: 540 });
  const [camera, setCamera] = useState(origin);
  const [trail, visit] = useState<string[]>([]);
  const [hover, highlight] = useState("");
  const [query, search] = useState("");
  const drag = useRef<{
    x: number;
    y: number;
    start: typeof origin;
    moved: boolean;
  } | null>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) resize({ width, height });
    });
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);
  const graph = useMemo(
    () => thoughtGraph(entries, suggestions, previews),
    [entries, suggestions, previews],
  );
  const { width, height } = size;
  const stretch = width < 600 ? 1.3 : 2.05;
  const { points, lines, positions } = useMemo(() => {
    const layout = layoutGraph(
      graph,
      Math.max(0.26, Math.min(2.5, width / height / stretch)),
    );
    for (const point of layout.points) point.x *= stretch;
    return layout;
  }, [graph, width, height, stretch]);
  const selected = positions.get(trail.at(-1) ?? "");
  const active = positions.get(hover) ?? selected;
  const matches = query.trim()
    ? points.filter((n) =>
        (n.entry?.body ?? n.label)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      )
    : [];
  const bounds = useMemo(() => {
    let left = 0,
      right = 0,
      top = 0,
      bottom = 0;
    for (const p of points) {
      left = Math.min(left, p.x);
      right = Math.max(right, p.x);
      top = Math.min(top, p.y);
      bottom = Math.max(bottom, p.y);
    }
    const margin = width < 600 ? 96 : 202;
    return {
      x: (left + right) / 2,
      y: (top + bottom) / 2,
      scale: Math.min(
        1.6,
        Math.max(60, width - margin) / Math.max(1, right - left),
        Math.max(60, height - 100) / Math.max(1, bottom - top),
      ),
    };
  }, [points, width, height]);
  const centerX = width / 2,
    centerY = height / 2;
  const base = bounds.scale;
  const scale = base * camera.zoom;
  const x = (p: Vertex) => centerX + camera.x + (p.x - bounds.x) * scale;
  const y = (p: Vertex) => centerY + camera.y + (p.y - bounds.y) * scale;
  const compact = scale * stretch < 1.06;
  const nodeWidth = compact
    ? Math.max(8, Math.min(32, scale * 110))
    : Math.min(202, Math.round(scale * stretch * 105));
  const nodeHeight = compact ? nodeWidth : nodeWidth < 136 ? 44 : 58;
  const ports = useMemo(
    () => edgePorts(lines, compact ? 0 : nodeWidth, nodeHeight),
    [lines, compact, nodeWidth, nodeHeight],
  );
  // Move the inspector along the right edge instead of moving the graph.
  const narrow = width < 600;
  const panelWidth = narrow
    ? Math.min(310, width - 48)
    : Math.min(340, width * 0.38);
  const besidePanel =
    selected && x(selected) + nodeWidth / 2 + 32 > width - panelWidth;
  const below = !!besidePanel && y(selected) < centerY;
  const clearance = compact ? 40 : nodeHeight / 2 + 16;
  const room = besidePanel
    ? Math.max(y(selected), height - y(selected)) - clearance
    : height - 12;
  const panelHeight = Math.max(
    100,
    Math.min(room, narrow ? height * 0.46 : height - 12),
  );
  function reveal(node: Vertex) {
    // Only reveal clipped results, keeping visible nodes at their exact coordinates.
    const marginX = nodeWidth / 2 + 12,
      marginY = nodeHeight / 2 + 12;
    const dx = Math.min(width - marginX, Math.max(marginX, x(node))) - x(node);
    const dy = Math.min(height - marginY, Math.max(marginY, y(node))) - y(node);
    if (dx || dy)
      setCamera((prev) => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
  }
  function focus(node: Vertex, back = false) {
    search("");
    highlight("");
    visit((prev) =>
      back
        ? prev.slice(0, -1)
        : prev.at(-1) === node.id
          ? prev
          : [...prev, node.id],
    );
  }
  function dismiss() {
    visit([]);
    highlight("");
    search("");
  }
  function zoomBy(factor: number, px = 0, py = 0) {
    setCamera((prev) => {
      const zoom = Math.max(
        0.5,
        Math.min(Math.max(5, 3 / base), prev.zoom * factor),
      );
      return {
        zoom,
        x: px + ((prev.x - px) * zoom) / prev.zoom,
        y: py + ((prev.y - py) * zoom) / prev.zoom,
      };
    });
  }
  const labelWidth = Math.min(112, Math.max(58, scale * stretch * 105));
  const nearby = (node: Vertex) =>
    !active || active === node || active.neighbors.has(node.id);
  return (
    <section
      className={s.graph}
      aria-label="Thought graph"
      onKeyDown={(e) => {
        if (e.key === "Escape") dismiss();
      }}
    >
      <div className={s.toolbar}>
        <div className={s.find}>
          <Input
            changes={changes}
            aria-label="Search graph"
            placeholder="Find a thought…"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches.length) {
                reveal(matches[0]);
                focus(matches[0]);
              }
            }}
          />
          {query.trim() && (
            <div className={s.results}>
              {matches.slice(0, 6).map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    reveal(n);
                    focus(n);
                  }}
                >
                  <span>{n.label}</span>
                  <small>{spaceName(n)}</small>
                </button>
              ))}
              {!matches.length && <p>No matches in this graph</p>}
            </div>
          )}
        </div>
        <div className={s.controls}>
          <Button
            size="sm"
            aria-label="Zoom out"
            leading={<Icon name="minus" />}
            onClick={() => zoomBy(0.8)}
          />
          <Button
            size="sm"
            aria-label="Fit graph"
            onClick={() => {
              dismiss();
              setCamera(origin);
            }}
          >
            Fit
          </Button>
          <Button
            size="sm"
            aria-label="Zoom in"
            leading={<Icon name="plus" />}
            onClick={() => zoomBy(1.25)}
          />
        </div>
      </div>
      <div
        className={s.stage}
        ref={stage}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            start: camera,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !e.buttons) return;
          const dx = e.clientX - d.x,
            dy = e.clientY - d.y;
          if (!d.moved && Math.hypot(dx, dy) < 5) return;
          d.moved = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setCamera({ ...d.start, x: d.start.x + dx, y: d.start.y + dy });
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onPointerUp={() => {
          if (drag.current && !drag.current.moved) drag.current = null;
        }}
        onClick={(e) => {
          if (!drag.current?.moved && e.target === e.currentTarget) dismiss();
          drag.current = null;
        }}
        onWheel={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          zoomBy(
            Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.0025),
            e.clientX - box.left - centerX,
            e.clientY - box.top - centerY,
          );
        }}
      >
        {!points.length && <p>Send a message in Stream to see it here</p>}
        <svg className={s.edges} width="100%" height="100%" aria-hidden="true">
          {lines.map(({ from, to, suggested }, index) => {
            const { start, end, path } = connector(
              x(from),
              y(from),
              x(to),
              y(to),
              compact ? 0 : nodeWidth,
              compact ? 0 : nodeHeight,
              ports[index],
              compact ? 0 : 2,
            );
            return (
              <g
                key={JSON.stringify([from.id, to.id])}
                data-active={
                  active ? active === from || active === to : undefined
                }
              >
                <path
                  d={path}
                  strokeDasharray={suggested ? "4 5" : undefined}
                />
                {!compact && (
                  <>
                    <circle cx={start[0]} cy={start[1]} r={2.5} />
                    <circle cx={end[0]} cy={end[1]} r={2.5} />
                  </>
                )}
              </g>
            );
          })}
        </svg>
        {points.map((n) => {
          const show =
            x(n) >= 0 &&
            x(n) <= width &&
            y(n) >= 0 &&
            y(n) < height - 36 &&
            (active ? nearby(n) : scale > 0.38 || (!n.entry && scale > 0.2));
          return (
            <button
              type="button"
              key={n.id}
              className={compact ? s.dot : s.card}
              data-dim={!nearby(n)}
              data-active={active === n}
              aria-pressed={selected === n}
              aria-label={n.label + " · " + spaceName(n)}
              title={n.label}
              style={{
                left: x(n),
                top: y(n),
                width: nodeWidth,
                height: nodeHeight,
              }}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse" && !e.buttons) highlight(n.id);
              }}
              onPointerLeave={() => highlight("")}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) reveal(n);
              }}
              onClick={(e) => {
                if (e.detail === 0 || !drag.current?.moved) focus(n);
              }}
            >
              {compact ? (
                <>
                  <i />
                  {show && (
                    <span
                      style={{
                        width: labelWidth,
                        left:
                          Math.min(
                            width - labelWidth - 4,
                            Math.max(4, x(n) - labelWidth / 2),
                          ) -
                          x(n) +
                          nodeWidth / 2,
                      }}
                    >
                      {n.label}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <Icon
                    size={14}
                    name={
                      !n.entry
                        ? "folder"
                        : n.entry.meta?.replyTo
                          ? "arrow-turn-left"
                          : n.entry.meta?.files?.length
                            ? "paperclip"
                            : /^https?:/m.test(n.entry.body)
                              ? "chain-link"
                              : "note"
                    }
                  />
                  <span>{n.label}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
      {selected && (
        <aside
          aria-label="Thought details"
          className={s.inspector}
          style={{
            alignSelf: below ? "end" : "start",
            width: panelWidth,
            maxHeight: panelHeight,
          }}
        >
          <div className={s.meta}>
            {trail.length > 1 && (
              <Button
                size="sm"
                aria-label="Previous thought"
                leading={<Icon name="arrow-left" />}
                onClick={() => {
                  const previous = positions.get(trail[trail.length - 2]);
                  if (previous) {
                    reveal(previous);
                    focus(previous, true);
                  } else dismiss();
                }}
              />
            )}
            <small>
              {spaceName(selected)} ·{" "}
              {selected.entry
                ? new Date(selected.entry.updated).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "Collection"}
            </small>
            {selected.entry && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => open(selected.entry!)}
              >
                Open
              </Button>
            )}
            <Button
              size="sm"
              aria-label="Close details"
              leading={<Icon name="x" />}
              onClick={dismiss}
            />
          </div>
          <ScrollArea
            key={selected.id}
            className={s.neighbors}
            wrapViewport={(viewport) => (
              <div style={{ maxHeight: Math.max(36, panelHeight - 52) }}>
                {viewport}
              </div>
            )}
          >
            <p>{selected.entry?.body ?? selected.label}</p>
            <h2>
              Connections <small>{selected.neighbors.size}</small>
            </h2>

            {[...selected.neighbors].map(([id, reason]) => {
              const n = positions.get(id)!;
              const pair =
                reason === "Related"
                  ? suggestions.find(
                      (m) =>
                        (m.a === id && m.b === selected.id) ||
                        (m.b === id && m.a === selected.id),
                    )
                  : undefined;
              const excerpt = pair?.evidence?.[pair.a === id ? 0 : 1];
              return (
                <button
                  key={id}
                  onClick={() => {
                    reveal(n);
                    focus(n);
                  }}
                >
                  <Icon size={14} name="note" />
                  <span className={excerpt ? s.excerpt : undefined}>
                    {n.label}
                    {excerpt && (
                      <em>
                        {pair?.topic && `Shared topic · ${pair.topic} · `}
                        {excerpt}
                      </em>
                    )}
                  </span>
                  {!excerpt && <small title={reason}>{reason}</small>}
                  <Icon name="arrow-right" size={14} />
                </button>
              );
            })}
          </ScrollArea>
        </aside>
      )}
      <div className={s.legend}>
        <span>
          {graph.count} {graph.count === 1 ? "thought" : "thoughts"}
        </span>
        {scan?.status && (
          <div role="status">
            {scan.status}
            {scan.status.startsWith("Couldn") && (
              <Button size="sm" onClick={scan.retry}>
                Retry
              </Button>
            )}
          </div>
        )}
        {lines.some((l) => l.suggested) && (
          <span className={s.suggestion}>Suggested</span>
        )}
      </div>
    </section>
  );
}
