import type { EditorView } from "@tiptap/pm/view";
import { Selection } from "@tiptap/pm/state";
import { BlockGrip } from "./block-grip";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import { Column, Columns, readColumns } from "./document-columns";
import { MediaBlock, MediaContext, type DocumentMedia } from "./document-media";
import { menuRecipe } from "@/lib/workbench-foundations";
import { Menu } from "./menu";
import { EditorPopover } from "./editor-popover";
import StarterKit from "@tiptap/starter-kit";
import { FormattingToolbar } from "./formatting-toolbar";
import styles from "./workspace.module.css";
import { useImperativeHandle, useReducer, useState, type Ref } from "react";
import { useControlChanges } from "./controls";
import { Input } from "./input";
import { Button } from "./button";
import { dictatedText } from "./entry-views";

// Native smooth scrolling restarts with every keypress. Keep one motion per
// viewport and retarget it only when the caret leaves the comfortable area.
const scrolling = new WeakMap<HTMLElement, { frame: number; target: number }>();
function followCaret(view: EditorView) {
  const viewport = view.dom.closest<HTMLElement>("[data-radix-scroll-area-viewport]");
  if (!viewport) return false;
  const rect = viewport.getBoundingClientRect();
  const caret = view.coordsAtPos(view.state.selection.head);
  const margin = Math.min(64, rect.height / 5);
  const delta = caret.bottom > rect.bottom - margin ? caret.bottom - rect.bottom + margin
    : caret.top < rect.top + margin ? caret.top - rect.top - margin : 0;
  const prior = scrolling.get(viewport);
  const start = viewport.scrollTop;
  const target = Math.max(0, Math.min(start + delta, viewport.scrollHeight - viewport.clientHeight));
  if (prior && Math.abs(prior.target - target) < 1) return true;
  if (prior) cancelAnimationFrame(prior.frame);
  scrolling.delete(viewport);
  if (Math.abs(start - target) < 1) return true;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    viewport.scrollTop = target;
    return true;
  }
  const motion = { target, frame: 0 };
  const time = performance.now();
  let last = start;
  const tick = (now: number) => {
    // A heading jump can start while the last keystroke is still scrolling.
    if (!viewport.isConnected || !view.hasFocus() || Math.abs(viewport.scrollTop - last) > 1) {
      scrolling.delete(viewport);
      return;
    }
    const progress = Math.min(1, Math.max(0, (now - time) / 180));
    viewport.scrollTop = start + (target - start) * (1 - (1 - progress) ** 3);
    last = viewport.scrollTop;
    if (progress < 1) motion.frame = requestAnimationFrame(tick);
    else scrolling.delete(viewport);
  };
  motion.frame = requestAnimationFrame(tick);
  scrolling.set(viewport, motion);
  return true;
}

export function Editor({
  body,
  doc,
  change,
  createTodo,
  insertRef,
  inline = false,
  trailingParagraph = true,
  media,
  pickMedia,
  mediaRef,
  cursorRef,
  initialCursor,
  quickSend = false,
  autofocus = true,
  placeholder = "What’s on your mind?",
  disabled = false,
}: {
  createTodo?: (text: string) => void;
  inline?: boolean;
  trailingParagraph?: boolean;
  media?: DocumentMedia;
  pickMedia?: () => void;
  mediaRef?: Ref<(ids: string[]) => void>;
  cursorRef?: Ref<() => number>;
  initialCursor?: number;
  quickSend?: boolean;
  autofocus?: boolean;
  placeholder?: string;
  disabled?: boolean;
  insertRef?: Ref<(text: string) => void>;
  body: string;
  doc?: JSONContent;
  change?: (value: string, doc: JSONContent | undefined, document: JSONContent) => void;
}) {
  const changes = useControlChanges();
  const [url, setUrl] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [, refreshSelection] = useReducer(value => value + 1, 0);
  const initial = readColumns(doc);
  const tail = initial?.content?.at(-1)?.type;
  if (inline && initial?.content && (tail === MediaBlock.name || tail === Columns.name)) {
    initial.content.push({ type: "paragraph" });
  }
  const editor = useEditor({
    immediatelyRender: false,
    // Page edits already render through changeDocument. Avoid a second synchronous
    // render per transaction when inserting many sections in quick succession.
    shouldRerenderOnTransaction: !inline,
    onTransaction: ({ transaction }) => {
      if (inline && !transaction.docChanged && (transaction.selectionSet || transaction.storedMarksSet)) {
        refreshSelection();
      }
    },
    extensions: [
      MediaBlock,
      Column,
      Columns,
      StarterKit.configure({
        trailingNode: !trailingParagraph ? false : inline ? { notAfter: ["heading"] } : {},
        link: { openOnClick: !change, defaultProtocol: "https" },
      }),
    ],
    content: inline && !body && !doc ? { type: "doc", content: [{ type: "heading", attrs: { level: 1 } }] } : initial ?? {
      type: "doc",
      content: body.split("\n").map((text) => ({
        type: "paragraph",
        content: text ? [{ type: "text", text }] : [],
      })),
    },
    editorProps: change
      ? {
          handleScrollToSelection: inline ? followCaret : undefined,
          handleDOMEvents: {
            mousedown(view, event) {
              if (!inline || event.button || event.target !== view.dom) return false;
              const last = view.dom.lastElementChild;
              if (!last || event.clientY < last.getBoundingClientRect().bottom) return false;
              event.preventDefault();
              view.dispatch(view.state.tr.setSelection(Selection.atEnd(view.state.doc)));
              view.focus();
              return true;
            },
          },
          attributes: {
            "aria-label": inline ? "Note" : "Message",
            role: "textbox",
            "aria-multiline": "true",
            "data-empty": placeholder,
          },
        }
      : {},
    editable: Boolean(change) && !disabled,
    autofocus: change && autofocus ? initialCursor ?? (inline ? false : "end") : false,
    onCreate: ({ editor }) => {
      if (inline && autofocus && initialCursor === undefined) editor.view.dom.focus({ preventScroll: true });
    },
    onSelectionUpdate: () => {
      setDismissed(false);
      setHighlight(0);
      setUrl(null);
    },
    onUpdate: ({ editor }) => {
      const json = editor.getJSON();
      const plain = json.content?.every(node => node.type === "paragraph" &&
        !node.content?.some(child => child.type !== "text" || child.marks?.length));
      change?.(editor.getText({ blockSeparator: "\n" }), plain ? undefined : json, json);
    },
  });
  useImperativeHandle(mediaRef, () => ids => {
    editor?.chain().focus().insertContent(ids.map(id => ({
      type: MediaBlock.name, attrs: { id },
    }))).command(({ tr }) => {
      if (!inline) return true;
      const end = tr.selection.$to;
      const idx = end.index(0);
      const next = tr.doc.maybeChild(idx);
      if (next?.isTextblock) tr.setSelection(Selection.near(tr.doc.resolve(end.posAtIndex(idx, 0) + 1)));
      else if (idx === tr.doc.childCount) {
        tr.insert(tr.doc.content.size, tr.doc.type.schema.nodes.paragraph.create());
        tr.setSelection(Selection.atEnd(tr.doc));
      }
      return true;
    }).run();
  }, [editor, inline]);
  useImperativeHandle(cursorRef, () => () => editor?.state.selection.head ?? 1, [editor]);
  useImperativeHandle(
    insertRef,
    () => (text: string) => {
      editor
        ?.chain()
        .focus()
        .command(({ tr }) => {
          const { $from, $to } = tr.selection;
          tr.insertText(
            dictatedText(
              $from.parent.textBetween(0, $from.parentOffset),
              text,
              $to.parent.textBetween($to.parentOffset, $to.parent.content.size),
            ),
          );
          return true;
        })
        .run();
    },
    [editor],
  );
  if (!editor) return null;
  const content = (
    <MediaContext.Provider value={media ?? { files: [] }}>
      <EditorContent editor={editor} className={styles.rich} />
    </MediaContext.Provider>
  );
  if (!change) return content;
  const href = url?.trim() ?? "";
  const valid = !href || (/^https?:\/\//i.test(href) && URL.canParse(href));
  function applyLink() {
    if (!editor || !valid) return;
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!href) chain.unsetLink().run();
    else chain.setLink({ href }).run();
    setUrl(null);
  }
  function cancelLink() {
    setUrl(null);
    editor?.commands.focus();
  }
  const { selection } = editor.state;
  const { $from, from } = selection;
  const commands = [
    ["Heading 1", "letter-h", () => editor.chain().focus().setHeading({ level: 1 }).run(), "h1"],
    ["Heading 2", "letter-h", () => editor.chain().focus().setHeading({ level: 2 }).run(), "h2"],
    ["Media", "paperclip", () => pickMedia?.(), "image", "file", "video", "audio"],
    ["Divider", "minus", () => editor.chain().focus().setHorizontalRule().run(), "hr"],
    ["Bullets", "bullet-list", () => editor.chain().focus().toggleBulletList().run()],
    ["Numbered list", "numbered-list", () => editor.chain().focus().toggleOrderedList().run()],
    ["Quote", "quotation-marks", () => editor.chain().focus().toggleBlockquote().run()],
    ["Code block", "angle-brackets", () => editor.chain().focus().toggleCodeBlock().run()],
    ["Paragraph", "letters-aa", () => editor.chain().focus().clearNodes().run()],
  ] as const;
  const slash = selection.empty && !editor.isActive("codeBlock") &&
    /(?:^|\s)(\/[a-z0-9]*)$/i.exec($from.parent.textBetween(0, $from.parentOffset, "", "\uFFFC"))?.[1];
  const options = slash ? commands.filter(([label, , , ...aliases]) =>
    (label !== "Media" || pickMedia) &&
    [label, ...aliases].some(name => name.toLowerCase().startsWith(slash.slice(1).toLowerCase()))) : [];
  const index = Math.min(highlight, options.length - 1);
  const open = focused && !editor.isActive(MediaBlock.name) && !disabled && !dismissed && (!selection.empty || index >= 0);
  function choose(i: number) {
    if (!editor || !slash) return;
    editor.commands.deleteRange({ from: from - slash.length, to: from });
    options[i][2]();
    setHighlight(0);
  }
  return (
    <div className={inline ? styles.writing : undefined} onFocusCapture={() => setFocused(true)} onBlurCapture={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) {
        setFocused(false);
        setUrl(null);
      }
    }} onKeyDownCapture={e => {
      if (e.nativeEvent.isComposing || e.defaultPrevented) return;
      if (e.key === "Escape" && open && url === null) {
        e.preventDefault();
        e.stopPropagation();
        setDismissed(true);
        editor.commands.focus();
        return;
      }
      if (!(e.target instanceof HTMLElement && e.target.isContentEditable)) return;
      const submit = e.key === "Enter" && (e.metaKey || e.ctrlKey);
      if (!submit && open && index >= 0 && ["ArrowUp", "ArrowDown", "Enter"].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Enter") choose(index);
        else setHighlight((index + (e.key === "ArrowUp" ? -1 : 1) + options.length) % options.length);
      } else if (submit || (quickSend && !doc && e.key === "Enter" && !e.shiftKey && !e.altKey &&
        !editor.state.storedMarks?.length && selection.empty)) {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.closest("form")?.requestSubmit();
      }
    }}>
      {content}
      {inline && <BlockGrip editor={editor} images={media?.images} />}
      {open && <EditorPopover editor={editor} menuOffset={slash ? menuRecipe(changes).surface.offset : undefined}>
        {slash ? (
          <Menu
            label="Formatting commands"
            changes={changes}
            inline={{ active: index, highlight: setHighlight }}
            actions={options.map(([label, icon], i) => ({ label, icon, run: () => choose(i) }))}
          />
        ) : url === null ? (
        <FormattingToolbar active={mark => editor.isActive(mark)}
          createTodo={createTodo && !selection.empty ? () => {
            const text = editor.state.doc.textBetween(from, selection.to, " ").trim();
            if (text) createTodo(text);
          } : undefined}
          actions={{
          bold: () => editor.chain().focus().toggleBold().run(),
          italic: () => editor.chain().focus().toggleItalic().run(),
          underline: () => editor.chain().focus().toggleUnderline().run(),
          heading: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
          bulletList: () => editor.chain().focus().toggleBulletList().run(),
          orderedList: () => editor.chain().focus().toggleOrderedList().run(),
          blockquote: () => editor.chain().focus().toggleBlockquote().run(),
          code: () => editor.chain().focus().toggleCode().run(),
          link: () => setUrl(editor.getAttributes("link").href ?? ""),
        }} />
      ) : (
        <div className={styles.fieldRow}>
          <label>
            <Input
              changes={changes}
              aria-label="Link URL"
              placeholder="https://"
              value={url}
              autoFocus
              inputMode="url"
              autoComplete="off"
              aria-invalid={!valid}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.nativeEvent.isComposing ||
                  (e.key !== "Enter" && e.key !== "Escape")
                )
                  return;
                e.preventDefault();
                e.stopPropagation();
                if (e.key === "Escape") cancelLink();
                else if (href || editor.isActive("link")) applyLink();
              }}
            />
          </label>
          <Button
            size="sm"
            variant="soft"
            disabled={!valid || (!href && !editor.isActive("link"))}
            onClick={applyLink}
          >
            {!href && editor.isActive("link") ? "Remove" : "Apply"}
          </Button>
          <Button size="sm" onClick={cancelLink}>
            Cancel
          </Button>
        </div>
      )}
      </EditorPopover>}
    </div>
  );
}
