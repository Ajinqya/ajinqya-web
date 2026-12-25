import { useState } from "react";
import { sidebarDefaults, sidebarRanges } from "@/lib/workbench-foundations";
import { Avatar } from "./controls";
import { Modal } from "./modal";
import { FilePicker } from "./file-picker";
import { Button } from "./button";

import { InputEditor } from "./input-design";
import { Properties, PropertyGroup } from "./studio-properties";
import { MetricFields } from "./component-fields";
import type { Theme } from "./appearance";
import s from "./workspace.module.css";

export function TextareaEditor({ theme }: { theme: Theme }) {
  return <InputEditor theme={theme} multiline />;
}
export function ModalEditor() {
  const [mode, setMode] = useState<"inline" | "open" | "closed">("inline");
  const close = () => setMode(mode === "open" ? "inline" : "closed");
  return (
    <div className={s.buttonPreview}>
      {mode !== "closed" && (
        <Modal key={mode} title="Replace file?" inlinePreview={mode === "inline"} close={close}>
          <p>A file named Recording.mp4 already exists in this folder.</p>
          <div className={s.modalActions}>
            <Button variant="outline" onClick={close}>Cancel</Button>
            <Button variant="solid" onClick={close}>Replace</Button>
          </div>
        </Modal>
      )}
      <div className={s.buttonOptions}>
        <Button variant="outline" onClick={() => setMode("open")}>Open modal</Button>
      </div>
    </div>
  );
}

export function FilePickerEditor() {
  const [file, setFile] = useState<File>();
  return <div className={s.buttonPreview}><FilePicker file={file} change={setFile} /></div>;
}

export function AvatarEditor({ theme: { changes, stage } }: { theme: Theme }) {
  const values = { ...sidebarDefaults, ...changes.sidebarLayout };
  const { avatarSize, avatarRadius } = sidebarRanges;
  return (
    <div className={s.buttonEditor}>
      <div className={s.buttonPreview}>
        <Avatar
          label="Avatar preview"
          size={values.avatarSize}
          radius={values.avatarRadius}
        />
      </div>
      <Properties>
        <PropertyGroup label="Avatar" defaultOpen>
          <MetricFields
            ranges={{ avatarSize, avatarRadius }}
            values={values}
            edit={(key, value) =>
              stage({
                ...changes,
                sidebarLayout: { ...changes.sidebarLayout, [key]: value },
              })
            }
          />
        </PropertyGroup>
      </Properties>
    </div>
  );
}
