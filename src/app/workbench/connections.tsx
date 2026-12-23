import { useState } from "react";
import type { Changes } from "@/lib/workbench-foundations";
import type { Entry } from "./store";
import { Button } from "./button";
import { Input } from "./input";
import { connections, type Suggestion } from "./thoughts";
import s from "./connections.module.css";

export type GraphProps = {
  entries: Entry[];
  suggestions: Suggestion[];
  changes: Changes;
  open: (entry: Entry) => void;
  saveLink: (entry: Entry) => Promise<void>;
  editingId?: string;
};

export function Connections({
  item,
  entries,
  suggestions,
  changes,
  open,
  saveLink,
  editingId,
}: GraphProps & { item: Entry }) {
  const [query, search] = useState<string | null>(null);
  const [pending, wait] = useState(false);
  const [error, fail] = useState("");
  const nodes = connections(item, entries, suggestions);
  const linked = nodes.filter((n) => n.reason);
  const possible = nodes.filter((n) => !n.reason && n.words);
  const results = nodes.filter(
    (n) =>
      !n.reason &&
      n.entry.body.toLowerCase().includes(query?.trim().toLowerCase() ?? ""),
  );
  async function toggle(other: Entry, owner?: Entry, hide = false) {
    const source = owner ?? item;
    const links = source.meta?.links ?? [];
    const target = source.id === item.id ? other.id : item.id;
    wait(true);
    fail("");
    try {
      await saveLink({
        ...source,
        revision: source.revision + 1,
        meta: {
          ...source.meta,
          hiddenLinks:
            hide || owner
              ? [...new Set([...(source.meta?.hiddenLinks ?? []), target])]
              : source.meta?.hiddenLinks,
          links: hide
            ? links
            : owner
              ? links.filter((id) => id !== target)
              : [...links, target],
        },
      });
      search(null);
    } catch {
      fail(
        "Couldn’t save the connection. Reload to check both notes before trying again.",
      );
    } finally {
      wait(false);
    }
  }
  function branch({
    entry,
    owner,
    reason,
    words,
    topic,
    excerpt,
  }: (typeof nodes)[number]) {
    return (
      <div className={s.branch} key={entry.id}>
        <button
          type="button"
          disabled={pending}
          className={s.node}
          onClick={() => open(entry)}
        >
          <small>
            {reason ||
              (topic && `Shared topic · ${topic}`) ||
              (excerpt && "Related passage") ||
              words?.join(" · ") ||
              new Date(entry.updated).toLocaleDateString()}
          </small>
          <span>{excerpt ?? entry.body}</span>
        </button>
        {!reason && words && query === null && (
          <Button
            size="lg"
            disabled={pending || item.id === editingId}
            onClick={() => toggle(entry, undefined, true)}
          >
            Dismiss
          </Button>
        )}
        {(!reason || owner) && (
          <Button
            size="lg"
            variant="outline"
            disabled={pending || (owner ?? item).id === editingId}
            onClick={() => toggle(entry, owner)}
          >
            {owner ? "Unlink" : "Link"}
          </Button>
        )}
      </div>
    );
  }
  return (
    <section aria-label="Connections" className={s.graph}>
      <div className={s.root}>
        <strong>Connections · {linked.length}</strong>
        <Button
          size="lg"
          disabled={pending}
          onClick={() => search(query === null ? "" : null)}
        >
          {query === null ? "Link a thought" : "Cancel"}
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
      {query !== null ? (
        <>
          <Input
            autoFocus
            changes={changes}
            placeholder="Find a thought…"
            aria-label="Find a thought"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {results.slice(0, 8).map(branch)}
          {!results.length && (
            <p>No other matching thoughts in this workspace</p>
          )}
        </>
      ) : (
        <>
          {linked.map(branch)}
          {!!possible.length && (
            <>
              <strong>Suggested connections</strong>
              {possible.slice(0, 5).map(branch)}
            </>
          )}
        </>
      )}
    </section>
  );
}
