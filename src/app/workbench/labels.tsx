import type { ReactNode } from "react";
import s from "./labels.module.css";

export function Count({ value }: { value: number }) {
  return <sup className={s.count}>{value}</sup>;
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className={s.tag}>{children}</span>;
}
