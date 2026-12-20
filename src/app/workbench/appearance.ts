import { useMemo, useState } from "react";
import { workbenchDirection, type Revision } from "@/lib/design-studio";
import { productTheme } from "@/lib/product-theme";
import type { Changes } from "@/lib/workbench-foundations";

type Study = Pick<Revision, "direction" | "parent" | "rationale">;

// Design System edits stay in memory. Only an explicit preview can replace
// the product defaults, and never on the sign-in or editor surface.
export function useAppearance(workspace = false) {
  const [study, tryDirection] = useState<Study | null>(null);
  const trial = study?.direction;
  const direction = workspace && trial ? trial : workbenchDirection;
  const appearance = useMemo(() => productTheme("workbench", direction), [direction]);
  return { ...appearance, trial, study, tryDirection };
}

export type WorkbenchTheme = ReturnType<typeof useAppearance>;
export type Theme = WorkbenchTheme & {
  changes: Changes;
  stage: (changes: Changes) => void;
  dark: boolean;
};
