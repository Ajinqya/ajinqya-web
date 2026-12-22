import { useRef } from "react";
import { Button } from "./button";

export function FilePicker({
  file,
  change,
  accept,
  disabled,
  hideFilename,
  label = "Choose file",
}: {
  file?: File;
  change: (file?: File) => void;
  accept?: string;
  disabled?: boolean;
  hideFilename?: boolean;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--space-2)",
        flexWrap: "wrap",
      }}
    >
      <input
        hidden
        ref={input}
        type="file"
        disabled={disabled}
        accept={accept}
        aria-label={label}
        onChange={(event) => {
          const selected = event.target.files?.[0];
          if (selected) change(selected);
          event.target.value = "";
        }}
      />
      <Button
        variant="outline"
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        {file ? "Replace file" : label}
      </Button>
      <small aria-live="polite" style={{ overflowWrap: "anywhere" }}>
        {!hideFilename && file?.name}
      </small>
      {file && (
        <Button disabled={disabled} onClick={() => change(undefined)}>
          Remove
        </Button>
      )}
    </div>
  );
}
