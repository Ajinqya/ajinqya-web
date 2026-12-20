// Resolve the same TypeScript imports Next uses without another bundler.
import { registerHooks } from "node:module";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { fileURLToPath } from "node:url";
import Color from "colorjs.io";

const lib = new URL("../../src/lib/", import.meta.url);
registerHooks({
  resolve(id, context, next) {
    if (context.parentURL?.startsWith(lib.href)) {
      if (id.startsWith("@/lib/")) id = "./" + id.slice(6);
      if (id.startsWith("./") && !/\.(ts|json)$/.test(id)) id += ".ts";
    }
    return next(id, context);
  },
});
const wb = await import(new URL("workbench-foundations.ts", lib));
const { builtins } = await import(new URL("appearance.ts", lib));
const { drawing } = await import(new URL("icon-drawings.ts", lib));
const { baseFamily } = await import(new URL("brand.ts", lib));
const icons = ["check", "chevron-down", "x", "waveform"];
const tabs = wb.tabRecipe({}, "md");
const line = wb.lineTabRecipe({}, "md");
const graphite = builtins.find((theme) => theme.id === "graphite");
const theme = wb.resolveFoundation(graphite, ["#7565ea", "#9484ec"], {});

function colors(mode) {
  const roles = [...wb.roleIds, "opposite-hover", "opposite-pressed"];
  return Object.fromEntries(roles.map((role) => {
    const color = new Color(theme[mode]["--" + role]).to("srgb").toGamut();
    return [role, [...color.coords, color.alpha]];
  }));
}

const envFile = fileURLToPath(new URL("../../.env.local", import.meta.url));
const env = existsSync(envFile) ? parseEnv(readFileSync(envFile, "utf8")) : {};
const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const url = env.NEXT_PUBLIC_SUPABASE_URL;
writeFileSync(process.argv[2], JSON.stringify({
  account: url?.startsWith("https://") && key?.startsWith("sb_publishable_") ? { url, key } : undefined,
  light: colors("light"), dark: colors("dark"),
  family: baseFamily,
  type: Object.fromEntries(wb.steps.map((step) => [step, wb.scale[step][0]])),
  drawings: Object.fromEntries(icons.map((name) => [name, Object.fromEntries(
    [14, 16, 20].map((size) => [size, drawing(name, size)]),
  )])),
  tabs: {
    ...tabs, labelSize: wb.scale[tabs.text.size][0],
    roles: Object.fromEntries(wb.tabPartIds.map((part) => [part, wb.tabRole(part, {})])),
  },
  line: { ...line, labelSize: wb.scale[line.text.size][0] },
  slider: {
    ...wb.sliderDefaults,
    roles: Object.fromEntries(wb.sliderPartIds.map((part) => [part, wb.sliderRole(part, {})])),
  },
  strokeRoles: wb.roleIds.filter((role) => /^(border-|text-(subtle|normal|strong)$|bg-brand-strong$)/.test(role)),
  controls: wb.controlSizes.map((size) => ({
    height: wb.controlHeights[size], padding: wb.buttonDefaults[size].padding,
    label: wb.scale[wb.buttonDefaults[size].text.size][0],
    radius: wb.buttonDefaults[size].radius, icon: wb.buttonDefaults[size].icon,
  })),
  duration: wb.buttonMotion.duration / 1000, press: wb.buttonMotion.press / 100,
  node: process.execPath,
  envFile,
}));
