import { closeHistory } from "@tiptap/pm/history";
import type { EntryMeta } from "./store";
import { blockActions } from "./block-actions";
import { Menu } from "./menu";
import { dropColumn } from "./column-drop";
import { navigationRecipes, resizeVariables } from "@/lib/workbench-foundations";
import { useControlChanges } from "./controls";
import type { CSSProperties } from "react";
import { cellBlocks, rowCells, startBlockDrag } from "./block-drag";
import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { Selection } from "@tiptap/pm/state";
import s from "./workspace.module.css";

export function BlockGrip({ editor, images }: { editor: Editor; images?: EntryMeta["images"] }) {
  const [index, select] = useState(0);
  const [listIndex, setList] = useState<number | null>(null);
  const [column, setColumn] = useState<number | null>(null);
  const [part, setPart] = useState(0);
  const gripPress = useRef(false);
  const grip = useRef<HTMLButtonElement>(null);
  const drag = useRef<ReturnType<typeof startBlockDrag> | null>(null);
  const root = editor.view.dom;
  const guide = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const changes = useControlChanges();
  const { resizeHandle } = navigationRecipes(changes);
  function blocks() {
    return Array.from(root.children).filter(el => !el.classList.contains("ProseMirror-gapcursor"));
  }
  useEffect(() => {
    const host = root.closest("article")!;
    function position() {
      const parent = listIndex === null ? root : root.children[listIndex];
      const block = parent?.children[index];
      if (!block || !grip.current) return;
      const cell = column === null ? undefined : rowCells(block)[column];
      const active = cell ? cellBlocks(cell)[part] ?? cell : block;
      const box = active.getBoundingClientRect();
      const origin = root.getBoundingClientRect();
      grip.current.toggleAttribute("data-inner", box.left > origin.left + 32 && column !== null);
      grip.current.style.top = box.top - origin.top + "px";
      // List markers sit outside the li content rectangle.
      const left = listIndex === null ? box.left : parent.getBoundingClientRect().left;
      grip.current.style.right = origin.right - left + 8 + "px";
    }
    function hover(e: PointerEvent) {
      if (open || drag.current !== null || e.buttons || grip.current?.contains(e.target as Node)) return;
      const nodes = Array.from(root.children);
      const i = nodes.findIndex(node => node.getBoundingClientRect().bottom >= e.clientY);
      if (i < 0) return;
      const block = nodes[i];
      const cells = rowCells(block);
      const cell = cells.findIndex(el => {
        const rect = el.getBoundingClientRect();
        return e.clientX >= rect.left - 32 && e.clientX <= rect.right &&
          e.clientY >= rect.top && e.clientY <= rect.bottom;
      });
      setColumn(!e.shiftKey && cell >= 0 ? cell : null);
      const hit = cell < 0 ? 0 : cellBlocks(cells[cell]).findIndex(el =>
        el.getBoundingClientRect().bottom >= e.clientY);
      setPart(Math.max(0, hit));
      if (!e.shiftKey && block.matches("ol,ul")) {
        const row = Array.from(block.children).findIndex(item => item.getBoundingClientRect().bottom >= e.clientY);
        if (row >= 0) {
          setList(i);
          select(row);
          return;
        }
      }
      setList(null);
      select(i);
    }
    function follow() {
      if (open || drag.current !== null) return;
      const { $from } = editor.state.selection;
      const list = $from.depth > 1 && ["bulletList", "orderedList"].includes($from.node(1).type.name);
      setColumn($from.depth > 1 && $from.node(1).type.name === "workbenchColumns" ? $from.index(1) : null);
      setPart($from.depth > 2 && $from.node(2).type.name === "workbenchColumn" ? $from.index(2) : 0);
      setList(list ? $from.index(0) : null);
      select($from.index(list ? 1 : 0));
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(root);
    for (const node of root.children) observer.observe(node);
    root.querySelectorAll("li, ." + s.textColumn + " > *").forEach(item => observer.observe(item));
    function grabMedia(event: PointerEvent) {
      if (event.button !== 0 || !event.isPrimary || event.pointerType === "touch" ||
        drag.current || !grip.current || !guide.current || !(event.target instanceof HTMLElement)) return;
      const frame = event.target.closest("." + s.mediaFrame);
      if (!frame || event.target.closest("button, a, [role=slider], audio, video")) return;
      const nodes = Array.from(root.children);
      const i = nodes.findIndex(node => node.contains(frame));
      if (i < 0 || nodes[i].matches("ol,ul,blockquote")) return;
      const cells = rowCells(nodes[i]);
      const cell = cells.find(el => el.contains(frame));
      const sourceBlock = cell ? cellBlocks(cell).findIndex(el => el.contains(frame)) : 0;
      if (sourceBlock < 0) return;
      setPart(sourceBlock);
      setColumn(cell ? cells.indexOf(cell) : null);
      event.preventDefault();
      event.stopPropagation();
      select(i);
      setList(null);
      grip.current.setPointerCapture(event.pointerId);
      drag.current = startBlockDrag(nodes, i, grip.current, guide.current, event.clientX, event.clientY, cell, sourceBlock);
    }
    root.addEventListener("pointerdown", grabMedia, true);
    host.addEventListener("pointermove", hover);
    editor.on("selectionUpdate", follow);
    editor.on("update", position);
    return () => {
      root.removeEventListener("pointerdown", grabMedia, true);
      host.removeEventListener("pointermove", hover);
      editor.off("selectionUpdate", follow);
      editor.off("update", position);
      observer.disconnect();
    };
  }, [editor, root, index, listIndex, column, part, open]);
  function move(to: number) {
    const { doc, tr } = editor.state;
    const parent = listIndex === null ? doc : doc.maybeChild(listIndex);
    if (!parent || (listIndex !== null && !["bulletList", "orderedList"].includes(parent.type.name))) return;
    if (!editor.isEditable || index >= parent.childCount || to < 0 || to > parent.childCount || to === index || to === index + 1) return;
    const node = parent.child(index);
    // Offsets are in the original document, including the list's opening token.
    const start = listIndex === null ? 0 : doc.resolve(0).posAtIndex(listIndex, 0) + 1;
    const offsets = [start];
    parent.forEach((child, offset) => offsets.push(start + offset + child.nodeSize));
    const from = offsets[index];
    const dest = offsets[to] - (to > index ? node.nodeSize : 0);
    tr.delete(from, from + node.nodeSize).insert(dest, node);
    tr.setSelection(Selection.near(tr.doc.resolve(dest)));
    editor.view.dispatch(tr.scrollIntoView());
    select(to > index ? to - 1 : to);
  }
  const { doc } = editor.state;
  const parent = listIndex === null ? doc : doc.maybeChild(listIndex);
  const cellNode = column === null ? null : doc.maybeChild(index)?.maybeChild(column);
  const current = column === null ? index : part;
  const count = column === null ? parent?.childCount ?? 0 :
    cellNode?.type.name === "workbenchColumn" ? cellNode.childCount : 1;
  function step(delta: number) {
    const next = current + delta;
    if (next < 0 || next >= count) return;
    const slot = next + Number(delta > 0);
    if (column === null) move(slot);
    else {
      dropColumn(editor, index, { to: index, sourceColumn: column, sourceBlock: part,
        inside: { index, column, block: slot } });
      setPart(next);
    }
  }
  function removeBlock() {
    if (!editor.isEditable || !parent || editor.state.doc !== doc) return;
    if (column !== null) {
      dropColumn(editor, index, { to: index, discard: true, sourceColumn: column, sourceBlock: part });
      setColumn(null);
      setPart(0);
    } else {
      const list = listIndex !== null && parent.childCount > 1;
      const start = list ? doc.resolve(0).posAtIndex(listIndex) + 1 : 0;
      const at = list ? index : listIndex ?? index;
      const from = doc.resolve(start).posAtIndex(at);
      const node = (list ? parent : doc).maybeChild(at);
      if (node) editor.view.dispatch(closeHistory(editor.state.tr).delete(from, from + node.nodeSize));
    }
    editor.view.focus();
  }
  function cancel() {
    gripPress.current = false;
    drag.current?.finish();
    drag.current = null;
  }
  useEffect(() => cancel, []);
  return <>
    <div hidden data-drop-guide="" aria-hidden="true" ref={guide} className={s.blockGuide}
      style={resizeVariables(resizeHandle) as CSSProperties} />
    <Menu label="Block actions" align="start" changes={changes} controlled={{ open, setOpen,
        afterSelect: () => { if (!editor.isDestroyed) editor.view.focus(); },
      }}
      actions={[
        ...blockActions(editor, { index, listIndex, column, part }, images),
        { label: "Move up", separate: true, icon: "arrow-up", disabled: current <= 0, run: () => step(-1) },
        { label: "Move down", icon: "arrow-down", disabled: current >= count - 1, run: () => step(1) },
        { label: "Delete", icon: "trash-can", separate: true, run: removeBlock },
      ]}
      trigger={<button ref={grip} type="button" className={s.blockGrip} aria-label="Move block"
      title="Drag to move or click for actions"
      onContextMenu={event => {
        event.preventDefault();
        cancel();
        setOpen(true);
      }}
      onKeyDown={event => {
        if (event.key === "Escape") cancel();
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          step(event.key === "ArrowUp" ? -1 : 1);
        }
      }}
      onPointerDown={e => {
        if (e.button === 2 || (e.button === 0 && e.ctrlKey)) {
          e.preventDefault();
          cancel();
          setOpen(true);
          return;
        }
        if (e.button !== 0) return;
        e.preventDefault();
        const nodes = blocks();
        const source = listIndex ?? index;
        if (!nodes[source] || drag.current || !guide.current) return;
        if (listIndex !== null && !nodes[source].children[index]) return;
        const cell = column === null ? undefined : rowCells(nodes[index])[column];
        if (column !== null && (!cell || !cellBlocks(cell)[part])) return;
        gripPress.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = startBlockDrag(nodes, source, e.currentTarget, guide.current, e.clientX, e.clientY, cell, part, listIndex === null ? undefined : index);
      }}
      onPointerMove={e => drag.current?.update(e.clientX, e.clientY)}
      onPointerUp={e => {
        drag.current?.update(e.clientX, e.clientY);
        drag.current?.finish(drop => {
          gripPress.current = false;
          if (drop.list || drop.side || drop.inside || drop.sourceColumn !== undefined || listIndex !== null) {
            dropColumn(editor, listIndex ?? index, drop);
            setList(null);
            setColumn(null);
            setPart(0);
            select(Math.min(drop.list?.index ?? drop.inside?.index ?? drop.side?.index ?? drop.to, editor.state.doc.childCount - 1));
          }
          else move(drop.to);
        });
        if (gripPress.current) setOpen(true);
        gripPress.current = false;
        drag.current = null;
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}>
      <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true">
        {[3,8,13].flatMap(y => [4,10].map(x => <circle key={x+"-"+y} cx={x} cy={y} r="1.4" fill="currentColor"/>))}
      </svg>
    </button>} />
  </>;
}
