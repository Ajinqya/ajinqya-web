import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
// Use the existing TypeScript compiler without adding a separate test runtime.
function loadSource(path, imports = {}) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText;
  const exports = {};
  new Function("require", "exports", compiled)((name) => imports[name] ?? require(name), exports);
  return exports;
}
const brand = loadSource("../src/lib/brand.ts");
const foundations = loadSource("../src/lib/color-foundations.ts", { "@/lib/brand": brand });
const appearance = loadSource("../src/lib/appearance.ts", {
  "./brand": brand,
  "./color-foundations": foundations,
});

const colors = loadSource("../src/lib/studio-colors.ts");
const wb = loadSource("../src/lib/workbench-foundations.ts", {
  "./icon-drawings": { iconNames: Object.keys(require("../src/lib/icon-paths.json")) },
  "./studio-colors": colors,
  "./appearance": appearance,
  "./brand": brand,
  "./color-foundations": foundations,
});
const studio = loadSource("../src/lib/design-studio.ts", {
  "./studio-colors": colors,
  "./workbench-foundations": wb,
  "./appearance": appearance,
});
export { loadSource, brand, foundations, appearance, colors, wb, studio };
