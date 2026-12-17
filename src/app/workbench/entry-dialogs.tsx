import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { WorkbenchIcon } from "@/components/ui/workbench-icon";
import { useControlChanges } from "./controls";
import { Input } from "./input";
import { Button } from "./button";
import { searchEntries, spaceOf } from "./entry-views";
import type { Entry } from "./store";
import s from "./workspace.module.css";

function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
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
      className={s.popup}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        <h2>{title}</h2>
        <Button
          aria-label="Close"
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
}: {
  items: Entry[];
  select: (item: Entry) => void;
  selected?: Entry | null;
  label: string;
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
      <section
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
            event.currentTarget.previousElementSibling
              ?.querySelector("input")
              ?.focus();
        }}
      >
        {!results.length && (
          <p>{items.length ? "No matches." : "No saved entries yet."}</p>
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
      </section>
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
      <EntryPicker items={items} select={open} label="Search all workspaces" />
    </Dialog>
  );
}

export function CollectionDialog({
  item,
  items,
  names,
  save,
  close,
}: {
  item?: Entry;
  items: Entry[];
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
                : "Could not save this collection.",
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
          {!item && existing && <p>That collection already exists.</p>}
          {item ? (
            <section>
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
            </section>
          ) : (
            <EntryPicker
              items={items}
              selected={selected}
              select={setSelected}
              label="Choose the first entry"
            />
          )}
          {error && <p role="alert">{error}</p>}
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
