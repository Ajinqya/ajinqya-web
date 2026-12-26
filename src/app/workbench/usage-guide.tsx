import { Accordion } from "./accordion";
import { useState } from "react";
import guides from "../../../packages/design/usage.json";
import { Button } from "./button";
import { Textarea } from "./input";
import { useControlChanges } from "./controls";
import type { ComponentName } from "./system-navigation";
import x from "./studio.module.css";

type Guidance = {
  status: string;
  use: string;
  instead: ComponentName;
  when: string;
  example: string;
  variants?: Record<string, string>;
};

export function UsageGuide({ name }: { name: ComponentName }) {
  const guide: Guidance = { ...guides[name], instead: guides[name].instead as ComponentName };
  const changes = useControlChanges();
  const key = "design:usage:v1:" + name;
  const [note, setNote] = useState(() => {
    try { return localStorage.getItem(key) ?? ""; } catch { return ""; }
  });
  const [editing, edit] = useState(false);
  const [message, report] = useState("");
  function update(value: string) {
    setNote(value);
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
      report(value ? "Saved in this browser" : "");
    } catch {
      report("Couldn’t save here. Copy your note before leaving.");
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(JSON.stringify({ component: name, ...guide,
        ...(note.trim() && { proposedChange: note.trim() }) }, null, 2));
      report(note.trim() ? "Guide and proposed change copied" : "Guide copied");
    } catch {
      report("Couldn’t copy. Select the text and copy it manually.");
    }
  }
  return (
    <Accordion className={x.guide} defaultOpen={false} label={
      <span>Usage guidelines <small>{guide.status}{note.trim() && " · Note added"}</small></span>
    }>
      <dl>
        <dt>Consider {guide.instead}</dt><dd>{guide.when}</dd>
        {guide.variants && <><dt>Variants</dt><dd><dl>
          {Object.entries(guide.variants).map(([variant, reason]) =>
            <div key={variant}><dt>{variant}</dt><dd>{reason}</dd></div>)}
        </dl></dd></>}
        <dt>Example</dt><dd>{guide.example}</dd>
      </dl>
      {editing && <Textarea changes={changes} aria-label={"Proposed change for " + name}
        placeholder="What would you change, and why?" rows={3} value={note}
        onChange={event => update(event.target.value)} />}
      <div className={x.row}>
        <Button size="sm" variant="outline" aria-expanded={editing} onClick={() => edit(!editing)}>
          {editing ? "Hide note" : note ? "Edit note" : "Suggest a change"}
        </Button>
        <Button size="sm" onClick={copy}>{note.trim() ? "Copy guide and note" : "Copy guide"}</Button>
        <small role="status">{message || (editing && "Notes stay in this browser")}</small>
      </div>
    </Accordion>
  );
}
