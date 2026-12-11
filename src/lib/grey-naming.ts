import Color from "colorjs.io";
import type { Definition } from "@/lib/design-system";

export const neutralSolidIds = ["white-static", "black-static", "neutral-shell-light", "neutral-page-dark", "neutral-raised-dark"];
export const isActiveGrey = (entry: Definition) => Boolean(entry.neutralScale && !entry.neutralScale.alpha) || neutralSolidIds.includes(entry.id);

export function nameGreyDefinitions(definitions: Definition[]): Definition[] {
  const ordered = definitions.filter(isActiveGrey).toSorted((a, b) => new Color(String(b.value)).to("oklch").coords[0]! - new Color(String(a.value)).to("oklch").coords[0]!);
  const names = new Map(ordered.map((entry, index) => [entry.id, `grey-${Math.round(index * 1000 / (ordered.length - 1))}`]));
  const taken = new Set<string>();
  return definitions.map((entry) => {
    let name = names.get(entry.id);
    if (entry.family === "grey") name = `legacy-grey-${entry.step}`;
    if (entry.neutralScale?.alpha) {
      const color = new Color(String(entry.value)).to("srgb");
      name = `${color.coords[0]! > 0.5 ? "white" : "black"}-a${String(Math.round(color.alpha * 1000)).padStart(3, "0")}`;
    }
    name ??= entry.name;
    while (taken.has(name)) name += "-source";
    taken.add(name);
    return name === entry.name ? entry : { ...entry, name, aliases: [...new Set([...(entry.aliases ?? []), entry.name])] };
  });
}
