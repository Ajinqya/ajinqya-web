import { createContext, useContext, useId, type CSSProperties, type ReactNode } from "react";
import { navigationRecipes, type AccordionLevel, type Changes } from "@/lib/workbench-foundations";
import { Icon, type IconName } from "@/components/ui/icon";
import s from "./workspace.module.css";

const Group = createContext({ recipes: navigationRecipes({}).accordion, id: "", nested: false });

export function AccordionGroup({ changes, children }: { changes: Changes; children: ReactNode }) {
  const id = useId();
  return <Group.Provider value={{ id, recipes: navigationRecipes(changes).accordion, nested: false }}>
    {children}
  </Group.Provider>;
}

// Each parent gives its immediate children a private native disclosure group.
export function Accordion({ label, level, children, defaultOpen, icon, iconSize, iconPosition, preferred, className, onToggle }: {
  label: ReactNode;
  className?: string;
  onToggle?: (open: boolean) => void;
  level?: AccordionLevel;
  children: ReactNode;
  defaultOpen?: boolean;
  icon?: IconName | null;
  iconSize?: number;
  iconPosition?: "Start" | "End";
  preferred?: boolean;
}) {
  const { recipes, id, nested } = useContext(Group);
  const childId = useId();
  const depth = level ?? (nested ? "category" : "section");
  const r = recipes[depth];
  const glyph = icon === undefined ? r.glyph : icon;
  const open = defaultOpen ?? (r.expanded && (!r.exclusive || preferred !== false));
  return (
    <details className={[s.accordion, className].filter(Boolean).join(" ")}
      onToggle={onToggle && (event => onToggle(event.currentTarget.open))} data-level={depth} open={open}
      name={r.exclusive ? id : undefined}>
      <summary data-placement={iconPosition ?? r.placement}
        style={iconSize === undefined ? undefined : { "--chevron": iconSize + "px" } as CSSProperties}>
        {label}{glyph && <Icon name={glyph} size={iconSize ?? r.icon} />}
      </summary>
      <Group.Provider value={{ recipes, id: childId, nested: true }}>{children}</Group.Provider>
    </details>
  );
}

// For disclosures with a separate trigger, including actions in a card footer.
export function AccordionPanel({ id, open, children }: { id: string; open: boolean; children: ReactNode }) {
  return (
    <div data-disclosure="" id={id} className={s.accordionPanel} data-open={open} inert={!open}>
      <div>{children}</div>
    </div>
  );
}
