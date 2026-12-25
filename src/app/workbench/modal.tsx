import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { Button } from "./button";
import s from "./workspace.module.css";

export function Modal({
  title,
  children,
  close,
  busy = false,
  inlinePreview = false,
  className = "",
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  busy?: boolean;
  inlinePreview?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Close before React removes the dialog so native focus restoration still runs.
  useLayoutEffect(() => {
    if (inlinePreview) return;
    const dialog = ref.current!;
    dialog.showModal();
    dialog
      .querySelector<HTMLElement>(
        dialog.querySelector("[data-initial-focus]")
          ? "[data-initial-focus]"
          : "input:not([type=file]), textarea",
      )
      ?.focus();
    return () => dialog.close();
  }, [inlinePreview]);
  return (
    <dialog
      ref={ref}
      open={inlinePreview || undefined}
      data-inline-preview={inlinePreview || undefined}
      className={`${s.popup} ${className}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <h2 className="text-balance">{title}</h2>
        <Button
          aria-label="Close"
          disabled={busy}
          leading={<Icon name="close" />}
          onClick={close}
        />
      </header>
      {children}
    </dialog>
  );
}
