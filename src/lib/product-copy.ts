import type { Filter } from "@/app/workbench/entry-views";

export function emptyLibrary(filter: Filter, hasEntries: boolean) {
  if (filter === "Drafts") return "Anything you save as a draft shows up here";
  if (!hasEntries) return "Send a message or save a draft to see it here";
  if (filter === "Files")
    return "No files here. Choose Everything to see all entries";
  return "Nothing here yet.";
}

export function attachmentError(files: Pick<File, "name" | "size">[]) {
  const invalid = files.find(
    (file) => !file.size || file.size > 20 * 1024 * 1024,
  );
  if (!invalid) return null;
  const file = files.length === 1 ? "This file" : `"${invalid.name}"`;
  return invalid.size
    ? `${file} is too large. Choose a file that’s 20 MB or smaller`
    : `${file} is empty. Check the file or choose another one`;
}

export function entryFailure(
  error: unknown,
  operation: "delete" | "text" | "other",
) {
  const message = error instanceof Error ? error.message : "";
  if (/^(This entry|Update Workbench|Couldn't confirm the change)/.test(message)) return message;
  if (operation === "delete")
    return "Couldn't delete this entry. Check your connection and try again";
  if (operation === "text")
    return "Couldn't save your entry. Your text is still here. Try saving again";
  return "Couldn’t save. Check your connection and Workbench storage setup.";
}

export function noMatches(query: string) {
  const term = query.trim();
  return term && term.length <= 48
    ? `Couldn't find "${term}". Try searching for a word you remember`
    : "Couldn't find a match. Try searching for a word you remember";
}

export type CopyExample = {
  context: string;
  before: string;
  after: string;
  reason: string;
};

export function copyExample(value: unknown): CopyExample | null {
  if (!value || typeof value !== "object") return null;
  const { context, before, after, reason } = value as CopyExample;
  if (
    ![context, before, after, reason].every(
      (field) =>
        typeof field === "string" && field.trim() && field.length <= 1000,
    )
  )
    return null;
  return {
    context: context.trim(),
    before: before.trim(),
    after: after.trim(),
    reason: reason.trim(),
  };
}
