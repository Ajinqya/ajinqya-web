import { useEffect, useRef, useState } from "react";
import { Count } from "./labels";
import { Button } from "./button";
import { Modal } from "./modal";
import { planImport, inferKind } from "./taste-model";
import { withUploads, local, type Entry } from "./store";
import s from "./profile.module.css";

export function TasteImport({
  entries,
  persist,
  demo,
  done,
}: {
  entries: Entry[];
  persist: (item: Entry) => Promise<void>;
  demo: boolean;
  done: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [plan, setPlan] = useState<ReturnType<typeof planImport>>();
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const stop = useRef(false);
  useEffect(
    () => () => {
      stop.current = true;
    },
    [],
  );
  async function start() {
    if (!plan || busy) return;
    setBusy(true);
    stop.current = false;
    let saved = count;
    try {
      for (const { file, collection, key } of plan.ready.slice(count)) {
        if (stop.current) break;
        await withUploads([file], demo, async (files) => {
          const updated = new Date().toISOString();
          const item: Entry = {
            id: crypto.randomUUID(),
            updated,
            kind: "note",
            revision: 1,
            body: "Memory",
            meta: {
              created: updated,
              work: false,
              files,
              collections: [collection],
              memory: {
                title: "",
                url: "",
                observation: "",
                category: inferKind("", file.type),
                importKey: key,
              },
            },
          };
          await persist(item);
          return item;
        });
        setCount(++saved);
      }
      if (saved === plan.ready.length) {
        setPlan(undefined);
        done();
      }
    } catch {
      setError(
        "Import stopped. Reload and choose the folder again to skip saved files.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <input
        hidden
        type="file"
        multiple
        aria-label="Taste folder"
        ref={(el) => {
          input.current = el;
          el?.setAttribute("webkitdirectory", "");
        }}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (!files.length) return;
          setError("");
          setCount(0);
          setPlan(planImport(files, entries));
        }}
      />
      <Button variant="outline" onClick={() => input.current?.click()}>
        Import folder
      </Button>
      {plan && (
        <Modal
          title="Import to Taste"
          busy={busy}
          close={() => setPlan(undefined)}
        >
          <p>
            Ready
            <Count value={plan.ready.length} /> ·{" "}
            {(plan.ready.reduce((n, r) => n + r.file.size, 0) / 1e6).toFixed(1)}{" "}
            MB · Skipped
            <Count value={plan.skipped.length} />
          </p>
          <p>
            {demo
              ? "Only available in this demo"
              : local
                ? "Only saved in this browser"
                : "Saved to your private Workbench account"}
            . Each folder becomes a collection.
          </p>
          {plan.skipped.length > 0 && (
            <div className={s.skipped}>
              {plan.skipped.map((reason, i) => (
                <p key={i}>{reason}</p>
              ))}
            </div>
          )}
          <div className={s.row}>
            <span role="status">
              Saved
              <Count value={count} />
            </span>
            {busy ? (
              <Button
                onClick={() => {
                  stop.current = true;
                }}
              >
                Stop after this file
              </Button>
            ) : (
              <Button
                disabled={!plan.ready.length || !!error}
                variant="solid"
                onClick={() => void start()}
              >
                {count ? "Continue" : "Import"}
              </Button>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
        </Modal>
      )}
    </>
  );
}
