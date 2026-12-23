import { useEffect, useState } from "react";
import { Button } from "./button";
import { Modal } from "./modal";
import { noteTitle } from "./entry-views";
import { ScrollArea } from "./scroll-area";
import { expiresAt, listArchive, type Archived, type Entry } from "./store";
import s from "./workspace.module.css";

function label(entry: Entry) {
  const memory = entry.meta?.memory;
  return entry.meta?.todo?.title || memory?.title || memory?.observation || memory?.url || noteTitle(entry.meta) ||
    entry.body.trim().split("\n")[0] || entry.meta?.files?.[0]?.name || "Untitled";
}

export function DeleteDialog({ rows, busy, close, confirm, attachments }: {
  rows: Entry[];
  busy: boolean;
  close: () => void;
  confirm: () => void;
  attachments?: boolean;
}) {
  const single = rows.length === 1;
  const subject = single ? rows[0].meta?.todo ? "to-do" : rows[0].meta?.memory ? "reference" : rows[0].meta?.draft ? "draft" : "entry" : "entries";
  const files = attachments ?? rows.some(row => row.meta?.files?.length);
  return <Modal title={single ? "Delete this " + subject + "?" : "Delete " + rows.length + " entries?"}
    close={close} busy={busy} className={s.deleteDialog}>
    {single && rows[0].meta?.todo?.event && <p>The Google Calendar event stays on your calendar.</p>}
    {single && <strong>{label(rows[0])}</strong>}
    <p>You can restore {single ? "it" : "them"}{files ? " and any attachments" : ""} from Archive for 30 days. After that, {single ? "it’s" : "they’re"} permanently deleted.</p>
    <footer>
      <Button disabled={busy} variant="outline" onClick={close}>Cancel</Button>
      <Button disabled={busy} variant="solid" onClick={confirm}>{busy ? "Deleting…" : "Delete"}</Button>
    </footer>
  </Modal>;
}

export function Archive({ demoRows, restore, busy }: {
  demoRows?: Archived[];
  restore: (row: Archived) => Promise<boolean>;
  busy: boolean;
}) {
  const [rows, setRows] = useState<Archived[] | undefined>(demoRows);
  const [error, setError] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let active = true;
    if (!demoRows) listArchive().then(result => {
      if (active) setRows(result);
    }).catch(() => { if (active) setError(true); });
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => { active = false; clearInterval(timer); };
  }, [demoRows]);
  const visible = (demoRows ?? rows)?.filter(row => expiresAt(row) > now)
    .sort((a,b) => Date.parse(b.deleted_at) - Date.parse(a.deleted_at));
  return <>
    <title>Archive · Workbench</title>
    <ScrollArea className={s.archiveScroll}>
      <section className={s.archive}>
        <h1>Archive</h1>
        <p>Deleted entries stay here for 30 days. Restore an entry to return it to its original location.</p>
        {error ? <p role="alert">Couldn’t load Archive. Reload to try again</p> :
          !visible ? <p>Loading…</p> : !visible.length ? <p>No deleted entries</p> :
          visible.map(row => {
            const item = row.snapshot;
            const expiry = new Date(expiresAt(row)).toLocaleString(undefined, {dateStyle:"medium", timeStyle:"short"});
            return <article key={row.id}>
              <div>
                <h2>{label(item)}</h2>
                <p>{item.meta?.memory ? "Taste" : item.meta?.draft ? "Draft" : "Entry"} · Permanently deleted on {expiry}</p>
              </div>
              <Button variant="outline" disabled={busy} onClick={async () => {
                if (await restore(row)) setRows(previous => previous?.filter(entry => entry.id !== row.id));
              }}>Restore</Button>
            </article>;
          })}
      </section>
    </ScrollArea>
  </>;
}
