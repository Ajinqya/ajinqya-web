import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { WorkbenchIcon } from "@/components/ui/workbench-icon";
import { noMatches } from "@/lib/product-copy";
import { useControlChanges } from "./controls";
import { ScrollArea } from "./scroll-area";
import { Input } from "./input";
import { Button } from "./button";
import { searchEntries, spaceOf } from "./entry-views";
import type { Entry } from "./store";
import s from "./workspace.module.css";

export function Dialog({
  title,
  children,
  close,
  busy = false,
  className = "",
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  busy?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector("input")?.focus();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`${s.popup} ${className}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <h2 className="text-balance">{title}</h2>
        <Button
          aria-label="Close"
          disabled={busy}
          leading={<Icon name="close" />}
          onClick={close}
        />
      </header>
      {children}
    </dialog>
  );
}

function EntryPicker({
  items,
  select,
  selected,
  label,
  empty,
}: {
  items: Entry[];
  select: (item: Entry) => void;
  selected?: Entry | null;
  label: string;
  empty: string;
}) {
  const changes = useControlChanges();
  const [query, setQuery] = useState("");
  const results = searchEntries(items, query);
  return (
    <>
      <Input
        changes={changes}
        leading="Search"
        aria-label={label}
        placeholder={label}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter" && results.length) {
            e.preventDefault();
            select(results[0]);
          }
          if (e.key === "ArrowDown") {
            e.preventDefault();
            e.currentTarget
              .closest("dialog")
              ?.querySelector<HTMLButtonElement>("section button")
              ?.focus();
          }
        }}
      />
      <ScrollArea className={s.dialogList}><section
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          const next =
            event.key === "ArrowDown"
              ? "nextElementSibling"
              : "previousElementSibling";
          const row = (event.target as HTMLElement)[next];
          if (row instanceof HTMLButtonElement) row.focus();
          else if (event.key === "ArrowUp")
            event.currentTarget.closest("dialog")
              ?.querySelector("input")
              ?.focus();
        }}
      >
        {!results.length && (
          <p className="text-pretty" role="status">
            {items.length ? noMatches(query) : empty}
          </p>
        )}
        {results.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => select(item)}
            aria-pressed={
              selected === undefined ? undefined : selected?.id === item.id
            }
          >
            <WorkbenchIcon name={item.meta?.draft ? "Drafts" : "Stream"} />
            <span>{item.body.trim().split("\n")[0]}</span>
            <small>{spaceOf(item.meta)}</small>
          </button>
        ))}
      </section></ScrollArea>
    </>
  );
}

export function SearchDialog({
  items,
  open,
  close,
}: {
  items: Entry[];
  open: (item: Entry) => void;
  close: () => void;
}) {
  return (
    <Dialog title="Search" close={close}>
      <EntryPicker
        items={items}
        select={open}
        label="Search all workspaces"
        empty="Once you save something, you can search for it here"
      />
    </Dialog>
  );
}

export function CollectionDialog({
  item,
  items,
  editingId,
  names,
  save,
  close,
}: {
  item?: Entry;
  items: Entry[];
  editingId?: string;
  names: string[];
  save: (item: Entry, names: string[]) => Promise<void>;
  close: () => void;
}) {
  const changes = useControlChanges();
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<Entry | null>(item ?? null);
  const [groups, setGroups] = useState(item?.meta?.collections ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const existing = names.find(
    (n) => n.toLowerCase() === name.trim().toLowerCase(),
  );
  const valid = selected && (item || (name.trim() && !existing));
  return (
    <Dialog
      title={item ? "Collections" : "New collection"}
      close={() => !busy && close()}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valid || !selected || busy) return;
          setBusy(true);
          const next = item ? groups : (selected.meta?.collections ?? []);
          try {
            await save(
              selected,
              name.trim()
                ? [...new Set([...next, existing ?? name.trim()])]
                : next,
            );
            close();
          } catch (err) {
            setError(
              err instanceof Error && err.message.startsWith("This entry")
                ? err.message
                : "Couldn't save the collection. Try saving again",
            );
            setBusy(false);
          }
        }}
      >
        <fieldset disabled={busy}>
          <Input
            changes={changes}
            aria-label="Collection name"
            placeholder="New collection name"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {!item && existing && (
            <p className="text-pretty" role="status">
              {`There’s already a collection called "${existing}". Try another name`}
            </p>
          )}
          {item ? (
            <ScrollArea className={s.dialogList}><section>
              {names.map((group) => (
                <button
                  type="button"
                  key={group}
                  aria-pressed={groups.includes(group)}
                  onClick={() =>
                    setGroups(
                      groups.includes(group)
                        ? groups.filter((n) => n !== group)
                        : [...groups, group],
                    )
                  }
                >
                  <WorkbenchIcon name="Collection" />
                  <span>{group}</span>
                  {groups.includes(group) && <Icon name="check" />}
                </button>
              ))}
            </section></ScrollArea>
          ) : (
            <EntryPicker
              items={items.filter((entry) => entry.id !== editingId)}
              selected={selected}
              select={setSelected}
              label="Search for an entry to add"
              empty={
                items.length
                  ? "Finish editing your entry before adding it to a collection"
                  : "Save your first entry in this workspace, then add it to a collection"
              }
            />
          )}
          {error && (
            <p className="text-pretty" role="alert">
              {error}
            </p>
          )}
          <Button
            type="submit"
            variant="solid"
            loading={busy}
            disabled={!valid}
          >
            {item ? "Save" : "Create collection"}
          </Button>
        </fieldset>
      </form>
    </Dialog>
  );
}
