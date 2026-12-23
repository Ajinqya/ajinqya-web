import { Icon } from "@/components/ui/icon";
import { Button } from "./button";
import { Tooltip } from "./controls";
import s from "./workspace.module.css";

const marks = [
  ["Bold", "bold", "letter-b"],
  ["Italic", "italic", "letter-i"],
  ["Underline", "underline", "letter-u"],
  ["Heading", "heading", "letter-h"],
  ["Bullets", "bulletList", "bullet-list"],
  ["Numbered list", "orderedList", "numbered-list"],
  ["Quote", "blockquote", "quotation-marks"],
  ["Code", "code", "angle-brackets"],
  ["Link", "link", "chain-link"],
] as const;
type Mark = typeof marks[number][1];

export function FormattingToolbar({ active, actions, state, createTodo }: {
  createTodo?: () => void;
  active: (mark: Mark) => boolean;
  actions?: Record<Mark, () => void>;
  state?: string;
}) {
  return (
    <div className={s.toolbar}>
      {marks.map(([label, mark, icon]) => (
        <Tooltip key={mark} label={label}>
          <Button size="md" aria-label={label} aria-pressed={active(mark)}
            data-state={mark === "bold" ? state : undefined}
            onMouseDown={e => e.preventDefault()} onClick={actions?.[mark]}
            leading={<Icon name={icon} size={16} />} />
        </Tooltip>
      ))}
      {createTodo && <Tooltip label="Create to-do from selection">
        <Button aria-label="Create to-do from selection" leading={<Icon name="circle-check" size={16} />}
          onPointerDown={e => e.preventDefault()} onClick={createTodo} />
      </Tooltip>}
    </div>
  );
}
