import { useEffect, useState } from "react";
import { cloud, type Entry } from "./store";
import { Button } from "./button";
import { Icon } from "@/components/ui/icon";
import s from "./workspace.module.css";

type MorningItem = {
  entry_id: string;
  revision: number;
  reason: string;
  reviewed_at: string;
};

export function Morning({
  entries,
  open,
  dismiss,
  disabled,
}: {
  entries: Entry[];
  open: (entry: Entry) => void;
  dismiss: (entry: Entry) => void;
  disabled: boolean;
}) {
  const [rows, setRows] = useState<MorningItem[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = 0;
    async function refresh() {
      if (!cloud || document.hidden) return;
      const request = ++current;
      const { data, error } = await cloud
        .from("workbench_morning")
        .select("entry_id,revision,reason,reviewed_at");
      if (request !== current) return;
      setFailed(!!error);
      setRows(data ?? []);
    }
    void refresh();
    const timer = setInterval(refresh, 15 * 60 * 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      current++;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  if (failed)
    return (
      <p role="status">
        Couldn’t load your morning review. Your notes are still in Stream.
      </p>
    );
  const list = rows.flatMap((row) => {
    const entry = entries.find(
      (e) =>
        e.id === row.entry_id &&
        e.revision === row.revision &&
        !e.meta?.work &&
        !e.meta?.reviewed,
    );
    return entry ? [{ entry, row }] : [];
  });
  if (!list.length) return null;
  return (
    <section className={s.section}>
      <h2>
        Morning review{" "}
        <small>
          {new Date(list[0].row.reviewed_at).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
          })}
        </small>
      </h2>
      {list.map(({ entry, row }) => (
        <div key={entry.id} className={s.item}>
          <button
            className={s.open}
            disabled={disabled}
            onClick={() => open(entry)}
          >
            <Icon name={entry.meta?.draft ? "pencil" : "note"} size={16} />
            <span>
              {row.reason === "Possible follow-up"
                ? (entry.body
                    .split(/\n+|(?<=[.!?])\s+/)
                    .find((line) =>
                      /^(remember to |remind me |i need to |i want to |todo:|follow up |launch |finish |build |schedule |cancel |reply to )/i.test(
                        line,
                      ),
                    ) ?? entry.body.split("\n")[0])
                : entry.body.split("\n")[0]}
            </span>
            <small>{row.reason}</small>
          </button>
          <Button size="sm" disabled={disabled} onClick={() => dismiss(entry)}>
            Dismiss
          </Button>
        </div>
      ))}
    </section>
  );
}
