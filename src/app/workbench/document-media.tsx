import { closeHistory } from "@tiptap/pm/history";
import { dropColumn } from "./column-drop";
import { TextSelection } from "@tiptap/pm/state";
import { createContext, useContext } from "react";
import { Node, NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { Column, Columns } from "./document-columns";
import { mediaId, Preview } from "./media";
import type { Attachment, EntryMeta, ImageLayout } from "./store";

export type DocumentMedia = {
  files: (Attachment | File)[];
  images?: EntryMeta["images"];
  adjust?: (id: string, layout: ImageLayout) => void;
  removable?: boolean;
};

export const MediaContext = createContext<DocumentMedia>({ files: [] });

// Resolve only attachments on this entry. Never store a blob URL in the document.
function MediaView({ node, getPos, editor, updateAttributes }: ReactNodeViewProps) {
  const media = useContext(MediaContext);
  const id = node.attrs.id;
  const layout: ImageLayout = node.attrs.layout ?? media.images?.[id] ?? {};
  const file = media.files.find(candidate => mediaId(candidate) === id);
  const pos = getPos();
  const { doc } = editor.state;
  const here = pos === undefined ? null : doc.resolve(pos);
  const stacked = here?.parent.type.name === Column.name;
  const row = here?.parent.type.name === Columns.name ? here.parent : null;
  // A blank paragraph between two pictures is spacing, never skip actual text.
  let start = here?.pos ?? 0;
  let previous = here?.nodeBefore;
  while (previous?.type.name === "paragraph" && !previous.content.size) {
    start -= previous.nodeSize;
    previous = doc.resolve(start).nodeBefore;
  }
  const beside = previous?.type.name === MediaBlock.name && media.files.some(
    item => mediaId(item) === previous.attrs.id && item.type.startsWith("image/"));
  const extend = previous?.type.name === Columns.name && previous.childCount < 3;
  function writeBeside(left: boolean) {
    if (!here || editor.state.doc !== doc || here.depth !== 0) return;
    const { schema, tr } = editor.state;
    const text = schema.nodes[Column.name].createChecked(null, schema.nodes.paragraph.create());
    const width = layout.width ?? 50;
    const widths = left ? [100 - width, width] : [width, 100 - width];
    const pair = schema.nodes[Columns.name].createChecked({ widths }, left ? [text, node] : [node, text]);
    tr.replaceWith(here.pos, here.pos + node.nodeSize, pair);
    tr.setSelection(TextSelection.create(tr.doc, here.pos + 3 + (left ? 0 : node.nodeSize)));
    editor.view.dispatch(tr);
    editor.view.focus();
  }
  const flat = (child: typeof node) => child.type.name === Column.name ? [...child.content.content] : [child];
  const mixed = row?.content.content.some(child => child.type.name === Column.name);
  function arrange() {
    if (!here || editor.state.doc !== doc) return;
    const tr = editor.state.tr;
    if (row) {
      tr.replaceWith(here.before(), here.after(), row.content.content.flatMap(flat));
    } else if (previous && (beside || extend)) {
      const children = extend ? [...previous.content.content, node] : [previous, node];
      const group = editor.schema.nodes[Columns.name].create(null, children);
      tr.replaceWith(start - previous.nodeSize, here.pos + node.nodeSize, group);
    }
    editor.view.dispatch(tr);
  }
  return (
    <NodeViewWrapper contentEditable={false}>
      {file ? (
        <Preview inColumn={!!row || stacked} file={file} layout={layout}
          beside={media.adjust && file.type.startsWith("image/") && here?.depth === 0 ? writeBeside : undefined}
          arrange={media.adjust && !stacked && (row || (file.type.startsWith("image/") && (beside || extend)))
            ? { label: mixed ? "Stack columns" : row ? "Stack images" : "Place beside previous image", run: arrange }
            : undefined}
          adjust={media.adjust && (value => node.attrs.layout
            ? updateAttributes({ layout: value }) : media.adjust?.(id, value))}
          remove={media.removable ? () => {
            const at = getPos();
            if (at === undefined) return;
            const { tr } = editor.state;
            const target = tr.doc.resolve(at);
            if (target.depth && target.node(1).type.name === Columns.name) {
              dropColumn(editor, target.index(0), { discard: true, to: target.index(0),
                sourceColumn: target.index(1), sourceBlock: target.depth > 1 ? target.index(2) : 0 });
            } else {
              editor.view.dispatch(closeHistory(tr).delete(at, at + node.nodeSize));
            }
            editor.view.focus();
          } : undefined} />
      ) : <span>Attachment unavailable</span>}
    </NodeViewWrapper>
  );
}

export const MediaBlock = Node.create({
  name: "workbenchMedia",
  group: "block",
  atom: true,
  addAttributes: () => ({ id: { default: null }, layout: { default: null } }),
  renderHTML: () => ["div", { "data-workbench-media": "" }],
  addNodeView: () => ReactNodeViewRenderer(MediaView),
});
