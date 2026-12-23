"use client";

import { useWriterLayout } from "./writer-layout";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { composerInputFont } from "@/lib/workbench-foundations";
import { Button } from "./button";
import { Tooltip, useControlChanges } from "./controls";
import { headerTitle } from "./entry-views";
import { NoteOutline } from "./note-outline";
import { ScrollArea } from "./scroll-area";
import type { Entry } from "./store";
import s from "./workspace.module.css";

function useTitleFit(element: HTMLElement | null) {
  const [fits, setFits] = useState<(text: string) => boolean>();
  useLayoutEffect(() => {
    if (!element) return;
    const context = document.createElement("canvas").getContext("2d");
    if (!context) return;
    const measure = () => {
      const style = getComputedStyle(element);
      context.font = style.font;
      context.letterSpacing = style.letterSpacing;
      const width = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      setFits(() => (text: string) => context.measureText(text).width <= width - 2);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    document.fonts.addEventListener("loadingdone", measure);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", measure);
    };
  }, [element]);
  return fits;
}

export function EntryReader({
  destination,
  item,
  close,
  editor,
  children,
}: {
  destination: string;
  children?: ReactNode;
  item: Entry;
  close: () => void;
  editor: {
    form: ReactNode;
    actions: ReactNode;
    name?: string;
    override?: string;
    rename: (value?: string) => void;
    retry: () => void;
    restore: () => void;
    error: string;
    locked: boolean;
    empty: boolean;
    saving: boolean;
  };
}) {
  const { style, controls } = useWriterLayout();
  const changes = useControlChanges();
  const page = useRef<HTMLElement>(null);
  useEffect(() => {
    page.current?.focus();
  }, []);
  const label = item.meta?.draft ? "Draft" : "Entry";
  const [titleEdit, setTitleEdit] = useState<{ text: string; original?: string }>();
  const viewport = useRef<HTMLDivElement>(null);
  const [titleElement, setTitleElement] = useState<HTMLElement | null>(null);
  const fits = useTitleFit(titleElement);
  const fullTitle = editor.name;
  const displayTitle = headerTitle(fullTitle, fits);
  const editingTitle = !!titleEdit;
  useLayoutEffect(() => {
    if (editingTitle && titleElement instanceof HTMLInputElement) titleElement.select();
  }, [editingTitle, titleElement]);
  const back = "Back to " + destination;
  const content = (
    <>
      <header>
        <Button
          size="lg"
          variant="outline"
          className={s.readerBack}
          onClick={close}
          disabled={editor?.locked}
          title={back}
        >
          <span>{back}</span>
        </Button>
        <NoteOutline viewport={viewport} />
        <Tooltip
          label={fullTitle || label}
          side="bottom"
          enabled={!editingTitle && !!fullTitle && displayTitle !== fullTitle}
        >
          <input
            className={s.noteTitle}
            aria-label={item.meta?.draft ? "Draft name" : "Note title"}
            ref={setTitleElement}
            placeholder={label}
            maxLength={160}
            disabled={editor.locked}
            value={titleEdit?.text ?? displayTitle}
            onFocus={() => setTitleEdit({ text: editor.name ?? "", original: editor.override })}
            onChange={(event) => {
              const text = event.currentTarget.value;
              setTitleEdit((current) => ({ ...current, text }));
              editor.rename(text.trim() || undefined);
            }}
            onBlur={() => setTitleEdit(undefined)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Escape") editor.rename(titleEdit?.original);
              if (event.key === "Enter" || event.key === "Escape") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
          />
        </Tooltip>
        <span role="status" className={s.saveStatus}>
          {editor.empty
            ? item.revision === 0
              ? ""
              : "Note is empty"
            : editor.error
              ? "Not saved"
              : editor.saving
                ? "Saving…"
                : "Saved"}
        </span>
        {editor.empty && item.revision > 0 ? (
          <Button size="sm" variant="outline" disabled={editor.locked} onClick={editor.restore}>
            Restore last version
          </Button>
        ) : editor.error ? (
          <Button size="sm" variant="outline" disabled={editor.locked} onClick={editor.retry}>
            Retry
          </Button>
        ) : null}
        {editor?.error && (
          <span role="alert" className={s.saveError}>
            {editor.error}
          </span>
        )}
      </header>
      <ScrollArea viewport={viewport}>
        <article
          style={{ font: composerInputFont(changes) }}
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            const field = event.currentTarget.querySelector<HTMLElement>("[contenteditable=true]");
            if (!field) return;
            field.focus({ preventScroll: true });
            const range = document.createRange();
            range.selectNodeContents(field);
            range.collapse(false);
            window.getSelection()?.removeAllRanges();
            window.getSelection()?.addRange(range);
          }}
        >
          {editor.form}
        </article>
      </ScrollArea>
      <div className={s.writerDock}>
        {!item.meta?.draft && children}
        <div className={s.writerBar} role="group" aria-label="Note actions">
          {editor.actions}
        </div>
      </div>
    </>
  );
  return (
    <section ref={page} tabIndex={-1} style={style} className={s.reader} aria-label={label}>
      {content}
      {controls}
    </section>
  );
}
