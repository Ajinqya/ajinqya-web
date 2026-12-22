import { useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Button } from "./button";
import { useControlChanges } from "./controls";
import { Input } from "./input";
import { ScrollArea } from "./scroll-area";
import { captureCollections } from "./store";
import { collectionList } from "./taste-model";
import s from "./browser-capture.module.css";

export function CollectionPicker({
  selected,
  change,
}: {
  selected: string[];
  change: (names: string[]) => void;
}) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const changes = useControlChanges();
  const [names, setNames] = useState<string[]>();
  const [error, fail] = useState(false);
  const [query, search] = useState("");
  const [index, highlight] = useState(0);
  const [open, toggle] = useState(false);
  const text = query.trim();
  const term = text.toLowerCase();
  const existing = [...new Set([...(names ?? []), ...selected])];
  const options = existing.filter((name) => name.toLowerCase().includes(term));
  const create =
    !!(names || error) &&
    collectionList(text).length > 0 &&
    !existing.some((name) => name.toLowerCase() === term);
  if (create) options.push(text);
  const active = Math.min(index, options.length - 1);

  function pick(name: string) {
    if (create && name === text) {
      const next = [...selected];
      for (const value of collectionList(text)) {
        const match =
          existing.find((item) => item.toLowerCase() === value.toLowerCase()) ?? value;
        if (!next.some((item) => item.toLowerCase() === match.toLowerCase())) next.push(match);
      }
      change(next);
    } else {
      change(
        selected.includes(name)
          ? selected.filter((item) => item !== name)
          : [...selected, name],
      );
    }
    if (query) {
      search("");
      highlight(0);
    }
  }

  async function load() {
    fail(false);
    try {
      setNames(await captureCollections());
    } catch {
      fail(true);
    }
  }

  return (
    <div className={s.collections}>
      <Button
        variant="ghost"
        leading={<Icon name="Collection" />}
        popoverTarget={id}
        aria-label="Collections"
        aria-expanded={open}
        aria-controls={id}
        aria-haspopup="dialog"
        title={selected.join(", ")}
        trailing={<Icon name="chevrons-up-down" />}
      >
        {selected.join(", ") || "Collections"}
      </Button>
      <div
        ref={menu}
        popover="auto"
        id={id}
        className={s.options}
        role="dialog"
        aria-label="Choose collections"
        onToggle={(event) => {
          const shown = event.newState === "open";
          toggle(shown);
          search("");
          highlight(0);
          if (shown) {
            menu.current?.querySelector("input")?.focus({ preventScroll: true });
            if (!names) void load();
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            menu.current?.hidePopover();
            return;
          }
          event.stopPropagation();
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Tab" || event.key === "Escape") {
            menu.current?.hidePopover();
            return;
          }
          if (event.key === "Enter") {
            event.preventDefault();
            if (options[active]) pick(options[active]);
          }
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!options.length) return;
            const next =
              (active + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
            highlight(next);
            document.getElementById(id + "-" + next)?.scrollIntoView({ block: "nearest" });
          }
        }}
      >
        <Input
          changes={changes}
          leading="Search"
          aria-label="Search or add a collection"
          placeholder="Search or add a collection"
          autoComplete="off"
          maxLength={60}
          role="combobox"
          aria-autocomplete="list"
          aria-controls={id + "-list"}
          aria-activedescendant={active >= 0 ? id + "-" + active : undefined}
          aria-expanded={open}
          value={query}
          onChange={(event) => {
            search(event.target.value);
            highlight(0);
          }}
        />
        {error && (
          <p role="status">Couldn’t load collections. Type a name or reopen to retry</p>
        )}
        {!options.length && !error && (
          <p role="status">
            {names ? "Type a name to add your first collection" : "Loading collections…"}
          </p>
        )}
        <ScrollArea className={s.list}>
          <div
            role="listbox"
            id={id + "-list"}
            aria-label="Collections"
            aria-multiselectable="true"
          >
            {options.map((name, i) => (
              <button
                type="button"
                role="option"
                id={id + "-" + i}
                tabIndex={-1}
                aria-selected={selected.includes(name)}
                key={name}
                data-active={i === active || undefined}
                onPointerMove={() => highlight(i)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(name)}
              >
                {create && name === text ? "Add “" + name + "”" : name}
                {selected.includes(name) && <Icon name="check" size={14} />}
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
