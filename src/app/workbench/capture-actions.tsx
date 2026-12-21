import { useRef } from "react";
import { Icon } from "@/components/ui/icon";
import { Button } from "./button";
import { Tooltip } from "./controls";
import { Tabs } from "./tabs";
import { DictationBar, type Recording } from "./dictation";
import s from "./workspace.module.css";

export function CaptureActions({ add, dictate, work = false, change, locked, state, recording }: {
  recording?: Recording;
  add?: (files: File[]) => void;
  dictate?: () => void;
  work?: boolean;
  change?: (work: boolean) => void;
  locked?: boolean;
  state?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      {add && <input hidden type="file" multiple ref={input} onChange={event => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = "";
        if (files.length) add(files);
      }} />}
      {(add || change) && <div className={s.capturePrefix}>
        <Tooltip label="Attach files or images">
          <Button variant="outline" aria-label="Attach files or images" data-state={state}
            disabled={!!recording} onClick={() => input.current?.click()} leading={<Icon name="plus" size={16} />} />
        </Tooltip>
        {change && <Tabs label="Save to workspace" options={["Personal", "Clueso"] as const}
          value={work ? "Clueso" : "Personal"} layout="Icon only" disabled={locked || !!recording}
          icons={{ Personal: "Home", Clueso: "monitor" }}
          change={value => change(value === "Clueso")} />}
      </div>}
      <DictationBar start={dictate} state={state} recording={recording} />
    </>
  );
}
