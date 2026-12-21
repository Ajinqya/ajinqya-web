import type { Editor } from "@tiptap/react";
import { closeHistory } from "@tiptap/pm/history";
import type { EntryMeta } from "./store";
import { Fragment, type Node } from "@tiptap/pm/model";
import { Selection } from "@tiptap/pm/state";
import type { MenuAction } from "./menu";

const formats = [
  ["paragraph", "Paragraph", "letters-aa"],
  ["h1", "Heading 1", "letter-h"],
  ["h2", "Heading 2", "letter-h"],
  ["bulletList", "Bullets", "bullet-list"],
  ["orderedList", "Numbered list", "numbered-list"],
  ["blockquote", "Quote", "quotation-marks"],
  ["codeBlock", "Code block", "angle-brackets"],
] as const;
type Format = typeof formats[number][0];
type Target = { index: number; listIndex: number | null; column: number | null; part: number };
const isList = (node: Node) => ["orderedList", "bulletList"].includes(node.type.name);

// The caret may be in another block. Resolve the grip path against the document
// that opened the menu, including individual list items and column children.
export function blockActions(editor: Editor, { index, listIndex, column, part }: Target, images?: EntryMeta["images"]): MenuAction[] {
  const { doc, schema } = editor.state;
  const types = schema.nodes;
  const root = doc.maybeChild(listIndex ?? index);
  if (!root) return [];
  const start = doc.resolve(0).posAtIndex(listIndex ?? index);
  let from = start;
  if (listIndex !== null) {
    if (!isList(root) || !root.maybeChild(index)) return [];
    from = doc.resolve(start + 1).posAtIndex(index);
  } else if (column !== null) {
    const cell = root.maybeChild(column);
    if (!cell || root.type !== types.workbenchColumns) return [];
    from = doc.resolve(start + 1).posAtIndex(column);
    if (cell.type === types.workbenchColumn) {
      if (!cell.maybeChild(part)) return [];
      from = doc.resolve(from + 1).posAtIndex(part);
    }
  }
  const block = doc.nodeAt(from)!;
  const end = from + block.nodeSize;
  function replace(a: number, b: number, nodes: Node[], cursor: number) {
    if (!editor.isEditable || editor.state.doc !== doc) return;
    const tr = closeHistory(editor.state.tr).replaceWith(a, b, nodes);
    tr.setSelection(Selection.near(tr.doc.resolve(cursor), -1));
    editor.view.dispatch(tr.scrollIntoView());
    // Keyboard input (including undo) must work during the menu exit animation.
    editor.view.focus();
  }
  // Share attachment bytes, but snapshot the presentation for each copied
  // image, including images inside a whole duplicated row.
  function copy(node: Node): Node {
    if (node.type === types.workbenchMedia) {
      const layout = node.attrs.layout ?? images?.[node.attrs.id] ?? {};
      return node.type.createChecked({ ...node.attrs, layout });
    }
    return node.isLeaf ? node : node.copy(Fragment.fromArray(node.content.content.map(copy)));
  }
  function duplicate() {
    // An image can be a direct child of the row. Stack its copy in the
    // same column instead of adding another column and changing the widths.
    if (doc.resolve(from).parent.type === types.workbenchColumns) {
      const stack = types.workbenchColumn.createChecked(null, [block, copy(block)]);
      replace(from, end, [stack], from + stack.nodeSize - 1);
    } else replace(end, end, [copy(block)], end + block.nodeSize);
  }

  const actions: MenuAction[] = [{ label: "Duplicate", icon: "copy", run: duplicate }];
  const name = block.type.name;
  if (!block.isTextblock && !isList(block) && name !== "listItem" && name !== "blockquote") return actions;
  const current = name === "heading" ? "h" + block.attrs.level : name === "listItem" ? root.type.name : name;

  const convert = (format: Format) => {
    if (format === current) return;
    const list = format === "bulletList" || format === "orderedList";
    const items = isList(block) ? [...block.content.content] : [block];
    const output: Node[] = [];
    const entries: Node[] = [];
    for (const item of items) {
      const children = item.isTextblock ? [item] : [...item.content.content];
      const first = children[0];
      if (!first?.isTextblock) return;
      const paragraph = types.paragraph.createChecked(null, first.content);
      if (list) {
        entries.push(types.listItem.createChecked(null, [paragraph, ...children.slice(1)]));
        continue;
      }
      for (const child of children) {
        if (!child.isTextblock) output.push(child);
        else if (format === "codeBlock") {
          const text = child.textBetween(0, child.content.size, "", "\n");
          output.push(types.codeBlock.createChecked(null, text ? schema.text(text) : null));
        } else if (format === "h1" || format === "h2") {
          output.push(types.heading.createChecked({ level: format === "h1" ? 1 : 2 }, child.content));
        } else output.push(types.paragraph.createChecked(null, child.content));
      }
    }
    const result = list ? [types[format].createChecked(null, entries)] :
      format === "blockquote" ? [types.blockquote.createChecked(null, output)] : output;
    const size = result.reduce((sum, node) => sum + node.nodeSize, 0);
    if (listIndex === null) return replace(from, end, result, from + size);

    // Split around just the selected item, keeping the original numbering.
    const siblings = root.content.content;
    const before = index ? [root.type.createChecked(root.attrs, siblings.slice(0, index))] : [];
    const attrs = root.type === types.orderedList ? { ...root.attrs, start: root.attrs.start + index + 1 } : root.attrs;
    const after = index + 1 < siblings.length ? [root.type.createChecked(attrs, siblings.slice(index + 1))] : [];
    replace(start, start + root.nodeSize, [...before, ...result, ...after], start + (before[0]?.nodeSize ?? 0) + size);
  };
  actions.unshift({
    label: "Turn into", icon: "arrow-turn-left",
    submenu: formats.map(([format, label, icon]) => ({
      label, icon, selected: format === current, run: () => convert(format),
    })),
  });
  return actions;
}
