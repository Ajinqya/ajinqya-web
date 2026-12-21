import { useState } from "react";
import { sidebarDefaults, sidebarRanges } from "@/lib/workbench-foundations";
import { Avatar } from "./controls";
import { Modal } from "./modal";
import { FilePicker } from "./file-picker";
import { Button } from "./button";
import { ButtonEditor } from "./button-design";
import { InputEditor } from "./input-design";
import { Properties, PropertyGroup } from "./studio-properties";
import { MetricFields } from "./component-fields";
import type { Theme } from "./appearance";
import s from "./workspace.module.css";

export function TextareaEditor({ theme }: { theme: Theme }) {
  return <InputEditor theme={theme} multiline />;
}
export function ModalEditor({ theme }: { theme: Theme }) {
  const [open, setOpen] = useState(false);
  return (
    <ButtonEditor
      theme={theme}
      specimen={
        <>
          <Button variant="outline" onClick={() => setOpen(true)}>
            Open modal
          </Button>
          {open && (
            <Modal title="Modal" close={() => setOpen(false)}>
              <p>Press Escape to close this window</p>
              <Button variant="solid" onClick={() => setOpen(false)}>
                Done
              </Button>
            </Modal>
          )}
        </>
      }
    />
  );
}
export function FilePickerEditor({ theme }: { theme: Theme }) {
  const [file, setFile] = useState<File>();
  return (
    <ButtonEditor
      theme={theme}
      specimen={<FilePicker file={file} change={setFile} />}
    />
  );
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
