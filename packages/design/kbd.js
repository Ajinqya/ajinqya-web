import { createElement } from "react";

export function Kbd({ children, className }) {
  return createElement("kbd", { className: ["aj-kbd", className].filter(Boolean).join(" ") }, children);
}
