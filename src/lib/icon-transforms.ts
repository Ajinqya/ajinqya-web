// Each absolute moveto starts a selectable contour. Keep the registry's
// restricted grammar explicit: one command per segment, axis-aligned arcs.
export type Transform = { x: number; y: number; sx: number; sy: number; hidden: boolean };
export type Frame = { from: number; parts: Transform[] };
export type Source = { path: string; grid: number };
export type Bounds = { x: number; y: number; width: number; height: number };

export const sizes = [14, 16, 18, 20];
const identity: Transform = { x: 0, y: 0, sx: 1, sy: 1, hidden: false };
const arity: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6, A: 7, Z: 0 };

export function initialFrame(source: Source, from: number): Frame {
  return { from, parts: source.path.split("M").slice(1).map(() => ({ ...identity })) };
}

export function round(value: number) {
  return Number(value.toFixed(6));
}

function transformPath(path: string, part: Transform, ratio: number) {
  const { sx, sy, x, y } = part;
  if (ratio === 1 && sx === 1 && sy === 1 && !x && !y) return path;
  return path.replace(/([a-z])([^a-z]*)/gi, (_, command: string, args: string) => {
    const op = command.toUpperCase();
    const values = (args.match(/-?(?:\d*\.)?\d+/g) ?? []).map(Number);
    if (values.length !== arity[op] || (op === "A" && values[2] !== 0))
      throw new Error("Unsupported SVG segment: " + command);
    const scaled = values.map((n, i) => {
      if (op === "A" && i >= 2 && i <= 4) return n;
      const horizontal = op === "A" ? i === 0 || i === 5 : op !== "V" && i % 2 === 0;
      const absolute = command === op && (op !== "A" || i >= 5);
      const offset = absolute ? (horizontal ? x : y) : 0;
      return round(n * ratio * (horizontal ? sx : sy) + offset);
    });
    return command + scaled.join(" ");
  });
}

// Transform geometry rather than the SVG element so the stroke stays 1px.
export function contours(source: Source, size: number, frame: Frame) {
  const paths = source.path.trim().split(/(?=M)/);
  if (paths.length !== frame.parts.length) throw new Error("Path count changed");
  return paths.map((path, i) => transformPath(path.trim(), frame.parts[i], size / source.grid));
}

export function resultPath(source: Source, size: number, frame: Frame) {
  return contours(source, size, frame).filter((_, i) => !frame.parts[i].hidden).join("");
}

export function changeParts(frame: Frame, ids: number[], update: (p: Transform) => Transform): Frame {
  return { ...frame, parts: frame.parts.map((p, i) => ids.includes(i) ? update(p) : p) };
}

export function move(frame: Frame, ids: number[], dx: number, dy: number) {
  return changeParts(frame, ids, p => ({ ...p, x: round(p.x + dx), y: round(p.y + dy) }));
}

export function scale(frame: Frame, ids: number[], x: number, y: number, sx: number, sy: number) {
  return changeParts(frame, ids, p => ({
    ...p, sx: p.sx * sx, sy: p.sy * sy,
    x: x + (p.x - x) * sx, y: y + (p.y - y) * sy,
  }));
}

export function validFrame(frame: Frame) {
  return !!frame && sizes.includes(frame.from) && Array.isArray(frame.parts)
    && frame.parts.length <= 64 && frame.parts.some(p => p && !p.hidden)
    && frame.parts.every(p => p && typeof p.hidden === "boolean"
      && [p.x, p.y, p.sx, p.sy].every(v => Number.isFinite(v) && Math.abs(v) <= 1000)
      && p.sx >= 0.0001 && p.sy >= 0.0001);
}
