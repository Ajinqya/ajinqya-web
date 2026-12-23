import { Accordion, AccordionGroup } from "./accordion";
import { LinkImage, useSharedPreview } from "./taste-previews";
import { useRef, useState } from "react";
import { entryFailure } from "@/lib/product-copy";
import { Button } from "./button";
import { useControlChanges } from "./controls";
import { Input, Textarea } from "./input";
import { Modal } from "./modal";
import { SingleSelect } from "./select";
import type { Entry } from "./store";
import { inferKind, kinds, sharedEntry, type Kind, type CaptureDestination, type CaptureFields } from "./taste-model";
import s from "./profile.module.css";

export function useSaveCapture(
  persist: (entry: Entry) => Promise<void>,
  saved: (entry: Entry) => void,
) {
  const [error, fail] = useState("");
  const [busy, saving] = useState<CaptureDestination>();
  const pending = useRef(false);
  // Reuse the ID if a response is lost after the database committed the insert.
  const [id] = useState(() => crypto.randomUUID());
  async function save(fields: CaptureFields) {
    if (pending.current) return;
    pending.current = true;
    saving(fields.destination);
    fail("");
    const entry = sharedEntry({ id, ...fields });
    try {
      await persist(entry);
    } catch (error) {
      pending.current = false;
      saving(undefined);
      fail(entryFailure(error, "text"));
      return;
    }
    saved(entry);
  }
  return { save, busy, error };
}

export function SharedCapture({
  url,
  persist,
  close,
  saved,
}: {
  url: string;
  persist: (entry: Entry) => Promise<void>;
  close: () => void;
  saved: (entry: Entry) => void;
}) {
  const preview = useSharedPreview(url);
  const changes = useControlChanges();
  const [category, choose] = useState<Kind>(() => inferKind(url));
  const [title, name] = useState("");
  const [note, write] = useState("");
  const { save: submit, busy, error } = useSaveCapture(persist, saved);
  function save(destination: "Taste" | "Stream") {
    return submit({ url, title, category, note, destination });
  }
  return (
    <Modal
      title="Save to Workbench"
      className={s.editor}
      busy={!!busy}
      close={() => {
        if (
          !(note.trim() || title.trim()) ||
          confirm("Discard unsaved changes?")
        )
          close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save("Taste");
        }}
      >
        <fieldset className={s.fields} disabled={!!busy}>
          <a
            className={s.sharedLink}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <LinkImage src={preview?.image} title="" />
            {title.trim() || preview?.title || url}
          </a>
          <div className={s.row}>
            <span>Category</span>
            <SingleSelect
              label="Category"
              options={kinds}
              changes={changes}
              value={category}
              change={choose}
            />
          </div>
          <label>
            What do you like about it?
            <Textarea
              changes={changes}
              value={note}
              onChange={(e) => write(e.target.value)}
              placeholder="Add a thought now or come back later"
              rows={3}
            />
          </label>
          <AccordionGroup changes={changes}>
            <Accordion label="Edit title" defaultOpen={false}>
              <label>
                Title
                <Input
                  changes={changes}
                  value={title}
                  onChange={(e) => name(e.target.value)}
                  placeholder={preview?.title || "Optional"}
                />
              </label>
            </Accordion>
          </AccordionGroup>
          {error && <p role="alert">{error}</p>}
          <div className={s.shareActions}>
            <Button type="submit" variant="solid">
              {busy === "Taste" ? "Saving…" : "Save to Taste"}
            </Button>
            <Button onClick={() => void save("Stream")}>
              {busy === "Stream" ? "Sending…" : "Send to Stream"}
            </Button>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
