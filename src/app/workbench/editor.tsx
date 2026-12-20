import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import { EditorPopover } from "./editor-popover";
import StarterKit from "@tiptap/starter-kit";
import { FormattingToolbar } from "./formatting-toolbar";
import styles from "./workspace.module.css";
import { useImperativeHandle, useState, type Ref } from "react";
import { useControlChanges } from "./controls";
import { Input } from "./input";
import { Button } from "./button";
import { dictatedText } from "./entry-views";

export function Editor({
  body,
  doc,
  change,
  insertRef,
  quickSend = false,
  autofocus = true,
  placeholder = "What’s on your mind?",
  disabled = false,
}: {
  quickSend?: boolean;
  autofocus?: boolean;
  placeholder?: string;
  disabled?: boolean;
  insertRef?: Ref<(text: string) => void>;
  body: string;
  doc?: JSONContent;
  change?: (value: string, doc?: JSONContent) => void;
}) {
  const changes = useControlChanges();
  const [url, setUrl] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        link: { openOnClick: !change, defaultProtocol: "https" },
      }),
    ],
    content: doc ?? {
      type: "doc",
      content: body.split("\n").map((text) => ({
        type: "paragraph",
        content: text ? [{ type: "text", text }] : [],
      })),
    },
    editorProps: change
      ? {
          attributes: {
            "aria-label": "Message",
            role: "textbox",
            "aria-multiline": "true",
            "data-empty": placeholder,
          },
        }
      : {},
    editable: Boolean(change) && !disabled,
    autofocus: change && autofocus ? "end" : false,
    onSelectionUpdate: () => {
      setDismissed(false);
      setHighlight(0);
      setUrl(null);
    },
    onUpdate: ({ editor }) => {
      const json = editor.getJSON();
      const plain = json.content?.every(node => node.type === "paragraph" &&
        !node.content?.some(child => child.type !== "text" || child.marks?.length));
      change?.(editor.getText({ blockSeparator: "\n" }), plain ? undefined : json);
    },
  });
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
  if (!change) return <EditorContent editor={editor} className={styles.rich} />;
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
    ["Heading", () => editor.chain().focus().setHeading({ level: 2 }).run()],
    ["Bullets", () => editor.chain().focus().toggleBulletList().run()],
    ["Numbered list", () => editor.chain().focus().toggleOrderedList().run()],
    ["Quote", () => editor.chain().focus().toggleBlockquote().run()],
    ["Code block", () => editor.chain().focus().toggleCodeBlock().run()],
    ["Paragraph", () => editor.chain().focus().clearNodes().run()],
  ] as const;
  const slash = selection.empty && !editor.isActive("codeBlock") &&
    /(?:^|\s)(\/[a-z]*)$/i.exec($from.parent.textBetween(0, $from.parentOffset, "", "\uFFFC"))?.[1];
  const options = slash ? commands.filter(([label]) =>
    label.toLowerCase().startsWith(slash.slice(1).toLowerCase())) : [];
  const index = Math.min(highlight, options.length - 1);
  const open = focused && !disabled && !dismissed && (!selection.empty || index >= 0);
  function choose(i: number) {
    if (!editor || !slash) return;
    editor.commands.deleteRange({ from: from - slash.length, to: from });
    options[i][1]();
    setHighlight(0);
  }
  return (
    <div onFocusCapture={() => setFocused(true)} onBlurCapture={e => {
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
      <EditorContent editor={editor} className={styles.rich} />
      {open && <EditorPopover editor={editor}>
        {slash ? (
          <div className={styles.slash} role="group" aria-label="Formatting commands">
            {options.map(([label], i) => (
              <Button key={label} size="md" data-state={i === index ? "Hover" : undefined}
                aria-current={i === index} onMouseDown={e => e.preventDefault()}
                onPointerMove={() => setHighlight(i)} onClick={() => choose(i)}>{label}</Button>
            ))}
            <span className="sr-only" role="status">{options[index]?.[0]}</span>
          </div>
        ) : url === null ? (
        <FormattingToolbar active={mark => editor.isActive(mark)} actions={{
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
