import { Editor } from "./editor";
import { exportPage, openPage } from "./style-markdown";
import type { JSONContent } from "@tiptap/react";
import s from "./profile.module.css";
import sheet from "./workspace.module.css";
import { useState } from "react";
import { entryFailure } from "@/lib/product-copy";
import { Button } from "./button";
import { useControlChanges } from "./controls";
import { Textarea } from "./input";
import { Modal } from "./modal";
import { styleEntry, type StylePage } from "./memory";
import type { Entry } from "./store";

export function StyleEditor({
  page,
  entry,
  persist,
  close,
  saved,
}: {
  page: StylePage;
  entry?: Entry;
  persist: (item: Entry) => Promise<void>;
  close: () => void;
  saved: () => void;
}) {
  const changes = useControlChanges();
  // Hold the revision the user opened, even if a second device saves while editing.
  const [base] = useState(entry);
  const original = base?.meta?.memory?.observation ?? "";
  const [text, setText] = useState(original);
  const [source, showSource] = useState(false);
  const [doc, setDoc] = useState<JSONContent | undefined>(() =>
    openPage(original, base?.meta?.doc),
  );
  const [edited, setEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    if (busy) return;
    setBusy(true);
    try {
      const next = styleEntry(page, text, base);
      if (doc) next.meta!.doc = doc;
      await persist(next);
      saved();
    } catch (e) {
      setError(entryFailure(e, "text"));
      setBusy(false);
    }
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([text], { type: "text/markdown;charset=utf-8" }),
    );
    a.download = page.toLowerCase() + ".md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <Modal
      className={s.document}
      title={page}
      close={() => {
        if (!edited || confirm("Discard unsaved changes?")) close();
      }}
      busy={busy}
    >
      <fieldset disabled={busy} inert={busy}>
        {source ? (
          <Textarea
            changes={changes}
            aria-label={page + " Markdown"}
            rows={16}
            value={text}
            placeholder="Write in Markdown…"
            onChange={(event) => {
              setText(event.target.value);
              setDoc(undefined);
              setEdited(true);
            }}
          />
        ) : (
          <div className={sheet.reader}>
            <article>
              <div className={sheet.inlineEdit}>
                <Editor
                  inline
                  trailingParagraph={false}
                  body=""
                  doc={doc}
                  disabled={busy}
                  placeholder="Type / for formatting"
                  change={(_, __, next) => {
                    setDoc(next);
                    setText(exportPage(next));
                    setEdited(true);
                  }}
                />
              </div>
            </article>
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        <div className={s.actions}>
          <Button
            onClick={() => {
              if (source) setDoc(openPage(text, doc));
              showSource(!source);
            }}
          >
            {source ? "Note" : "Markdown"}
          </Button>
          <Button onClick={download} disabled={!text.trim()}>
            Download .md
          </Button>
          <Button
            variant="solid"
            disabled={!edited || busy}
            onClick={() => void save()}
          >
            {busy ? "Saving…" : "Save"}
          </Button>
        </div>
      </fieldset>
    </Modal>
  );
}
