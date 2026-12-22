"use client";

import { useRef, type ReactNode } from "react";

// Capture the pointer before a control moves focus, including during
// hydration and inside a portal or dialog.
export function FocusBody({ children }: { children: ReactNode }) {
  const pointer = useRef(false);

  return (
    <body
      onPointerDownCapture={() => {
        pointer.current = true;
        // Clicking the keyboard-focused control again doesn't fire another focus event.
        const current = document.activeElement;
        if (current && current !== document.body) current.setAttribute("data-pointer-focus", "");
      }}
      onFocusCapture={event => {
        event.target.toggleAttribute("data-pointer-focus", pointer.current);
      }}
      onBlurCapture={event => event.target.removeAttribute("data-pointer-focus")}
      onKeyDownCapture={event => {
        if (["Shift", "Control", "Alt", "Meta"].includes(event.key)) return;
        pointer.current = false;
        const target = event.target;
        // Typing in a clicked field keeps its editing state until focus moves.
        if (!(target instanceof Element) ||
          target.matches("textarea, [contenteditable], input:not([type=range], [type=checkbox], [type=radio])")) return;
        target.removeAttribute("data-pointer-focus");
      }}
    >
      {children}
    </body>
  );
}
