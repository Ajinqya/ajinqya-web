import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Button } from "./button";
import { ScrollArea } from "./scroll-area";
import type { Entry } from "./store";
import { india } from "./daily";
import { replyLabel } from "./threads";
import d from "./daily.module.css";

const when = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: india,
});

export function ThreadPanel({
  comments,
  draft,
  change,
  send,
  close,
  open,
  busy,
  focusId,
}: {
  comments: Entry[];
  draft: string;
  change: (text: string) => void;
  send: () => Promise<boolean>;
  close: () => void;
  open: (entry: Entry) => void;
  busy: boolean;
  focusId?: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const [error, fail] = useState(false);
  const last = comments.at(-1)?.id;
  useLayoutEffect(() => {
    const panel = viewport.current;
    if (!panel) return;
    const target = focusId && document.getElementById("comment-" + focusId);
    if (target && panel.contains(target))
      panel.scrollTop += target.getBoundingClientRect().top - panel.getBoundingClientRect().top;
    else panel.scrollTop = panel.scrollHeight;
  }, [last, focusId]);
  return (
    <section aria-label="Thread" className={d.thread}>
      <div className={d.line}>
        <strong>{comments.length ? replyLabel(comments.length) : "Reply"}</strong>
        <Button size="lg" aria-label="Close thread" leading={<Icon name="x" />} onClick={close} />
      </div>
      <ScrollArea className={d.conversation} viewport={viewport}>
        {comments.map((c) => (
          <div key={c.id} className={d.comment} id={"comment-" + c.id}>
            {c.meta?.question && (
              <div>
                <small>Workbench asked</small>
                <p>{c.meta.question}</p>
              </div>
            )}
            <div>
              <div className={d.line}>
                <small>You · {when.format(new Date(c.meta?.created ?? c.updated))} IST</small>
                <Button disabled={busy} onClick={() => open(c)}>
                  {c.meta?.files?.length ? "Open reply" : "Edit reply"}
                </Button>
              </div>
              <p>{c.body}</p>
            </div>
          </div>
        ))}
      </ScrollArea>
      <form
        className={d.commentForm}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!draft.trim() || busy) return;
          const saved = await send();
          fail(!saved);
          if (saved) field.current?.focus({ preventScroll: true });
        }}
      >
        <textarea
          ref={field}
          rows={2}
          aria-label="Reply to this thought"
          placeholder="Add a reply…"
          value={draft}
          readOnly={busy}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <Button
          size="lg"
          disabled={!draft.trim() || busy}
          type="submit"
          variant="solid"
          aria-label="Send reply"
          leading={<Icon name="arrow-up" />}
        />
      </form>
      {error && <p role="alert">Couldn’t confirm this reply. Check the thread before trying again.</p>}
    </section>
  );
}
