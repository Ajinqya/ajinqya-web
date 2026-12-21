import { useEffect, useRef, useState } from "react";
import { entryFailure } from "@/lib/product-copy";
import { Avatar, useControlChanges } from "./controls";
import { Button } from "./button";
import { Accordion, AccordionGroup } from "./accordion";
import { FilePicker } from "./file-picker";
import { SingleSelect } from "./select";
import { suggestions, type StylePage } from "./memory";
import { StyleEditor } from "./style-page";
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
  persist: (entry: Entry, remove?: boolean) => Promise<void>;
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

function MemoryEditor({
  source,
  entry,
  names,
  group,
  close,
  saved,
  persist,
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
  const [title, setTitle] = useState(previous?.title ?? "");
  const [link, setLink] = useState(
    previous?.url ?? (source && urlOf(source)) ?? "",
  );
  const [note, setNote] = useState(previous?.observation ?? source?.body ?? "");
  const [groups, setGroups] = useState(
    entry?.meta?.collections?.join(", ") ?? group,
  );
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const existing = entry?.meta?.files?.[0];
  const quickLink = !link && /^https?:\/\/\S+$/i.test(note.trim());
  const url = quickLink ? note.trim() : link.trim();
  const hasContent = !!(title.trim() || url || note.trim() || file || existing);
  async function save(remove = false) {
    if (busy || (!hasContent && !remove)) return;
    if (
      remove &&
      !confirm(
        existing
          ? "Delete this memory and its attachment?"
          : "Delete this memory?",
      )
    )
      return;
    if (!remove && url && !sourceName(url))
      return setError("Use a link that starts with https:// or http://");
    if (
      file &&
      !remove &&
      (!/^(image|video)\//.test(file.type) || file.size > 20 * 1024 * 1024)
    )
      return setError("Choose an image or video up to 20 MB");
    setBusy(true);
    setError("");
    try {
      await withUploads(
        file && !remove ? [file] : [],
        demo,
        async (uploaded) => {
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
              collections: [
                ...new Set(
                  groups
                    .split(",")
                    .map((name) => name.trim())
                    .filter(Boolean),
                ),
              ],
              memory: {
                title: title.trim(),
                url,
                observation: quickLink ? "" : note,
                sourceId: previous?.sourceId ?? source?.id,
              },
            },
          };
          await persist(next, remove);
          return next;
        },
      );
    } catch (cause) {
      setError(entryFailure(cause, remove ? "delete" : "other"));
      setBusy(false);
      return;
    }
    if (remove) close();
    else saved();
    const message = remove ? "Memory deleted" : "Memory saved";
    if (existing && (file || remove)) {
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
      title={entry ? "Edit memory" : "Add memory"}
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
          <label>
            What caught your eye?
            <Textarea
              changes={changes}
              placeholder="Write a thought or paste a link…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          {existing && !file && <Preview file={existing} expanded />}
          <FilePicker
            file={file}
            change={setFile}
            accept="image/*,video/*"
            label={existing ? "Replace attachment" : "Choose file"}
          />
          <small>Image or video up to 20 MB</small>
          <AccordionGroup changes={changes}>
            <Accordion
              label="Link, title and collections"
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
                Title
                <Input
                  changes={changes}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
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
            {entry && <Button onClick={() => void save(true)}>Delete</Button>}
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

// Avoid downloading the full archive when Profile opens.
function AttachmentPreview({ file }: { file: Attachment }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([item]) => setVisible(item.isIntersecting),
      { rootMargin: "400px" },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <div className={s.media} ref={ref}>
      {visible && <Preview file={file} expanded />}
    </div>
  );
}

export function Profile({
  entries: all,
  notes,
  photo,
  ...storage
}: StorageProps & { entries: Entry[]; notes: Entry[]; photo?: string }) {
  const entries = all.filter((item) => !item.meta?.memory?.page);
  const [page, openPage] = useState<StylePage>();
  const [source, setSource] = useState<Entry>();
  const candidates = suggestions(notes, entries);
  const [limit, setLimit] = useState(4);
  const changes = useControlChanges();
  const [editing, edit] = useState<Entry | "new">();
  const [query, search] = useState("");
  const [group, filter] = useState("");
  const names = collectionNames(entries);
  const current = names.includes(group) ? group : "";
  const results = entries
    .filter(
      (item) =>
        (!current || item.meta?.collections?.includes(current)) &&
        [
          item.meta?.memory?.title,
          item.meta?.memory?.url,
          item.meta?.memory?.observation,
          item.meta?.files?.[0]?.name,
          ...(item.meta?.collections ?? []),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => b.updated.localeCompare(a.updated));
  const viewport = useRef<HTMLDivElement>(null);
  return (
    <>
      <title>Profile · Workbench</title>
      <ScrollArea viewport={viewport} className={s.scroll}>
        <div className={s.page}>
          <div className={s.identity}>
            <Avatar src={photo} size={64} radius={0} />
            <div>
              <small>
                Profile
                {storage.demo
                  ? " · Demo"
                  : local
                    ? " · This browser only"
                    : " · Supabase"}
              </small>
              <h1>Ajinkya Gajbhiye</h1>
            </div>
          </div>
          <div className={s.pages}>
            {(["Taste", "Writing", "Speaking"] as const).map((name) => (
              <Button
                key={name}
                variant="outline"
                onClick={() => openPage(name)}
              >
                {name}
              </Button>
            ))}
          </div>
          {candidates.length > 0 && (
            <div className={s.suggestions}>
              <AccordionGroup changes={changes}>
                <Accordion
                  label={`From your notes (${candidates.length})`}
                  defaultOpen={false}
                >
                  <p>
                    Personal notes about what you like, plus anything tagged
                    #memory. Save a copy to keep it here.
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
          <div className={s.row}>
            <h2>Memory</h2>
            <Button variant="solid" onClick={() => edit("new")}>
              Add memory
            </Button>
          </div>
          {!entries.length ? (
            <div className={s.empty}>
              <h3>What caught your eye?</h3>
              <p>
                Save a Pinterest board, an article, a photo or a video. Add what
                you like about it whenever you’re ready.
              </p>
              <p>You can also write a thought on its own.</p>
            </div>
          ) : (
            <>
              <div className={s.filters}>
                <Input
                  changes={changes}
                  aria-label="Search memories"
                  placeholder="Search memories"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {names.length > 0 && (
                  <SingleSelect
                    changes={changes}
                    label="Filter memories"
                    value={current ? "c:" + current : "all"}
                    options={["all", ...names.map((n) => "c:" + n)]}
                    format={(key) =>
                      key === "all" ? "All collections" : key.slice(2)
                    }
                    change={(key) => filter(key === "all" ? "" : key.slice(2))}
                  />
                )}
              </div>
              {!results.length && <p>Try another word or clear your filters</p>}
              <div className={s.grid}>
                {results.map((item) => {
                  const { url, title, observation } = item.meta!.memory!;
                  const file = item.meta?.files?.[0];
                  const host = sourceName(url);
                  return (
                    <article key={item.id}>
                      {file && (
                        <AttachmentPreview key={file.path} file={file} />
                      )}
                      {host && (
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          {host} ↗
                        </a>
                      )}
                      {title && <h3>{title}</h3>}
                      {!title && host && (
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          {url}
                        </a>
                      )}
                      {observation && <p>{observation}</p>}
                      <div className={s.row}>
                        <small>{item.meta?.collections?.join(" · ")}</small>
                        <Button size="sm" onClick={() => edit(item)}>
                          Edit
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </ScrollArea>
      {page && (
        <StyleEditor
          page={page}
          entry={all.find((item) => item.meta?.memory?.page === page)}
          persist={storage.persist}
          close={() => openPage(undefined)}
          saved={() => {
            openPage(undefined);
            storage.notify(page + " saved");
          }}
        />
      )}
      {editing && (
        <MemoryEditor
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
            search("");
            filter("");
            viewport.current?.scrollTo(0, 0);
          }}
        />
      )}
    </>
  );
}
