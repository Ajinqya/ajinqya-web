import { useRef, useState } from "react";
import {
  avatarColours, choices, gridPortrait, readRecipe, shuffle, starter, type GridRecipe,
} from "@/lib/grid-avatar";
import { Avatar, useControlChanges } from "./controls";
import { Dialog } from "./entry-dialogs";
import { Button } from "./button";
import { SingleSelect } from "./select";
import { Tabs } from "./tabs";
import s from "./avatar-editor.module.css";

const tabs = ["Face", "Hair", "Details", "Outfit"] as const;
const groups = {
  Face: ["skin", "face", "nose", "mouth"],
  Hair: ["ink"],
  Details: ["glasses", "beard", "presentation"],
  Outfit: ["shirt", "fabric", "ground"],
} as const;
const labels: Record<keyof GridRecipe, string> = {
  skin: "Skin tone", face: "Face shape", nose: "Nose", mouth: "Expression",
  presentation: "Presentation", hair: "Hairstyle", ink: "Hair colour",
  beard: "Facial hair", glasses: "Glasses", shirt: "Neckline",
  fabric: "Clothing colour", ground: "Background",
};

function preview(recipe: GridRecipe) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(gridPortrait(recipe));
}

// Rasterise only our generated art. Account storage never sees a recipe or arbitrary SVG.
export async function avatarImage(recipe: GridRecipe): Promise<Blob> {
  const image = new Image();
  image.src = preview(recipe);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw Error("Canvas unavailable");
  context.drawImage(image, 0, 0, 256, 256);
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(Error("No image")), "image/png");
  });
}

function download(recipe: GridRecipe) {
  const json = JSON.stringify({ version: 3, seed: "grid", facing: "Grid", ...recipe }, null, 2);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  link.download = "grid-avatar.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function AvatarEditor({ initial, replacing, demo, busy, close, save }: {
  initial?: GridRecipe;
  replacing: boolean;
  demo: boolean;
  busy: boolean;
  close: () => void;
  save: (recipe: GridRecipe) => Promise<boolean>;
}) {
  const changes = useControlChanges();
  const [tab, setTab] = useState<typeof tabs[number]>("Face");
  const [draft, setDraft] = useState(initial ?? starter);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const disabled = busy || reading;
  const src = preview(draft);

  async function load(recipe: File) {
    setReading(true);
    try {
      const next = recipe.size <= 4096 && readRecipe(JSON.parse(await recipe.text()));
      if (!next) throw Error("Invalid recipe");
      setDraft(next);
      setError("");
    } catch {
      setError("Couldn't read that recipe. Choose a JSON file saved from the avatar editor");
    } finally {
      setReading(false);
    }
  }

  async function apply() {
    setError("");
    if (!await save(draft)) setError("Couldn't save your avatar. Try again");
  }

  return (
    <Dialog title={initial ? "Edit avatar" : "Create avatar"} close={close} busy={busy} className={s.dialog}>
      <div className={s.layout}>
        <div className={s.preview}>
          <Avatar className={s.portrait} src={src} label="Avatar preview" />
          <div className={s.tools}>
            <Avatar className={s.tile} src={src} label="Sidebar size" />
            <Button variant="outline" disabled={disabled} onClick={() => setDraft(shuffle(draft))}>
              Shuffle
            </Button>
          </div>
        </div>
        <div className={s.editor}>
          <Tabs label="Avatar features" options={tabs} value={tab} change={setTab} disabled={disabled}>
            <div className={s.fields}>
              {tab === "Hair" && (
                <div>
                  <div className={s.caption}>Hairstyle · {draft.hair}</div>
                  <div role="group" aria-label="Hairstyle" className={s.cuts}>
                    {choices.hair.map(hair => (
                      <Button key={hair} aria-label={hair} aria-pressed={draft.hair === hair}
                        variant={draft.hair === hair ? "solid" : "ghost"}
                        size="lg" disabled={disabled} onClick={() => setDraft({ ...draft, hair })}
                        leading={<Avatar className={s.cut} src={preview({ ...draft, hair })} />} />
                    ))}
                  </div>
                </div>
              )}
              {groups[tab].map(key => {
                const palette: Record<string, string> | undefined =
                  key in avatarColours ? avatarColours[key as keyof typeof avatarColours] : undefined;
                return (
                  <div className={s.row} key={key}>
                    <span>{labels[key]}</span>
                    <SingleSelect
                      label={labels[key]}
                      value={draft[key]}
                      options={choices[key]}
                      changes={changes}
                      swatch={palette ? value => palette[value] : undefined}
                      disabled={disabled}
                      change={value => setDraft({ ...draft, [key]: value })}
                    />
                  </div>
                );
              })}
            </div>
          </Tabs>
        </div>
      </div>
      <div className={s.notice}>
        {error ? <span role="alert">{error}</span> : <>
          {replacing ? "This replaces your current profile picture. " : ""}
          {demo ? "Changes last for this preview only" : "Save a recipe to edit this avatar after you reload"}
        </>}
      </div>
      <div className={s.footer}>
        <div className={s.tools}>
          <input hidden type="file" accept="application/json,.json" aria-label="Avatar recipe" ref={file}
            onChange={event => {
              const chosen = event.target.files?.[0];
              event.target.value = "";
              if (chosen) void load(chosen);
            }} />
          <Button disabled={disabled} onClick={() => file.current?.click()}>Load recipe</Button>
          <Button disabled={disabled} onClick={() => download(draft)}>Save recipe</Button>
        </div>
        <div className={s.tools}>
          <Button disabled={busy} variant="outline" onClick={close}>Cancel</Button>
          <Button variant="solid" disabled={reading} loading={busy} onClick={apply}>Use avatar</Button>
        </div>
      </div>
    </Dialog>
  );
}
