import type { ComponentProps } from "react";
import s from "./workspace.module.css";

export function NavigationItem({ active, children, ...props }: Omit<ComponentProps<"button">, "className"> & {
  active: boolean;
}) {
  return (
    <button type="button" className={s.pageRow} aria-current={active ? "page" : undefined} {...props}>
      {children}
    </button>
  );
}
