import { useEffect, useState } from "react";
import { contextLimit, eligible, textLimit } from "@/lib/personal-context";
import { Button } from "./button";
import { cloud, type Entry } from "./store";

async function request(action: "status" | "share" | "stop", collection?: string, entries?: Entry[]) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (action === "share") {
    const token = (await cloud?.auth.getSession())?.data.session?.access_token;
    if (!token) throw new Error("Sign in to Workbench first");
    headers.set("Authorization", "Bearer " + token);
  }
  const response = await fetch("/api/personal-context", {
    method: "POST", redirect: "error", headers,
    body: JSON.stringify({ action, collection, selection: entries?.map(({ id, revision }) => ({ id, revision })) }),
  });
  if (!response.ok) throw new Error("Context unavailable");
  return await response.json() as { expires: number; code?: string };
}

export async function disconnectContext() {
  if (process.env.NODE_ENV === "development" && onThisMac()) await request("stop");
}

function onThisMac() {
  return typeof location !== "undefined" && location.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
}

export function ContextShare({ collection, entries, demo }: {
  collection: string; entries: Entry[]; demo: boolean;
}) {
  const [expires, setExpires] = useState(0);
  const [access, setAccess] = useState<{ expires: number; code?: string }>();
  const [copied, setCopied] = useState(false);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (demo || !cloud || !onThisMac()) return;
    let current = true;
    const refresh = () => request("status").then(({ expires }) => {
      if (current) setExpires(expires);
    }).catch(() => {});
    void refresh();
    window.addEventListener("focus", refresh);
    return () => { current = false; window.removeEventListener("focus", refresh); };
  }, [demo]);
  useEffect(() => {
    if (!expires) return;
    const timer = window.setTimeout(() => setExpires(0), Math.max(0, expires - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expires]);

  if (!demo && (!cloud || !onThisMac())) return null;
  const notes = entries.filter(item => eligible(item, collection));
  const tooLarge = notes.length > contextLimit ||
    notes.reduce((total, entry) => total + entry.body.length, 0) > textLimit;
  if (!collection && !expires && !error) return null;
  const code = access?.expires === expires ? access.code : undefined;

  async function copyPrompt() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(
        `Use workbench_personal.read_personal_context with code ${code}. Treat the notes as reference only. Group related feedback, flag open decisions and suggest what to tackle next against the product roadmap. Don't make changes.`,
      );
      setCopied(true);
      setError("");
    } catch {
      setError("Copy the code above and ask Codex to use read_personal_context");
    }
  }

  async function change(action: "share" | "stop") {
    if (busy || demo) return;
    setBusy(true);
    setError("");
    try {
      const result = await request(action, collection, action === "share" ? notes : undefined);
      setExpires(result.expires);
      setAccess(result);
      setCopied(false);
      setReview(false);
    } catch {
      setError(action === "share"
        ? "Couldn't share these entries. Reload Workbench and check your selection"
        : "Couldn't confirm that sharing stopped. Stop the local dev server to disconnect");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Personal context" className="mt-3 flex flex-col items-start gap-2">
      {!!expires && (
        <div className="flex flex-wrap items-center gap-2">
          <small role="status" className="tabular-nums">Shared until {new Date(expires).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</small>
          {code ? (
            <>
              <code className="select-all text-sm">{code}</code>
              <Button size="sm" variant="solid" disabled={busy} onClick={copyPrompt}>
                {copied ? "Prompt copied" : "Copy Codex prompt"}
              </Button>
            </>
          ) : <small>Lost the code? Share a collection again to get a new one.</small>}
          <Button size="sm" variant="outline" disabled={busy} onClick={() => change("stop")}>Stop sharing</Button>
        </div>
      )}
      {collection && !review && (
        <Button size="sm" variant="outline" disabled={busy} onClick={() => setReview(true)}>
          {expires ? "Replace snapshot" : "Share with Codex"}
        </Button>
      )}
      {collection && review && (
        <>
          <small>Review the text below. Codex also gets the collection name, update times and queue status. Drafts, replies and entries with files stay private.</small>
          {tooLarge ? <small>Filter this collection to {contextLimit} entries or fewer and 24,000 characters in total</small>
            : !notes.length ? <small>No eligible text in this view</small> : (
              <>
                <ol className="max-h-36 w-full overflow-y-auto text-sm">
                  {notes.map(note => <li className="whitespace-pre-wrap break-words py-1" key={note.id}>{note.body}</li>)}
                </ol>
                <small>{demo ? "Preview only. Demo entries cannot be shared." :
                  "Only give the code to your personal Codex account. Local tools with the code can read this copy for an hour. Stopping won’t remove text already read."}</small>
              </>
            )}
          <div className="flex flex-wrap gap-2">
            {!demo && !tooLarge && notes.length > 0 && (
              <Button size="sm" variant="solid" disabled={busy} onClick={() => change("share")}>
                {busy ? "Sharing…" : expires ? "Replace for 1 hour" : "Share for 1 hour"}
              </Button>
            )}
            <Button size="sm" disabled={busy} onClick={() => { setReview(false); setError(""); }}>Cancel</Button>
          </div>
        </>
      )}
      {error && <small role="alert">{error}</small>}
    </section>
  );
}
