import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import {
  browserReference,
  referenceLink,
  type BrowserReference,
  type PostPreview,
} from "@/lib/social-post";
import { useAppearance } from "./appearance";
import { Button, ButtonRules } from "./button";
import { CollectionPicker } from "./collection-picker";
import { Controls, Kbd, Tooltip, useControlChanges } from "./controls";
import { Input, Textarea } from "./input";
import { lookupPost } from "./post-preview";
import { ScrollArea } from "./scroll-area";
import { hasTasteTag, toggleTasteTag } from "./memory";
import { useSaveCapture } from "./shared-capture";
import { announceCapture, changeEntry } from "./store";
import s from "./browser-capture.module.css";
import w from "./workspace.module.css";

export function BrowserCapture({ link }: { link: string }) {
  const theme = useAppearance();
  const [reference, choose] = useState(() => browserReference(link));
  const [pasted, paste] = useState("");
  const [error, fail] = useState(false);
  return (
    <Controls changes={theme.components} style={theme.style}>
      <main className={w.shell + " " + s.window} style={theme.style}>
        <title>Save to Workbench</title>
        <ButtonRules changes={theme.components} />
        {reference ? (
          <CaptureForm reference={reference} />
        ) : (
          <form
            className={s.empty}
            onSubmit={(event) => {
              event.preventDefault();
              const item = browserReference(pasted.trim());
              if (item) choose(item);
              else fail(true);
            }}
          >
            <h1>Save to Workbench</h1>
            <p>
              Open an X post, Pinterest Pin or board, or YouTube video. In a feed, right-click
              the link and choose Save to Workbench.
            </p>
            <label>
              Or paste a link
              <Input
                changes={theme.components}
                autoFocus
                value={pasted}
                onChange={(event) => {
                  paste(event.target.value);
                  fail(false);
                }}
              />
            </label>
            {error && <p role="alert">Use a link to a post, Pin, board or video</p>}
            <Button variant="solid" type="submit">
              Preview
            </Button>
          </form>
        )}
      </main>
    </Controls>
  );
}

function timeLabel(value: number) {
  const seconds = String(value % 60).padStart(2, "0");
  const minutes = Math.floor(value / 60);
  if (minutes < 60) return minutes + ":" + seconds;
  return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0") + ":" + seconds;
}

// A sign-in redirect can add history to the popup. Chrome may then
// prevent scripts from closing it, so keep a working way back.
function canCloseWindow() {
  return window.history.length === 1 || !!window.opener;
}

function dismiss() {
  if (canCloseWindow()) window.close();
  else location.replace("/workbench");
}

function CaptureForm({ reference }: { reference: BrowserReference }) {
  const changes = useControlChanges();
  const [note, write] = useState("");
  const [groups, setGroups] = useState<string[]>([]);
  const [tagged, tag] = useState(false);
  const forReview = tagged || hasTasteTag(note);
  const [timed, setTimed] = useState(!!reference.seconds);
  const [preview, show] = useState<PostPreview | null>();
  const [broken, setBroken] = useState(false);
  const [done, complete] = useState(false);
  const { save, busy, error } = useSaveCapture(changeEntry, entry => { announceCapture(entry); complete(true); });
  const url = timed ? referenceLink(reference) : reference.url;
  const dirty = !done && (!!busy || !!note || tagged || !!groups.length);

  useEffect(() => {
    if (reference.board || done) return;
    const controller = new AbortController();
    void lookupPost(reference.url, controller.signal)
      .catch(() => null)
      .then((result) => {
        if (!controller.signal.aborted) show(result);
      });
    return () => controller.abort();
  }, [reference, done]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (!done) return;
    history.replaceState(history.state, "", location.pathname + location.search);
    if (!canCloseWindow()) return;
    const timer = window.setTimeout(() => window.close(), 1100);
    return () => window.clearTimeout(timer);
  }, [done]);

  if (done)
    return (
      <div className={s.empty}>
        <h1 role="status">
          <Icon name="circle-check" />
          Saved to Personal Stream
        </h1>
        <Button onClick={dismiss}>{canCloseWindow() ? "Close" : "Open Workbench"}</Button>
      </div>
    );

  const caption = preview?.caption || reference.url.replace("https://", "");
  const mac = navigator.platform.startsWith("Mac");
  return (
    <form
      className={s.form}
      onKeyDown={(event) => {
        if (event.defaultPrevented || event.nativeEvent.isComposing || busy) return;
        if (event.target instanceof HTMLElement && event.target.closest('[role="listbox"]'))
          return;
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
          event.preventDefault();
          event.currentTarget.requestSubmit();
        } else if (event.key === "Escape") {
          dismiss();
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        void save({
          url,
          destination: "Stream",
          source: "Chrome",
          note: tagged && !hasTasteTag(note) ? toggleTasteTag(note) : note,
          collections: groups,
        });
      }}
    >
      <header className={s.bar}>
        <h1>
          <Icon name="Queue" size={18} />
          Save to Workbench
        </h1>
        <Button
          aria-label="Close"
          disabled={!!busy}
          leading={<Icon name="close" />}
          onClick={dismiss}
        />
      </header>
      <ScrollArea>
        <fieldset disabled={!!busy} className={s.fields}>
          <div>
            <a className={s.preview} href={url} target="_blank" rel="noreferrer" title={url}>
              {preview?.image && !broken && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview.image}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setBroken(true)}
                />
              )}
              <span>
                <span className={s.byline}>
                  {reference.source}
                  {reference.board ? " · Board" : preview?.author && " · " + preview.author}
                </span>
                <span className={s.caption}>{caption}</span>
              </span>
              <Icon name="External" size={16} />
            </a>
            {reference.seconds && (
              <label className={s.time}>
                <input
                  type="checkbox"
                  checked={timed}
                  onChange={(event) => setTimed(event.target.checked)}
                />
                Start at {timeLabel(reference.seconds)}
              </label>
            )}
          </div>
          <label>
            What caught your eye?
            <Textarea
              changes={changes}
              rows={4}
              autoFocus
              placeholder="Add a thought if you like…"
              value={note}
              onChange={(event) => write(event.target.value)}
            />
          </label>
          <div className={s.organize}>
            <CollectionPicker selected={groups} change={setGroups} />
            <Tooltip label="Review later in Taste">
              <Button
                variant={forReview ? "soft" : "ghost"}
                leading={forReview ? <Icon name="check" /> : undefined}
                aria-pressed={forReview}
                onClick={() => {
                  if (hasTasteTag(note)) write(toggleTasteTag(note));
                  tag(!forReview);
                }}
              >
                #taste
              </Button>
            </Tooltip>
          </div>
        </fieldset>
      </ScrollArea>
      <footer>
        {error && <p role="alert">{error}</p>}
        <div className={s.bar}>
          <Kbd>{mac ? "⌘ Enter" : "Ctrl Enter"}</Kbd>
          <Button type="submit" variant="solid" loading={!!busy}>
            Save to Stream
          </Button>
        </div>
      </footer>
    </form>
  );
}
