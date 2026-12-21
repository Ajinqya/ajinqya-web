import type { Entry } from "./store";
import type { Suggestion } from "./thoughts";

export type Vertex = {
  id: string;
  label: string;
  entry?: Entry;
  neighbors: Map<string, string>;
  x: number;
  y: number;
};
export type Edge = { from: Vertex; to: Vertex; suggested: boolean };

export function thoughtGraph(
  entries: Entry[],
  suggestions: Suggestion[],
  previews?: ReadonlyMap<string, { caption: string } | null | undefined>,
) {
  const nodes = new Map<string, Vertex>();
  const edges: Edge[] = [];
  function add(id: string, label: string, entry?: Entry) {
    if (!nodes.has(id))
      nodes.set(id, { id, label, entry, neighbors: new Map(), x: 0, y: 0 });
    return nodes.get(id)!;
  }
  function join(
    from: Vertex,
    to: Vertex | undefined,
    reason: string,
    suggested = false,
  ) {
    if (!to || from === to || from.neighbors.has(to.id)) return;
    if (
      from.entry &&
      to.entry &&
      !!from.entry.meta?.work !== !!to.entry.meta?.work
    )
      return;
    from.neighbors.set(to.id, reason);
    to.neighbors.set(from.id, reason === "In reply to" ? "Reply" : reason);
    edges.push({ from, to, suggested });
  }
  const saved = entries
    .filter((e) => !e.meta?.draft)
    .sort((a, b) => a.id.localeCompare(b.id));
  for (const entry of saved) {
    const first = entry.body.trim().split("\n")[0];
    const caption = previews?.get(entry.id)?.caption;
    const label = caption && /^https?:\/\/\S+$/.test(first) ? caption : first;
    add(entry.id, label || "Attachment", entry);
  }
  for (const entry of saved) {
    const from = nodes.get(entry.id)!;
    if (entry.meta?.replyTo)
      join(from, nodes.get(entry.meta.replyTo), "In reply to");
  }
  for (const entry of saved) {
    const from = nodes.get(entry.id)!;
    for (const id of entry.meta?.links ?? [])
      join(from, nodes.get(id), "Linked");
  }
  for (const match of suggestions) {
    const a = nodes.get(match.a),
      b = nodes.get(match.b);
    if (
      a?.entry &&
      b?.entry &&
      !a.entry.meta?.work &&
      !b.entry.meta?.work &&
      a.entry.revision === match.ra &&
      b.entry.revision === match.rb
    )
      join(
        a,
        b,
        match.evidence ? "Related" : "Suggested · " + match.words.join(", "),
        true,
      );
  }
  return { nodes, edges, count: saved.length };
}

// Start each connected component together. Relax springs between neighbors,
// using a spatial grid to keep nearby nodes apart without comparing all pairs.
export function layoutGraph(
  graph: ReturnType<typeof thoughtGraph>,
  aspect: number,
) {
  const pending = new Set(
    [...graph.nodes.values()].sort(
      (a, b) => b.neighbors.size - a.neighbors.size,
    ),
  );
  const points: Vertex[] = [];
  for (const start of pending) {
    const queue = [start];
    pending.delete(start);
    for (const node of queue) {
      const i = points.length;
      const angle = i * 2.399963;
      const radius = Math.sqrt(i) * 76;
      const ratio = Math.sqrt(aspect);
      points.push({
        ...node,
        x: Math.cos(angle) * radius * ratio,
        y: (Math.sin(angle) * radius) / ratio,
      });
      for (const id of node.neighbors.keys()) {
        const next = graph.nodes.get(id)!;
        if (pending.delete(next)) queue.push(next);
      }
    }
  }
  const positions = new Map(points.map((p) => [p.id, p]));
  const lines = graph.edges.map((e) => ({
    ...e,
    from: positions.get(e.from.id)!,
    to: positions.get(e.to.id)!,
  }));
  function move(a: Vertex, b: Vertex, length: number, strength: number) {
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    const amount = ((d - length) * strength) / d;
    a.x += dx * amount;
    a.y += dy * amount;
    b.x -= dx * amount;
    b.y -= dy * amount;
  }
  const rounds = points.length > 500 ? 32 : 90;
  for (let i = 0; i < rounds; i++) {
    const grid = new Map<number, Vertex[]>();
    for (const { from, to } of lines)
      move(from, to, 148, 0.16 * (1 - i / rounds));
    for (const point of points) {
      const x = Math.floor(point.x / 144),
        y = Math.floor(point.y / 144);
      for (let a = x - 1; a <= x + 1; a++)
        for (let b = y - 1; b <= y + 1; b++) {
          const cell = grid.get(a * 100000 + b);
          if (cell)
            for (const other of cell) {
              if (Math.hypot(point.x - other.x, point.y - other.y) < 144)
                move(point, other, 144, 0.43);
            }
        }
      const key = x * 100000 + y;
      const cell = grid.get(key) ?? [];
      cell.push(point);
      grid.set(key, cell);
    }
  }
  return { points, lines, positions };
}

// Group endpoints by card and side. Keep their order aligned with the other
// ends of the curves so neighboring links don't share one attachment point.
export function edgePorts(lines: Edge[], width: number, height: number) {
  const offsets = lines.map<[number, number]>(() => [0, 0]);
  if (!width) return offsets;
  const groups = new Map<
    string,
    { index: number; end: number; position: number; span: number }[]
  >();
  lines.forEach(({ from, to }, index) => {
    const horizontal =
      Math.abs(from.x - to.x) * height >= Math.abs(from.y - to.y) * width;
    for (const [end, node, other] of [
      [0, from, to],
      [1, to, from],
    ] as const) {
      const key = JSON.stringify([
        node.id,
        horizontal,
        Math.sign(horizontal ? other.x - node.x : other.y - node.y),
      ]);
      const group = groups.get(key) ?? [];
      group.push({
        index,
        end,
        position: horizontal ? other.y : other.x,
        span: horizontal ? height : width,
      });
      groups.set(key, group);
    }
  });
  for (const group of groups.values()) {
    group.sort((a, b) => a.position - b.position);
    const gap = Math.min(
      24,
      (group[0].span - 16) / Math.max(1, group.length - 1),
    );
    group.forEach(({ index, end }, i) => {
      offsets[index][end] = (i - (group.length - 1) / 2) * gap;
    });
  }
  return offsets;
}

// Connect the facing sides of two node boxes. Keep vertical runs out of labels.
export function connector(
  x: number,
  y: number,
  u: number,
  v: number,
  width: number,
  height: number,
  [first, last] = [0, 0],
  gap = 0,
) {
  const dx = u - x,
    dy = v - y;
  const horizontal = Math.abs(dx) * height >= Math.abs(dy) * width;
  const offsetX = horizontal ? Math.sign(dx) * (width / 2 + gap) : 0;
  const offsetY = horizontal ? 0 : Math.sign(dy) * (height / 2 + gap);
  const start = horizontal
    ? [x + offsetX, y + first]
    : [x + first, y + offsetY];
  const end = horizontal ? [u - offsetX, v + last] : [u + last, v - offsetY];
  const midX = (x + u) / 2,
    midY = (y + v) / 2;
  const controls = horizontal
    ? [midX, start[1], midX, end[1]]
    : [start[0], midY, end[0], midY];
  return { start, end, path: "M" + start + " C" + controls + " " + end };
}
