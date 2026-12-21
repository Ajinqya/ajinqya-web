import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { Editor } from "@tiptap/react";
import { ScrollArea } from "./scroll-area";
import styles from "./workspace.module.css";

// The top layer keeps the tools inside the composer's theme but outside its scroll clip.
export function EditorPopover({ editor, children, menuOffset }: {
  editor: Editor;
  children: ReactNode;
  menuOffset?: number;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = panel.current!;
    el.showPopover();
    function position() {
      if (editor.isDestroyed) return;
      const { from, to } = editor.state.selection;
      const start = editor.view.coordsAtPos(from);
      const end = editor.view.coordsAtPos(to);
      const bounds = editor.view.dom.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const gap = menuOffset ?? 6;
      const center = start.top === end.top ? (start.left + end.right) / 2 : start.left;
      const left = menuOffset === undefined ? center - el.offsetWidth / 2 : start.left;
      const above = Math.max(bounds.top, start.top) - el.offsetHeight - gap;
      const below = Math.min(bounds.bottom, end.bottom) + gap;
      el.style.left = Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, left)) + "px";
      el.style.top = Math.max(top + 8, Math.min(bottom - el.offsetHeight - 8,
        above >= top + 8 ? above : below)) + "px";
      el.style.visibility = end.bottom < bounds.top || start.top > bounds.bottom ? "hidden" : "visible";
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(el);
    observer.observe(editor.view.dom);
    editor.on("selectionUpdate", position);
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    window.visualViewport?.addEventListener("resize", position);
    return () => {
      observer.disconnect();
      editor.off("selectionUpdate", position);
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
      window.visualViewport?.removeEventListener("resize", position);
      el.hidePopover();
    };
  }, [editor, menuOffset]);
  return (
    <div ref={panel} popover="manual" className={menuOffset === undefined ? styles.editorPopover : styles.commandPopover}>
      {menuOffset === undefined ? <ScrollArea>{children}</ScrollArea> : children}
    </div>
  );
}
