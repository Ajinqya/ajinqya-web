import type { CSSProperties } from "react";
import { resolveDirection, variables, workbenchDirection, type Direction } from "./design-studio";

// Only reviewed defaults reach the site. Workbench can also preview a draft.
export function productTheme(product: "workbench" | "site", direction: Direction = workbenchDirection): {
  pair: ReturnType<typeof resolveDirection>["pair"];
  components: Direction["changes"];
  style: CSSProperties;
} {
  const { pair, colors } = resolveDirection(direction);
  const mode: "light" | "dark" = product === "site" ? "dark" : "light";
  const base = variables(direction, pair, mode);
  if (product === "workbench") {
    return { pair, components: direction.changes, style: { ...base, colorScheme: mode } };
  }

  // Keep the public page independent of editor and control CSS. Map its
  // dark reading surface to the active neutral ramp, even after a hue rename.
  const neutral = direction.colors && colors?.ramps[direction.colors.ramps.neutral];
  const shared = Object.fromEntries(Object.entries(base).filter(([key]) =>
    /^(--face$|--(?:font|weight|leading|text|space|corner|motion|static)-)/.test(key)
  ));
  const style: CSSProperties & Record<string, string> = {
    ...shared,
    colorScheme: mode,
    "--canvas": neutral?.[100] ?? base["--canvas"],
    "--foreground": neutral?.[40] ?? base["--foreground"],
    "--text-neutral-strong": neutral?.[10] ?? base["--text-neutral-strong"],
    "--dim": neutral?.[50] ?? base["--dim"],
    "--border": neutral?.[80] ?? base["--border"],
    "--link": neutral?.[20] ?? base["--text-neutral-normal"],
    "--link-underline": neutral?.[70] ?? base["--border"],
    "--ring-focus": base["--ring-focus"],
  };
  return { pair, components: direction.changes, style };
}
