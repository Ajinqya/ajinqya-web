import { CopyDecisions, Properties, useProperties } from "./studio-properties";
import { useEffect, useRef, useState } from "react";
import { copyExample, noMatches, type CopyExample } from "@/lib/product-copy";
import { Button } from "./button";
import { WrapPreview } from "./wrap-preview";
import s from "./writing.module.css";
import w from "./workspace.module.css";

const key = "workbench:product-copy:v1";
const first: CopyExample = {
  context: "Search · No matches",
  before: "No matches.",
  after: noMatches("sketches"),
  reason:
    "Show which search came up empty. Even one word from the entry can help someone find it.",
};
const blank: CopyExample = { context: "", before: "", after: "", reason: "" };
const fields = [
  ["context", "Where does this appear?", 1],
  ["before", "Original copy", 1],
  ["after", "Your version", 3],
  ["reason", "What does this help someone do?", 2],
] as const;

function readExamples(): CopyExample[] | null {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(data)) {
      const examples = data.map(copyExample);
      if (examples.every((item) => item !== null)) return examples;
    }
  } catch {}
  return null;
}

async function projectCopy(
  body: { action: "list" } | { action: "approve"; example: CopyExample },
) {
  const response = await fetch("/api/product-copy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error();
  return response.json();
}

function ApproveExample({
  example,
  onApproved,
}: {
  example: CopyExample;
  onApproved: () => void;
}) {
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  async function save() {
    setState("saving");
    try {
      const result = await projectCopy({ action: "approve", example });
      if (result.approved !== true) throw new Error();
      onApproved();
    } catch {
      setState("error");
    }
  }
  return (
    <>
      <Button variant="outline" loading={state === "saving"} onClick={save}>
        Approve for reuse
      </Button>
      {state === "error" && (
        <p role="alert">
          Couldn’t save your approval. Check the project file and try again
        </p>
      )}
    </>
  );
}

export function ProductCopy() {
  const { show } = useProperties();
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(first);
  const [saved, setSaved] = useState(readExamples);
  const [approved, setApproved] = useState<Set<string> | null>(null);
  const [error, setError] = useState("");
  const example = copyExample(draft);
  const duplicate = saved?.some(
    (item) => JSON.stringify(item) === JSON.stringify(example),
  );
  const local =
    process.env.NODE_ENV === "development" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

  useEffect(() => {
    if (!local) return;
    let active = true;
    // Compare in the browser so unapproved examples stay private.
    projectCopy({ action: "list" })
      .then(({ approved }: { approved: CopyExample[] }) => {
        if (active)
          setApproved(new Set(approved.map((item) => JSON.stringify(item))));
      })
      .catch(() => {
        // Approvals are idempotent, so the action is still safe to offer.
        if (active) setApproved(new Set());
      });
    return () => {
      active = false;
    };
  }, [local]);

  function start(next: CopyExample) {
    if (
      draft !== first &&
      !duplicate &&
      Object.values(draft).some(Boolean) &&
      !confirm("Discard your unsaved example?")
    )
      return;
    setDraft(next);
    show();
    requestAnimationFrame(() => form.current
      ?.querySelector<HTMLTextAreaElement>(
        next === blank ? '[name="context"]' : '[name="after"]',
      )
      ?.focus());
  }

  function store(next: CopyExample[]) {
    try {
      if (JSON.stringify(readExamples()) !== JSON.stringify(saved)) {
        setError(
          "Examples changed in another tab. Reload to see the latest versions.",
        );
        return;
      }
      localStorage.setItem(key, JSON.stringify(next));
      setSaved(next);
      setError("");
    } catch {
      setError(
        "Couldn’t save your changes. Check browser storage and try again.",
      );
    }
  }

  return (
    <div className={s.writing}>
      <div className={w.systemBar}>
        <h1 className="text-balance">Product copy</h1>
        <Button variant="outline" onClick={() => start(blank)}>
          New example
        </Button>
      </div>
      <p className="text-pretty">
        Explain what’s happening or what happened. Help the person do what they
        came here to do.
      </p>
      <CopyDecisions read={() => draft} />
      <Properties>
        <form className={s.writing}
          ref={form}
          onSubmit={(e) => {
            e.preventDefault();
            if (saved && example && !duplicate) store([example, ...saved]);
          }}
        >
          <div className={s.fields}>
            {fields.map(([id, label, rows]) => (
              <label key={id} className={s.field}>
                {label}
                <textarea
                  name={id}
                  required
                  maxLength={1000}
                  rows={rows}
                  value={draft[id]}
                  onChange={(e) => setDraft({ ...draft, [id]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <div className={s.actions}>
            <Button
              type="submit"
              variant="solid"
              disabled={!saved || !example || duplicate}
            >
              Save example
            </Button>
            <small role="status">
              {duplicate
                ? "Saved in this browser"
                : draft === first
                  ? "Search example · Saves in this browser"
                  : "Saves in this browser"}
            </small>
          </div>
          {(!saved || error) && (
            <p role="alert">
              {error || "Can’t read examples. Check browser storage and reload."}
            </p>
          )}
        </form>
      </Properties>
      {draft.after.trim() && <WrapPreview copy={draft.after} />}
      {!!saved?.length && (
        <section className={s.library}>
          <h2>Saved examples</h2>
          {local && (
            <>
              <p className="text-pretty">
                Approve an example to save it to Workbench. Your product copy
                skill can then use it in other projects
              </p>
              <p className="text-pretty">
                Removing an example here won’t delete a copy you’ve saved to the
                project
              </p>
            </>
          )}
          {saved.map((item) => (
            <article key={JSON.stringify(item)}>
              <h3>{item.context}</h3>
              <p>{item.before}</p>
              <p className="text-pretty">{item.after}</p>
              <small>{item.reason}</small>
              <div className={s.actions}>
                <Button onClick={() => start(item)}>
                  Use as starting point
                </Button>
                {approved &&
                  item.before !== item.after &&
                  (approved.has(JSON.stringify(item)) ? (
                    <small role="status">Approved for reuse</small>
                  ) : (
                    <ApproveExample
                      example={item}
                      onApproved={() =>
                        setApproved((current) =>
                          new Set(current).add(JSON.stringify(item)),
                        )
                      }
                    />
                  ))}
                <Button
                  onClick={() => {
                    if (confirm("Remove this example from this browser?"))
                      store(saved.filter((entry) => entry !== item));
                  }}
                >
                  Remove
                </Button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
