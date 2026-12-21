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
  const original = entry?.meta?.memory?.observation ?? "";
  const [text, setText] = useState(original);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    setBusy(true);
    try {
      await persist(styleEntry(page, text, entry));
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
      title={page}
      close={() => {
        if (text === original || confirm("Discard unsaved changes?")) close();
      }}
      busy={busy}
    >
      <fieldset disabled={busy}>
        <Textarea
          changes={changes}
          aria-label={page + " Markdown"}
          rows={12}
          value={text}
          placeholder="Write in Markdown…"
          onChange={(e) => setText(e.target.value)}
        />
        {error && <p role="alert">{error}</p>}
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <Button onClick={download} disabled={!text.trim()}>
            Download .md
          </Button>
          <Button
            variant="solid"
            disabled={original === text}
            onClick={() => void save()}
          >
            {busy ? "Saving…" : "Save"}
          </Button>
        </div>
      </fieldset>
    </Modal>
  );
}
