"use client";

import { useId, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import styles from "./lab-controls.module.css";

export function LabControls({ title, children, startLeft = true }: { title: string; children: ReactNode; startLeft?: boolean }) {
  const id = useId();
  const [left, setLeft] = useState(startLeft);
  const move = left ? "Move controls right" : "Move controls left";
  return <div className={styles.dock} data-left={left}>
    <button type="button" className={styles.trigger} popoverTarget={id} title={title} aria-label={title}>
      <Icon name="settings" />
    </button>
    <section id={id} popover="auto" className={styles.panel} aria-label={title}>
      <header>
        <h2>{title}</h2>
        <button type="button" title={move} aria-label={move} onClick={() => setLeft(!left)}>
          <Icon name={left ? "chevron-right" : "chevron-left"} size="sm" />
        </button>
        <button type="button" popoverTarget={id} popoverTargetAction="hide" title="Close controls" aria-label="Close controls">
          <Icon name="close" size="sm" />
        </button>
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  </div>;
}
