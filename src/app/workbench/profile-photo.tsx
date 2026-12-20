import { useEffect, useEffectEvent, useRef, useState } from "react";
import { profilePhoto, readPhoto, savePhoto, type PhotoRef } from "./store";
import type { MenuAction } from "./menu";

const types = ["image/jpeg", "image/png", "image/webp"];
const sample = { id: "Workbench", key: null };

async function crop(file: File) {
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const side = Math.min(image.width, image.height);
    const context = canvas.getContext("2d");
    if (!context) throw Error("Unavailable");
    context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2,
      side, side, 0, 0, 256, 256);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(blob => blob ? resolve(blob) : reject(), "image/webp", 0.9));
  } finally {
    image.close();
  }
}

export function useProfilePhoto(demo: boolean, notify: (text: string, tone?: "error") => void) {
  const picker = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState<PhotoRef>(sample);
  const [src, setSrc] = useState<string>();
  const [busy, setBusy] = useState(!demo);
  const account = useRef<HTMLButtonElement>(null);
  const url = useRef<string | undefined>(undefined);

  function show(photo?: Blob | null) {
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = photo ? URL.createObjectURL(photo) : undefined;
    setSrc(url.current);
  }

  const loadFailed = useEffectEvent(() => notify("Couldn't load your photo. Reload Workbench to try again", "error"));
  const active = useRef(true);
  useEffect(() => {
    let cancelled = false;
    active.current = true;
    if (!demo) {
      void profilePhoto().then(async ref => {
        if (cancelled) return;
        setProfile(ref);
        const blob = await readPhoto(ref);
        if (!cancelled) show(blob);
      }).catch(() => {
        if (!cancelled) loadFailed();
      }).finally(() => {
        if (!cancelled) setBusy(false);
      });
    }
    return () => {
      cancelled = true;
      active.current = false;
      if (url.current) URL.revokeObjectURL(url.current);
    };
  }, [demo]);

  async function change(file: File | null) {
    if (busy) return false;
    if (file && (!types.includes(file.type) || file.size > 10 * 1024 * 1024)) {
      notify("Choose a JPG, PNG or WebP up to 10 MB", "error");
      return false;
    }
    setBusy(true);
    try {
      const photo = file ? await crop(file).catch(() => null) : null;
      if (!active.current) return false;
      if (file && !photo) {
        notify("Couldn't read that image. Choose another photo", "error");
        return false;
      }
      const next = demo ? { ...sample, key: photo ? "demo" : null } : await savePhoto(profile, photo);
      if (!active.current) return false;
      setProfile(next);
      show(photo);
      if ("cleanupFailed" in next && next.cleanupFailed)
        notify("Profile updated, but the old file couldn't be deleted", "error");
      else notify(photo ? (demo ? "Photo added for this preview" : "Photo saved") : "Photo removed");
      return true;
    } catch {
      notify("Couldn't update your photo. Reload Workbench and try again", "error");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const actions: MenuAction[] = [{
    label: profile.key ? "Change photo" : "Add photo",
    disabled: busy,
    run: () => picker.current?.click(),
  }, ...(profile.key ? [{
    label: "Remove photo", disabled: busy, run: () => void change(null),
  }] : [])];

  return {
    seed: profile.id, src, actions, account,
    picker: (
      <input hidden ref={picker} type="file" accept={types.join(",")} aria-label="Profile photo"
        onChange={event => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void change(file);
        }} />
    ),
  };
}
