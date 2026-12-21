import { useId, useLayoutEffect, useRef, useState } from "react";
import { Node, NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer,
  type JSONContent, type ReactNodeViewProps } from "@tiptap/react";
import { navigationRecipes } from "@/lib/workbench-foundations";
import { useControlChanges } from "./controls";
import { ResizeHandle } from "./resize-handle";
import s from "./workspace.module.css";

const gap = 56;
const minimum = 128;

function ColumnView({ node, editor, updateAttributes }: ReactNodeViewProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [width, measure] = useState(0);
  const [draft, preview] = useState<number[]>();
  const dragging = useRef(false);
  const { resizeHandle } = navigationRecipes(useControlChanges());
  useLayoutEffect(() => {
    const element = ref.current!;
    const observer = new ResizeObserver(([entry]) => measure(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const count = node.childCount;
  const available = width - gap * (count - 1);
  const stack = available < count * minimum;
  const saved: number[] = draft ?? node.attrs.widths;
  const weights = Array.isArray(saved) && saved.length === count &&
    saved.every(n => Number.isFinite(n) && n > 0) ? saved : Array<number>(count).fill(1);
  const total = weights.reduce((a, b) => a + b, 0);
  const sizes = weights.map(value => available * value / total);
  // Redistribute excess from wider columns when the sheet narrows.
  if (!stack) {
    const extra = sizes.reduce((sum, n) => sum + Math.max(0, n - minimum), 0);
    if (extra) sizes.forEach((n, i) => {
      sizes[i] = minimum + Math.max(0, n - minimum) * (available - count * minimum) / extra;
    });
  }
  return (
    <NodeViewWrapper className={s.columns} ref={ref} id={id} data-columns="">
      <NodeViewContent className={s.columnGrid} style={{
        gap: stack ? "var(--space-3)" : gap,
        gridTemplateColumns: stack ? "minmax(0, 1fr)" : sizes.map(n => n + "px").join(" "),
      }} />
      {!stack && editor.isEditable && sizes.slice(0, -1).map((size, i) => (
        <div key={i} className={s.columnBoundary} contentEditable={false}
          style={{ left: sizes.slice(0, i + 1).reduce((a, b) => a + b) + gap * (i + .5) }}
          onPointerDownCapture={event => { dragging.current = event.button === 0 && event.isPrimary; }}
          onPointerCancelCapture={() => { dragging.current = false; preview(undefined); }}
          onLostPointerCapture={() => {
            if (dragging.current && draft) updateAttributes({ widths: draft });
            dragging.current = false;
            preview(undefined);
          }}>
          <ResizeHandle label={"Resize column " + (i + 1)} controls={id}
            settings={resizeHandle} width={size} min={minimum}
            max={Math.floor(size + sizes[i + 1] - minimum)}
            onChange={next => {
              const widths = sizes.slice();
              widths[i] = next;
              widths[i + 1] += size - next;
              if (dragging.current) preview(widths);
              else updateAttributes({ widths });
            }} />
        </div>
      ))}
    </NodeViewWrapper>
  );
}

export const Column = Node.create({
  name: "workbenchColumn",
  content: "(paragraph | heading | bulletList | orderedList | codeBlock | blockquote | horizontalRule | workbenchMedia)+",
  isolating: true,
  renderHTML: () => ["div", { class: s.textColumn }, 0],
});

export const Columns = Node.create({
  name: "workbenchColumns",
  group: "block",
  content: "(workbenchColumn | workbenchMedia){2,3}",
  isolating: true,
  addAttributes: () => ({ widths: { default: null } }),
  renderHTML: () => ["div", { "data-columns": "" }, 0],
  addNodeView: () => ReactNodeViewRenderer(ColumnView),
});

// Convert the earlier image-only layouts in memory. Opening a note never writes it.
export function readColumns(doc?: JSONContent): JSONContent | undefined {
  if (!doc?.content) return doc;
  return { ...doc, content: doc.content.map(block => {
    if (block.type === "workbenchImageRow") return { ...block, type: Columns.name };
    if (block.type !== "workbenchMediaText" || !block.content?.length) return block;
    const [image, ...content] = block.content;
    const text = { type: Column.name, content };
    return { type: Columns.name, content: block.attrs?.left ? [text, image] : [image, text] };
  }) };
}
