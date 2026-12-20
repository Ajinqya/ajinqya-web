import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import type { Direction } from "@/lib/design-studio";
import { Button, ButtonRules } from "./button";
import { ComposerRules } from "./composer-design";
import { TabRules } from "./tabs";
import { CaptureActions } from "./capture-actions";
import s from "./workspace.module.css";

const groups = [
  { title: "Today", entries: ["Review the new video editor timeline", "Reply about the type specimen proofs"] },
  { title: "Continue", entries: ["Try it on the phone too. I want to strum it with my thumb.", "Start with one string."] },
];

export function ComposerSample() {
  return (
    <div className={s.compose}>
      <textarea rows={1} readOnly aria-label="Message" placeholder="What’s on your mind?" />
      <div className={s.tools}>
        <CaptureActions />
        <div className={s.submission}>
          <Button disabled variant="solid" className={s.primary} aria-label="Send"
            leading={<Icon name="arrow-up" size={16} />} />
        </div>
      </div>
    </div>
  );
}

// A static Home sample shares the product layout without accessing the user's entries.
export function SpaceSpecimen({ direction, vars, scope, bare, onWidth }: {
  direction: Direction;
  vars: Record<string, string>;
  scope: "candidate" | "baseline";
  bare: boolean;
  onWidth?: (narrow: boolean) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!onWidth) return;
    const observer = new ResizeObserver(([entry]) => onWidth(entry.contentRect.width <= 760));
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, [onWidth]);

  return (
    <div ref={frame} data-study={scope} className={s.spaceFrame}>
      <ButtonRules changes={direction.changes} scope={scope} />
      <TabRules changes={direction.changes} scope={scope} />
      <ComposerRules changes={direction.changes} scope={scope} />
      <div aria-label="Home spacing preview" role="group" className={s.spaceHome}
        data-bare={bare} style={vars as CSSProperties}>
        <div className={s.content}>
          <div className={s.title}>
            <div className={s.greeting}>
              <time>Saturday 19 December</time>
              <h1>Good evening, Ajinkya.</h1>
            </div>
            <Button inert size="sm" trailing={<Icon name="chevron-right" size={14} />}>Open stream</Button>
          </div>
          {groups.map(group => (
            <section className={s.section} key={group.title}>
              <h2>{group.title}<small>{group.entries.length}</small></h2>
              {group.entries.map((title, i) => (
                <div className={s.item} key={title}>
                  <button type="button" inert className={s.open}>
                    <Icon name={i ? "paperclip" : "folder"} size={16} />
                    <span>{title}</span>
                    <small>Personal</small>
                  </button>
                  <time>17 Dec</time>
                  <Button inert aria-label="Entry actions" leading={<Icon name="ellipsis" size={16} />} />
                </div>
              ))}
            </section>
          ))}
        </div>
        <div className={s.bottom} inert>
          <ComposerSample />
        </div>
      </div>
    </div>
  );
}
