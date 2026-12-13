import Color from "colorjs.io";
import type { Definition } from "@/lib/design-system";

export const neutralSolidIds = ["white-static", "black-static", "neutral-shell-light", "neutral-page-dark", "neutral-raised-dark"];
export const isActiveGrey = (entry: Definition) => entry.family === "grey";

export function nameGreyDefinitions(definitions: Definition[]): Definition[] {
  const taken = new Set(definitions.map((entry) => entry.name));
  // Release the old generated names before naming the physical stops.
  const restored = definitions.map((entry) => {
    if (!(neutralSolidIds.includes(entry.id) || entry.neutralScale && !entry.neutralScale.alpha)
      || !/^grey-\d+$/.test(entry.name) || taken.has(entry.id)) return entry;
    taken.delete(entry.name);
    taken.add(entry.id);
    return { ...entry, name: entry.id };
  });
  return restored.map((entry) => {
    let name = entry.name;
    if (isActiveGrey(entry) && name === `legacy-grey-${entry.step}`) name = `grey-${entry.step}`;
    if (entry.neutralScale?.alpha && name === entry.id) {
      const color = new Color(String(entry.value)).to("srgb");
      name = `${color.coords[0]! > 0.5 ? "white" : "black"}-a${String(Math.round(color.alpha * 1000)).padStart(3, "0")}`;
    }
    if (name === entry.name || taken.has(name)) return entry;
    taken.add(name);
    return { ...entry, name, aliases: [...new Set([...(entry.aliases ?? []), entry.name])] };
  });
}
