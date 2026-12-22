import { MarkdownManager } from "@tiptap/markdown";
import type { JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

const markdown = new MarkdownManager({ extensions: [StarterKit] });

// Markdown is portable. Keep column layout in the existing note document.
export function exportPage(doc: JSONContent) {
  const content = doc.content?.flatMap((block) =>
    block.type === "workbenchColumns"
      ? (block.content?.flatMap((column) => column.content ?? []) ?? [])
      : [block],
  );
  return markdown.serialize({ ...doc, content });
}

export function openPage(text: string, doc?: JSONContent) {
  if (doc && exportPage(doc) === text) return doc;
  return text ? markdown.parse(text) : undefined;
}
