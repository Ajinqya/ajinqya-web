import { LinkImage, useTastePreviews } from "./taste-previews";
import { useId, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { entryFailure } from "@/lib/product-copy";
import { useControlChanges } from "./controls";
import { Button } from "./button";
import { Accordion, AccordionGroup, AccordionPanel } from "./accordion";
import { FilePicker } from "./file-picker";
import { SingleSelect } from "./select";
import { hasObservation, reviewObservation, suggestions } from "./memory";
import { Count, Tag } from "./labels";
import { Masonry } from "./masonry";
import {
  orders,
  referenceTitle,
  compareReferences,
  collectionList,
  inferKind,
  kindOf,
  kinds,
  type Kind,
} from "./taste-model";
import { TasteImport } from "./taste-import";
import { urlOf } from "./entry-views";
import { Input, Textarea } from "./input";
import { Modal as Dialog } from "./modal";
import { collectionNames } from "./entry-views";
import { Preview } from "./media";
import { ScrollArea } from "./scroll-area";
import {
  local,
  removeFiles,
  withUploads,
  type Entry,
  type Attachment,
} from "./store";
import s from "./profile.module.css";

type StorageProps = {
  persist: (entry: Entry) => Promise<void>;
  requestDelete: (entry: Entry, after: () => void) => void;
  demo: boolean;
  notify: (text: string, tone?: "error") => void;
};

function sourceName(url: string) {
  try {
    const source = new URL(url);
    if (
      /^https?:$/.test(source.protocol) &&
      !source.username &&
      !source.password
    )
      return source.hostname.replace(/^www\./, "");
  } catch {}
  return "";
}

type Point = { x: number; y: number };

function referenceImage(
  url: string,
  name: string,
  point?: Point,
  mark?: (point: Point) => void,
  focused = false,
) {
  const position = point ?? { x: 0.5, y: 0.5 };
  return (
    <span className={s.artwork}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={name}
        onLoad={
          focused
            ? (event) => {
                const img = event.currentTarget;
                if (img.naturalHeight)
                  img.style.width =
                    Math.floor((68 * img.naturalWidth) / img.naturalHeight) +
                    "dvh";
              }
            : undefined
        }
      />
      {point && (
        <span
          role="img"
          aria-label={`Marked at ${Math.round(point.x * 100)}% across, ${Math.round(point.y * 100)}% down`}
          className={s.point}
          style={{ left: point.x * 100 + "%", top: point.y * 100 + "%" }}
        />
      )}
      {mark && (
        <button
          type="button"
          aria-label="Mark a spot on the image"
          className={s.mark}
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            mark(
              event.detail
                ? {
                    x: (event.clientX - box.left) / box.width,
                    y: (event.clientY - box.top) / box.height,
                  }
                : position,
            );
          }}
          onKeyDown={(event) => {
            const moves: Record<string, number[]> = {
              ArrowUp: [0, -1],
              ArrowDown: [0, 1],
              ArrowLeft: [-1, 0],
              ArrowRight: [1, 0],
            };
            const move = moves[event.key];
            if (!move) return;
            event.preventDefault();
            const step = (value: number, delta: number) =>
              Math.max(0, Math.min(1, value + delta * 0.02));
            mark({
              x: step(position.x, move[0]),
              y: step(position.y, move[1]),
            });
          }}
        />
      )}
    </span>
  );
}

function ReferenceEditor({
  source,
  entry,
  names,
  group,
  close,
  saved,
  persist,
  requestDelete,
  demo,
  notify,
}: StorageProps & {
  source?: Entry;
  entry?: Entry;
  names: string[];
  group: string;
  close: () => void;
  saved: () => void;
}) {
  const changes = useControlChanges();
  const previous = entry?.meta?.memory;
  const [category, setCategory] = useState<Kind | undefined>(
    previous?.category,
  );
  const [title, setTitle] = useState(previous?.title ?? "");
  const [link, setLink] = useState(
    previous?.url ?? (source && urlOf(source)) ?? "",
  );
  const fromChrome = source?.meta?.source === "Chrome";
  const [note, setNote] = useState(previous?.observation ?? (source ? reviewObservation(source) : ""));
  const [groups, setGroups] = useState(
    entry?.meta?.collections?.join(", ") ?? group,
  );
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const existing = entry?.meta?.files?.[0];
  const media = file ?? existing;
  const [point, mark] = useState(previous?.point);
  const quickLink = !link && /^https?:\/\/\S+$/i.test(note.trim());
  const url = quickLink ? note.trim() : link.trim();
  const resolved = category ?? inferKind(url, file?.type ?? existing?.type);
  const hasContent = !!(title.trim() || url || note.trim() || file || existing);
  async function save() {
    if (busy || !hasContent) return;
    if (fromChrome && !hasObservation(note))
      return setError("Add what caught your eye before saving to Taste");
    if (url && !sourceName(url))
      return setError("Use a link that starts with https:// or http://");
    if (
      file &&
      (!/^(image|video)\//.test(file.type) || file.size > 20 * 1024 * 1024)
    )
      return setError("Choose an image or video up to 20 MB");
    setBusy(true);
    setError("");
    try {
      await withUploads(file ? [file] : [], demo, async (uploaded) => {
        const updated = new Date().toISOString();
        const next: Entry = {
          id: entry?.id ?? crypto.randomUUID(),
          revision: (entry?.revision ?? 0) + 1,
          kind: "note",
          updated,
          // The required note body is indexed by scheduled thought and morning jobs.
          // Keep the actual reference and observation together in memory metadata.
          body: "Memory",
          meta: {
            created: entry?.meta?.created ?? updated,
            work: false,
            files: file ? uploaded : entry?.meta?.files,
            collections: collectionList(groups),
            memory: {
              category: resolved,
              point,
              importKey: file ? undefined : previous?.importKey,
              title: title.trim(),
              url,
              observation: quickLink ? "" : note,
              sourceId: previous?.sourceId ?? source?.id,
            },
          },
        };
        await persist(next);
        return next;
      });
    } catch (cause) {
      setError(entryFailure(cause, "other"));
      setBusy(false);
      return;
    }
    saved();
    const message = "Saved to Taste";
    if (existing && file) {
      try {
        if (demo) URL.revokeObjectURL(existing.path);
        else await removeFiles([existing]);
      } catch {
        notify(message + ". Couldn't remove the old file", "error");
        return;
      }
    }
    notify(message);
  }
  return (
    <Dialog
      className={s.editor}
      title={entry ? "Edit reference" : "Add reference"}
      busy={busy}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <fieldset disabled={busy} className={s.fields}>
          <div className={s.row}>
            <span>Category</span>
            <SingleSelect
              label="Category"
              changes={changes}
              options={kinds}
              value={resolved}
              change={setCategory}
            />
          </div>
          <label>
            Title
            <Input
              changes={changes}
              value={title}
              placeholder="Name, title or artist"
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          {media && (
            <>
              <Preview
                key={
                  file ? "new" + file.name + file.lastModified : existing?.path
                }
                file={media}
                hideFilename
                expanded
                imagePreview={(url) =>
                  referenceImage(url, title || resolved, point, mark)
                }
              />
              {media.type.startsWith("image/") && (
                <div className={s.row}>
                  <small>
                    Tap the image or use the arrow keys to mark a detail
                  </small>
                  {point && (
                    <Button size="sm" onClick={() => mark(undefined)}>
                      Remove mark
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
          <label>
            What do you like about it?
            <Textarea
              data-initial-focus={
                fromChrome || (entry && !previous?.observation.trim()) ? true : undefined
              }
              changes={changes}
              placeholder={fromChrome ? "What caught your eye?" : "Write a thought or paste a link…"}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <FilePicker
            hideFilename
            file={file}
            change={(next) => {
              setFile(next);
              mark(next ? undefined : previous?.point);
            }}
            accept="image/*,video/*"
            label={existing ? "Replace attachment" : "Choose file"}
          />
          <small>Image or video up to 20 MB</small>
          <AccordionGroup changes={changes}>
            <Accordion
              label="Link and collections"
              defaultOpen={!!entry || !!group || !!(source && urlOf(source))}
            >
              <label>
                Link
                <Input
                  changes={changes}
                  inputMode="url"
                  placeholder="Paste a board, article or video link"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                />
              </label>
              <label>
                Collections
                <Input
                  changes={changes}
                  list="memory-groups"
                  placeholder="Separate names with commas"
                  value={groups}
                  onChange={(e) => setGroups(e.target.value)}
                />
              </label>
              <datalist id="memory-groups">
                {names.map((name) => (
                  <option value={name} key={name} />
                ))}
              </datalist>
            </Accordion>
          </AccordionGroup>
          {error && <p role="alert">{error}</p>}
          <div className={s.row}>
            {entry && (
              <Button onClick={() => requestDelete(entry, close)}>
                Delete
              </Button>
            )}
            <Button
              variant="solid"
              type="submit"
              disabled={!hasContent || busy}
            >
              {busy ? "Saving…" : "Save"}
            </Button>
          </div>
        </fieldset>
      </form>
    </Dialog>
  );
}

// Only images close to the viewport need a preview. Load videos on demand in the dialog.
function Thumbnail({
  file,
  point,
  open,
  title,
}: {
  file: Attachment;
  point?: Point;
  open: () => void;
  title: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const video = file.type.startsWith("video/");
  useEffect(() => {
    if (video) return;
    const observer = new IntersectionObserver(
      ([item]) => {
        if (item.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [video]);
  return (
    <div className={s.thumbnail} ref={ref}>
      {visible && !video && (
        <Preview
          file={file}
          hideFilename
          expanded
          imagePreview={(url) => referenceImage(url, title, point)}
        />
      )}
      <button type="button" aria-label={"Open " + title} onClick={open}>
        {video && <span><Icon className={s.inlineIcon} name="play" size={14} /> View video</span>}
      </button>
    </div>
  );
}

function Why({
  item,
  persist,
  notify,
}: { item: Entry } & Pick<StorageProps, "persist" | "notify">) {
  const id = useId();
  const changes = useControlChanges();
  const [open, toggle] = useState(false);
  const [draft, write] = useState("");
  const [busy, saving] = useState(false);
  const [error, fail] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const memory = item.meta!.memory!;
  const hasNote = !!memory.observation.trim();
  async function save() {
    if (busy || hasNote || !draft.trim()) return;
    saving(true);
    fail("");
    try {
      await persist({
        ...item,
        revision: item.revision + 1,
        updated: new Date().toISOString(),
        meta: { ...item.meta, memory: { ...memory, observation: draft } },
      });
      write("");
      toggle(false);
      trigger.current?.focus({ preventScroll: true });
      notify("Saved to Taste");
    } catch (e) {
      fail(entryFailure(e, "text"));
    } finally {
      saving(false);
    }
  }
  return (
    <div>
      <div className={s.row}>
        <Tag>{kindOf(item)}</Tag>
        <Button
          ref={trigger}
          size="sm"
          variant="outline"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            toggle(!open);
            if (!open && !hasNote)
              requestAnimationFrame(() =>
                document
                  .getElementById(id)
                  ?.querySelector("textarea")
                  ?.focus({ preventScroll: true }),
              );
          }}
        >
          {open ? "Hide why" : hasNote ? "Read why" : "Write why"}
        </Button>
      </div>
      <AccordionPanel id={id} open={open}>
        {hasNote ? (
          <p className={s.reason}>{memory.observation}</p>
        ) : (
          <form
            className={s.inlineWhy}
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <Textarea
              changes={changes}
              aria-label="What do you like about it?"
              placeholder="What do you like about it?"
              value={draft}
              disabled={busy}
              onChange={(e) => write(e.target.value)}
            />
            {error && <p role="alert">{error}</p>}
            <Button
              size="sm"
              type="submit"
              variant="solid"
              disabled={busy || !draft.trim()}
            >
              {busy ? "Saving…" : "Save"}
            </Button>
          </form>
        )}
      </AccordionPanel>
    </div>
  );
}

export function Taste({
  initialReference,
  entries: all,
  notes,
  ...storage
}: StorageProps & { entries: Entry[]; notes: Entry[]; initialReference?:string }) {
  const entries = all.filter((item) => !item.meta?.memory?.page);
  const { values, refresh } = useTastePreviews(entries, storage.demo);
  const titleOf = (item: Entry) =>
    referenceTitle(item, values.get(item.meta!.memory!.url)?.title);
  const [kind, setKind] = useState<Kind | "All">("All");
  const [status, setStatus] = useState<
    "All notes" | "Missing notes" | "With notes"
  >("All notes");
  const [order, sort] = useState<(typeof orders)[number]>(orders[0]);
  const [reading, read] = useState<string|undefined>(initialReference);
  const selected = entries.find((item) => item.id === reading);
  const memory = selected?.meta?.memory;
  const [source, setSource] = useState<Entry>();
  const candidates = suggestions(notes, entries);
  const [limit, setLimit] = useState(4);
  const changes = useControlChanges();
  const [editing, edit] = useState<Entry | "new">();
  const [query, search] = useState("");
  const [group, filter] = useState("");
  const names = collectionNames(entries);
  const current = names.includes(group) ? group : "";
  const matches = entries.filter(
    (item) =>
      (status === "All notes" ||
        !!item.meta?.memory?.observation.trim() ===
          (status === "With notes")) &&
      (!current || item.meta?.collections?.includes(current)) &&
      [
        kindOf(item),
        titleOf(item),
        item.meta?.memory?.url,
        item.meta?.memory?.observation,
        item.meta?.files?.[0]?.name,
        ...(item.meta?.collections ?? []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const totals = new Map<Kind, number>();
  for (const item of matches)
    totals.set(kindOf(item), (totals.get(kindOf(item)) ?? 0) + 1);
  const results = matches
    .filter((item) => kind === "All" || kindOf(item) === kind)
    .sort(compareReferences(order, titleOf));
  const viewport = useRef<HTMLDivElement>(null);
  return (
    <>
      <title>Taste · Workbench</title>
      <ScrollArea viewport={viewport} className={s.scroll}>
        <div className={s.page}>
          <div className={s.heading}>
            <div>
              <h1>
                Taste
                <Count value={results.length} />
              </h1>
              {(storage.demo || local) && (
                <small>{storage.demo ? "Demo" : "This browser only"}</small>
              )}
            </div>
            <div className={s.actions}>
              <TasteImport
                entries={entries}
                demo={storage.demo}
                persist={storage.persist}
                done={() => {
                  setKind("All");
                  setStatus("All notes");
                  search("");
                  filter("");
                  storage.notify("Import complete");
                }}
              />
              <Button variant="solid" onClick={() => edit("new")}>
                Add reference
              </Button>
            </div>
          </div>
          {candidates.length > 0 && (
            <div className={s.suggestions}>
              <AccordionGroup changes={changes}>
                <Accordion
                  label={
                    <span>
                      From your notes
                      <Count value={candidates.length} />
                    </span>
                  }
                  defaultOpen={false}
                >
                  <p>
                    Personal notes about what you like, plus anything tagged
                    #taste. Save a copy to keep it here.
                  </p>
                  {candidates.slice(0, limit).map((item) => (
                    <div key={item.id} className={s.row}>
                      <p>{item.body}</p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSource(item);
                          edit("new");
                        }}
                      >
                        Review
                      </Button>
                    </div>
                  ))}
                  {limit < candidates.length && (
                    <Button onClick={() => setLimit(limit + 8)}>
                      Show more
                    </Button>
                  )}
                </Accordion>
              </AccordionGroup>
            </div>
          )}
          {!entries.length ? (
            <div className={s.empty}>
              <h3>What caught your eye?</h3>
              <p>
                Save a Pinterest board, an article, a photo or a video. Add what
                you like about it whenever you’re ready.
              </p>
              <p>
                Paste a link, write a title or import a folder of images and
                videos.
              </p>
            </div>
          ) : (
            <>
              <div className={s.filters}>
                <Input
                  changes={changes}
                  leading="Search"
                  aria-label="Search references"
                  placeholder="Search references"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <SingleSelect
                  label="Filter category"
                  changes={changes}
                  options={["All", ...kinds] as const}
                  value={kind}
                  format={(key) => (key === "All" ? "All categories" : key)}
                  count={(key) =>
                    key === "All" ? matches.length : (totals.get(key) ?? 0)
                  }
                  change={setKind}
                />
                <SingleSelect
                  changes={changes}
                  label="Filter notes"
                  options={
                    ["All notes", "Missing notes", "With notes"] as const
                  }
                  value={status}
                  change={setStatus}
                />
                {names.length > 0 && (
                  <SingleSelect
                    changes={changes}
                    label="Filter references"
                    value={current ? "c:" + current : "all"}
                    options={["all", ...names.map((n) => "c:" + n)]}
                    format={(key) =>
                      key === "all" ? "All collections" : key.slice(2)
                    }
                    change={(key) => filter(key === "all" ? "" : key.slice(2))}
                  />
                )}
                <SingleSelect
                  changes={changes}
                  label="Sort references"
                  options={orders}
                  value={order}
                  change={sort}
                />
              </div>
              {!results.length && <p>Try another word or clear your filters</p>}
              <Masonry>
                {results.map((item) => {
                  const { url, point } = item.meta!.memory!;
                  const file = item.meta?.files?.[0];
                  const title = titleOf(item);

                  return (
                    <article className={s.card} key={item.id}>
                      {!file && (
                        <LinkImage
                          src={values.get(url)?.image}
                          title={title}
                          open={() => read(item.id)}
                          refresh={() => refresh(item)}
                        />
                      )}
                      {file && (
                        <Thumbnail
                          open={() => read(item.id)}
                          title={title}
                          key={file.path}
                          file={file}
                          point={point}
                        />
                      )}
                      <div className={s.caption}>
                        <h3>
                          {!file ? (
                            <button
                              className={s.titleButton}
                              onClick={() => read(item.id)}
                            >
                              {title}
                            </button>
                          ) : (
                            title
                          )}
                          {sourceName(url) && (
                            <a
                              href={url}
                              aria-label={"Visit " + sourceName(url)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {" "}
                              <Icon className={s.inlineIcon} name="arrow-up-right" size={14} />
                            </a>
                          )}
                        </h3>
                        <Why
                          item={item}
                          persist={storage.persist}
                          notify={storage.notify}
                        />
                      </div>
                    </article>
                  );
                })}
              </Masonry>
            </>
          )}
        </div>
      </ScrollArea>
      {selected && memory && (
        <Dialog
          className={s.focusView}
          title={titleOf(selected)}
          close={() => read(undefined)}
        >
          {!selected.meta?.files?.[0] && (
            <LinkImage
              src={values.get(memory.url)?.image}
              title={titleOf(selected)}
              refresh={() => refresh(selected)}
            />
          )}
          {selected.meta?.files?.[0] && (
            <Preview
              file={selected.meta.files[0]}
              expanded
              hideFilename
              imagePreview={(url) =>
                referenceImage(
                  url,
                  titleOf(selected),
                  memory.point,
                  undefined,
                  true,
                )
              }
            />
          )}
          {memory.observation.trim() && (
            <p className={s.reason}>{memory.observation}</p>
          )}
          {sourceName(memory.url) && (
            <a href={memory.url} target="_blank" rel="noopener noreferrer">
              {sourceName(memory.url)} <Icon className={s.inlineIcon} name="arrow-up-right" size={14} />
            </a>
          )}
          <div className={s.row}>
            <small>{selected.meta?.collections?.join(" · ")}</small>
            <Button
              onClick={() =>
                storage.requestDelete(selected, () => read(undefined))
              }
            >
              Delete
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                read(undefined);
                edit(selected);
              }}
            >
              Edit
            </Button>
          </div>
        </Dialog>
      )}
      {editing && (
        <ReferenceEditor
          {...storage}
          source={source}
          names={names}
          group={current}
          entry={editing === "new" ? undefined : editing}
          close={() => {
            edit(undefined);
            setSource(undefined);
          }}
          saved={() => {
            setSource(undefined);
            edit(undefined);
            if (editing !== "new") return;
            setKind("All");
            setStatus("All notes");
            search("");
            filter("");
            viewport.current?.scrollTo(0, 0);
          }}
        />
      )}
    </>
  );
}
