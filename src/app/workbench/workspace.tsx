"use client";

import { useEffect, useRef, useState } from "react";
import { changeEntry, cloud, listEntries, local, type Entry } from "./store";
import styles from "./workspace.module.css";

export function Workspace() {
  const [state, setState] = useState("Loading…");
  const [entries, setEntries] = useState<Entry[] | null>(null);

  useEffect(() => {
    let version = 0;
    async function open(signedIn: boolean) {
      const attempt = ++version;
      setEntries(null);
      setState("Loading…");
      try {
        if (!local) {
          if (!cloud) return setState("Sign-in isn’t configured yet.");
          if (!signedIn) return setState("Private workspace");
          const { data, error } = await cloud.rpc("is_workbench_owner");
          if (attempt !== version) return;
          if (error) throw error;
          if (!data) return setState("This account doesn’t have access.");
        }
        const items = await listEntries();
        if (attempt === version) {
          setState("Ready");
          setEntries(items);
        }
      } catch {
        if (attempt === version) setState("Couldn’t open Workbench. Check your connection and reload.");
      }
    }
    if (local || !cloud) void open(false);
    let current: string | null | undefined;
    const subscription = cloud?.auth.onAuthStateChange((_, session) => {
      const id = session?.user.id ?? null;
      if (id === current) return;
      current = id;
      void open(!!id);
    });
    return () => { version++; subscription?.data.subscription.unsubscribe(); };
  }, []);

  async function login() {
    if (!cloud) return;
    const { error } = await cloud.auth.signInWithOAuth({
      provider: "google", options: { redirectTo: location.origin + "/workbench", queryParams: { prompt: "select_account" } },
    });
    if (error) setState("Sign-in failed. Please try again.");
  }

  async function logout() {
    if (document.querySelector("form[data-dirty=true]") && !confirm("Discard unsaved changes and sign out?")) return;
    const result = await cloud?.auth.signOut({ scope: "local" });
    if (result?.error) window.alert("Couldn’t sign out. Please reconnect and retry.");
  }

  return <>
    <div className={styles.row}>
      <span role="status">{entries ? local ? "Local preview · Only in this browser" : "Private" : state}</span>
      {cloud && state === "Private workspace" && !entries && <button onClick={login}>Continue with Google</button>}
      {cloud && state !== "Private workspace" && state !== "Loading…" && <button onClick={logout}>Sign out</button>}
    </div>
    {entries && <Desk initial={entries} />}
  </>;
}

function Desk({ initial }: { initial: Entry[] }) {
  const [items, setItems] = useState(initial);
  const [kind, setKind] = useState<Entry["kind"]>("inbox");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Entry | null>(null);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const editor = useRef<HTMLTextAreaElement>(null);
  const dirty = body !== (editing?.body ?? "");
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) { e.preventDefault(); }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function edit(item: Entry | null) {
    if (dirty && !confirm("Discard unsaved changes?")) return;
    setEditing(item);
    setBody(item?.body ?? "");
    setMessage("");
    editor.current?.focus();
    editor.current?.scrollIntoView({ block: "center" });
  }

  async function save(destination: Entry["kind"], remove = false) {
    if (busy || (!remove && !body.trim())) return;
    if (remove && !confirm("Delete this entry permanently?")) return;
    setBusy(true);
    setMessage("");
    try {
      const entry = {
        id: editing?.id ?? crypto.randomUUID(), kind: destination, body,
        updated: new Date().toISOString(), revision: (editing?.revision ?? 0) + 1,
      };
      await changeEntry(entry, remove);
      setItems(previous => [...(remove ? [] : [entry]), ...previous.filter(i => i.id !== entry.id)]);
      setEditing(null);
      setKind(destination);
      setQuery("");
      setBody("");
      setMessage(remove ? "Deleted" : destination === "note" ? "Saved in Notes" : "Saved in Inbox");
    } catch (e) {
      setMessage(e instanceof Error && e.message.startsWith("This entry") ? e.message : "Couldn’t save. Your text is still here. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const search = query.trim().toLowerCase();
  const visible = items.filter(item => search ? item.body.toLowerCase().includes(search) : item.kind === kind)
    .sort((a,b) => Date.parse(b.updated) - Date.parse(a.updated));
  const target = editing?.kind ?? kind;
  return <>
    <form data-dirty={dirty} className={styles.editor} onSubmit={e => { e.preventDefault(); void save(target); }}>
      <textarea ref={editor} aria-label="Entry" placeholder={target === "note" ? "Start a note…" : "What’s on your mind?"}
        value={body} rows={editing || kind === "note" ? 10 : 4} readOnly={busy}
        onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") e.currentTarget.form?.requestSubmit(); }}
        onChange={e => { setBody(e.target.value); setMessage(""); }} />
      <fieldset disabled={busy}>
        {editing && <>
          <button type="button" onClick={() => save(target,true)}>Delete</button>
          <button type="button" onClick={() => edit(null)}>Cancel</button>
          {target === "inbox" && <button type="button" disabled={!body.trim()} onClick={() => save("note")}>Move to Notes</button>}
        </>}
        <button className={styles.primary} disabled={!body.trim() || !dirty}>
          {busy ? "Saving…" : editing ? "Save changes" : kind === "note" ? "Save note" : "Capture"}
        </button>
      </fieldset>
    </form>
    <p className={styles.status} role="status">{message || (dirty ? "Unsaved" : "")}</p>
    <div className={styles.filters}>
      {(["inbox","note"] as const).map(k => <button key={k} disabled={busy} aria-pressed={!search && kind === k}
        onClick={() => {setKind(k); setQuery("");}}>
        {k === "note" ? "Notes" : "Inbox"} <small>{items.filter(i => i.kind === k).length}</small>
      </button>)}
      <input type="search" placeholder="Search everything" aria-label="Search everything" value={query} onChange={e => setQuery(e.target.value)} />
    </div>
    {!visible.length && <p className={styles.empty}>{search ? "No matches." : kind === "note" ? "No notes yet." : "Your inbox is empty."}</p>}
    {visible.map(item => {
      const link = item.body.match(/https?:\/\/[^\s]+/i)?.[0];
      return <div className={styles.item} key={item.id}>
        <button disabled={busy} onClick={() => edit(item)}>
          <span>{item.body}</span>
          <small>{search && (item.kind === "note" ? "Notes · " : "Inbox · ")}
            {new Date(item.updated).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"})}</small>
        </button>
        {link && <a href={link} target="_blank" rel="noreferrer">Open link</a>}
      </div>;
    })}
  </>;
}
