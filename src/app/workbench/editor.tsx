import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  TextBoldIcon,
  TextItalicIcon,
  TextUnderlineIcon,
  Heading01Icon,
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  TextQuoteIcon,
  CodeIcon,
  Link01Icon,
} from "@hugeicons/core-free-icons";
import styles from "./workspace.module.css";
import { useImperativeHandle, useState, type Ref } from "react";
import { Tooltip, useControlChanges } from "./controls";
import { Input } from "./input";
import { Button } from "./button";
import { dictatedText } from "./entry-views";

export function Editor({
  body,
  doc,
  change,
  insertRef,
  formatting = true,
  placeholder = "What’s on your mind?",
  disabled = false,
}: {
  formatting?: boolean;
  placeholder?: string;
  disabled?: boolean;
  insertRef?: Ref<(text: string) => void>;
  body: string;
  doc?: JSONContent;
  change?: (value: string, doc: JSONContent) => void;
}) {
  const changes = useControlChanges();
  const [url, setUrl] = useState<string | null>(null);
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
    autofocus: change ? "end" : false,
    onUpdate: ({ editor }) =>
      change?.(editor.getText({ blockSeparator: "\n" }), editor.getJSON()),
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
  const commands = [
    [
      "Bold",
      "bold",
      TextBoldIcon,
      () => editor.chain().focus().toggleBold().run(),
    ],
    [
      "Italic",
      "italic",
      TextItalicIcon,
      () => editor.chain().focus().toggleItalic().run(),
    ],
    [
      "Underline",
      "underline",
      TextUnderlineIcon,
      () => editor.chain().focus().toggleUnderline().run(),
    ],
    [
      "Heading",
      "heading",
      Heading01Icon,
      () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    ],
    [
      "Bullets",
      "bulletList",
      LeftToRightListBulletIcon,
      () => editor.chain().focus().toggleBulletList().run(),
    ],
    [
      "Numbered list",
      "orderedList",
      LeftToRightListNumberIcon,
      () => editor.chain().focus().toggleOrderedList().run(),
    ],
    [
      "Quote",
      "blockquote",
      TextQuoteIcon,
      () => editor.chain().focus().toggleBlockquote().run(),
    ],
    ["Code", "code", CodeIcon, () => editor.chain().focus().toggleCode().run()],
    [
      "Link",
      "link",
      Link01Icon,
      () =>
        setUrl(url === null ? (editor.getAttributes("link").href ?? "") : null),
    ],
  ] as const;
  return (
    <>
      <div className={styles.toolbar} hidden={!formatting}>
        {commands.map(([label, mark, icon, run]) => (
          <Tooltip key={mark} label={label}>
            <button
              type="button"
              aria-label={label}
              aria-pressed={editor.isActive(mark)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={run}
            >
              <HugeiconsIcon icon={icon} size={17} />
            </button>
          </Tooltip>
        ))}
      </div>
      {formatting && url !== null && (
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
      <EditorContent editor={editor} className={styles.rich} />
    </>
  );
}
