import { closeHistory } from "@tiptap/pm/history";
import type { Editor } from "@tiptap/react";
import type { Node } from "@tiptap/pm/model";

export type Side = { index: number; column: number };
export type Slot = Side & { block: number };
export type Drop = { to: number; list?: Slot & { position: number }; sourceItem?: number; discard?: boolean; side?: Side; inside?: Slot; sourceColumn?: number; sourceBlock?: number };

type Cell = { items: Node[]; width: number };

// Resolve both ends against the original row indices. Collapse empty columns
// only once the block has been inserted, including moves within the same row.
export function dropColumn(editor: Editor, from: number, drop: Drop) {
  const { doc, tr, schema } = editor.state;
  const { to, side, inside, sourceColumn, sourceBlock = 0 } = drop;
  const row = schema.nodes.workbenchColumns;
  const column = schema.nodes.workbenchColumn;
  const media = schema.nodes.workbenchMedia;
  const source = doc.maybeChild(from);
  if (!editor.isEditable || !source || (source.type === row) !== (sourceColumn !== undefined)) return;

  const changed = new Map<number, Cell[]>();
  function cells(index: number) {
    const existing = changed.get(index);
    if (existing) return existing;
    const node = doc.child(index);
    const parts = node.type === row ? node.content.content : [node];
    const group = parts.map((part, i) => ({
      items: part.type === column ? [...part.content.content] : [part],
      width: node.attrs.widths?.[i] ?? 1,
    }));
    changed.set(index, group);
    return group;
  }
  const origin = cells(from)[sourceColumn ?? 0];
  const item = origin?.items[sourceBlock];
  if (!item) return;
  const { list, sourceItem } = drop;
  const isList = (node: Node) => node.type === schema.nodes.bulletList || node.type === schema.nodes.orderedList;
  const moving = sourceItem === undefined ? item : item.maybeChild(sourceItem);
  if (!moving || (sourceItem !== undefined && (!isList(item) || moving.type !== schema.nodes.listItem))) return;
  const payload = moving.type === schema.nodes.listItem ? [...moving.content.content] : [moving];
  const sameList = list && list.index === from && sourceItem !== undefined;
  const remaining = item.content.content.filter((_, i) => i !== sourceItem);
  if (!sameList) {
    if (sourceItem !== undefined && remaining.length) origin.items[sourceBlock] = item.type.createChecked(item.attrs, remaining);
    else origin.items.splice(sourceBlock, 1);
  }
  if (list) {
    const target = cells(list.index)[list.column];
    if (!target) return;
    const at = list.block - Number(origin === target && !sameList && sourceBlock < list.block);
    const dest = target.items[at];
    if (!dest || !isList(dest)) return;
    const rows = sameList ? remaining : [...dest.content.content];
    const pos = list.position - Number(sameList && sourceItem < list.position);
    if (pos < 0 || pos > rows.length) return;
    if (isList(moving) || moving.type === schema.nodes.paragraph || moving.type === schema.nodes.listItem) {
      const additions = isList(moving) ? moving.content.content :
        [moving.type === schema.nodes.listItem ? moving : schema.nodes.listItem.createChecked(null, moving)];
      rows.splice(pos, 0, ...additions);
      target.items[at] = dest.type.createChecked(dest.attrs, rows);
    } else {
      // Keep headings, media and other standalone blocks intact between the two runs.
      const attrs = dest.type === schema.nodes.orderedList ? { ...dest.attrs, start: dest.attrs.start + pos } : dest.attrs;
      target.items.splice(at, 1,
        ...(pos ? [dest.type.createChecked(dest.attrs, rows.slice(0, pos))] : []),
        moving,
        ...(pos < rows.length ? [dest.type.createChecked(attrs, rows.slice(pos))] : []));
    }
  } else if (inside) {
    const destination = cells(inside.index)[inside.column];
    if (!destination) return;
    const position = inside.block - Number(origin === destination && sourceBlock < inside.block);
    if (origin === destination && position === sourceBlock) return;
    destination.items.splice(position, 0, ...payload);
  } else if (side) {
    const group = cells(side.index);
    const live = group.filter(cell => cell.items.length);
    if (live.length >= 3) return;
    const width = side.index === from && !origin.items.length ? origin.width
      : live.reduce((sum, cell) => sum + cell.width, 0) / live.length;
    group.splice(side.column, 0, { items: [item], width });
  }

  const blocks: Node[] = [];
  doc.forEach((block, _, i) => {
    if (!drop.discard && !list && !inside && !side && i === to) blocks.push(...payload);
    const group = changed.get(i)?.filter(cell => cell.items.length);
    if (!group) blocks.push(block);
    else if (group.length === 1) blocks.push(...group[0].items);
    else if (group.length) {
      const parts = group.map(({ items }) => items.length === 1 && items[0].type === media
        ? items[0] : column.createChecked(null, items));
      blocks.push(row.createChecked({ widths: group.map(cell => cell.width) }, parts));
    }
  });
  if (!drop.discard && !list && !inside && !side && to === doc.childCount) blocks.push(...payload);

  // Only replace the changed range so the rest of the document keeps its identity.
  let first = 0;
  let end = doc.childCount;
  let last = blocks.length;
  while (first < end && first < last && blocks[first].eq(doc.child(first))) first++;
  while (end > first && last > first && blocks[last - 1].eq(doc.child(end - 1))) { end--; last--; }
  const root = doc.resolve(0);
  if (end !== first || last !== first)
    editor.view.dispatch(closeHistory(tr).replaceWith(root.posAtIndex(first), root.posAtIndex(end), blocks.slice(first, last)));
}
