import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { drawing, iconNames, objectName } from "../../../../src/lib/icon-drawings.ts";
import { sizes as fittedSizes } from "../../../../src/lib/icon-transforms.ts";

const [candidate, left, right, ...pixels] = process.argv.slice(2);
// A draft is one local path on one canvas. Allow only the editor's path alphabet in SVG.
const draft = /^M[\d.][\d., AaCcHhLlMQqVvZz-]*$/.test(candidate);
const names = [objectName(left), draft ? "Draft" : objectName(candidate), objectName(right)];
const sizes = pixels.length ? [...new Set(pixels.map(Number))] : fittedSizes;
if (names.some((name, index) => !(draft && index === 1) && !iconNames.includes(name)) ||
    new Set(names).size !== 3 || (draft && sizes.length !== 1) ||
    sizes.some(size => !Number.isInteger(size) || size < 3 || size > 64)) {
  console.error("Use a candidate and two distinct references, followed by optional sizes (3 to 64).");
  console.error("For an SVG path, supply exactly one canvas size.");
  console.error("Example: node .agents/skills/draw-workbench-icon/scripts/compare.mjs tongue Home Stream 14");
  process.exit(1);
}

function source(name, size) {
  return draft && name === "Draft" ? { path: candidate, grid: size } : drawing(name, size);
}

// Compensate for the viewBox scale just as Icon's non-scaling stroke does.
function glyph(name, size) {
  const { path, grid } = source(name, size);
  return `<path d="${path}" transform="scale(${size / grid})" stroke-width="${grid / size}"/>`;
}

function render(width, height, scale, content) {
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg"
    width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}"
    fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round">
    ${content}</svg>`));
}

async function measure(name, size) {
  const scale = 12;
  const alpha = await render(size, size, scale, glyph(name, size)).extractChannel("alpha").raw().toBuffer();
  const rows = Array(size).fill(0);
  const columns = Array(size).fill(0);
  const pitch = size * scale;
  let ink = 0;
  for (let i = 0; i < alpha.length; i++) {
    const coverage = alpha[i] / (255 * scale * scale);
    rows[Math.floor(i / pitch / scale)] += coverage;
    columns[Math.floor(i % pitch / scale)] += coverage;
    ink += coverage;
  }
  if (!ink) throw new Error(`${name} has no visible stroke at ${size}px`);
  const peak = values => Math.max(...values.slice(2).map((v, i) => v + values[i] + values[i + 1]));
  const round = value => Number(value.toFixed(1));
  return { size, name, grid: source(name, size).grid, ink: round(ink),
    threeRows: round(peak(rows)), threeColumns: round(peak(columns)) };
}

const cell = Math.max(40, Math.max(...sizes) + 16);
const half = cell * names.length;
const height = cell * sizes.length;
const measurements = await Promise.all(sizes.flatMap(size => names.map(name => measure(name, size))));
const output = await mkdtemp(join(tmpdir(), "workbench-icons-"));
const rows = sizes.map((size, row) => names.map((name, col) => {
  const inset = Math.round((cell - size) / 2);
  return `<g transform="translate(${col * cell + inset} ${row * cell + inset})">${glyph(name, size)}</g>`;
}).join("")).join("");
const sheet = [["#f8f8f8", "#343434"], ["#202020", "#eee"]].map(([bg, fg], i) =>
  `<g transform="translate(${i * half} 0)" stroke="${fg}">
    <rect width="${half}" height="${height}" fill="${bg}" stroke="none"/>${rows}</g>`
).join("");

for (const scale of [1, 2]) {
  const file = join(output, `comparison-${scale}x.png`);
  await render(half * 2, height, scale, sheet).png().toFile(file);
  console.log(file);
}
console.log("Light and dark. Left to right:", names.join(", "), "· Top to bottom (px):", sizes.join(", "));
console.log("Ink and peak bands in square pixels. Grid is the source viewBox size.");
console.table(measurements);
