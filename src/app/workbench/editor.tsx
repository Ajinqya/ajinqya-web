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

export function Editor({
  body,
  doc,
  change,
}: {
  body: string;
  doc?: JSONContent;
  change?: (value: string, doc: JSONContent) => void;
}) {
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
      content: body
        .split("\n")
        .map((text) => ({
          type: "paragraph",
          content: text ? [{ type: "text", text }] : [],
        })),
    },
    editorProps: change ? {
      attributes: {
        "aria-label": "Note body",
        role: "textbox",
        "aria-multiline": "true",
        "data-empty": "Start a note…",
      },
    } : {},
    editable: Boolean(change),
    autofocus: change ? "end" : false,
    onUpdate: ({ editor }) =>
      change?.(editor.getText({ blockSeparator: "\n" }), editor.getJSON()),
  });
  if (!editor) return null;
  if (!change) return <EditorContent editor={editor} className={styles.rich} />;
  function link() {
    if (!editor) return;
    const href = prompt(
      "Link URL",
      editor.getAttributes("link").href ?? "https://",
    );
    if (href === null) return;
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!href) chain.unsetLink().run();
    else if (/^https?:\/\//i.test(href)) chain.setLink({ href }).run();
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
    ["Link", "link", Link01Icon, link],
  ] as const;
  return (
    <>
      <div className={styles.toolbar}>
        {commands.map(([label, mark, icon, run]) => (
          <button
            type="button"
            key={mark}
            aria-label={label}
            title={label}
            aria-pressed={editor.isActive(mark)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={run}
          >
            <HugeiconsIcon icon={icon} size={17} />
          </button>
        ))}
      </div>
      <EditorContent editor={editor} className={styles.rich} />
    </>
  );
}
