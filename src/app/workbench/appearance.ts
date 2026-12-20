import { useMemo, useState, type CSSProperties } from "react";
import { resolveDirection, variables, workbenchDirection, type Revision } from "@/lib/design-studio";
import type { Changes } from "@/lib/workbench-foundations";

type Study = Pick<Revision, "direction" | "parent" | "rationale">;

// Design System edits stay in memory. Only an explicit preview can replace
// the product defaults, and never on the sign-in or editor surface.
export function useAppearance(workspace = false) {
  const [study, tryDirection] = useState<Study | null>(null);
  const trial = study?.direction;
  const direction = workspace && trial ? trial : workbenchDirection;
  const appearance = useMemo(() => {
    const { pair } = resolveDirection(direction);
    const style = { ...variables(direction, pair, "light"), colorScheme: "light" } as CSSProperties;
    return { style, components: direction.changes, pair };
  }, [direction]);
  return { ...appearance, trial, study, tryDirection };
}

export type WorkbenchTheme = ReturnType<typeof useAppearance>;
export type Theme = WorkbenchTheme & {
  changes: Changes;
  stage: (changes: Changes) => void;
  dark: boolean;
};
