import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Avatar } from "./controls";
import { Button } from "./button";
import { StyleEditor } from "./style-page";
import type { StylePage } from "./memory";
import { ScrollArea } from "./scroll-area";
import { local, type Entry } from "./store";
import s from "./profile.module.css";

export function Profile({
  entries: all,
  photo,
  ...storage
}: {
  entries: Entry[];
  photo?: string;
  demo: boolean;
  persist: (item: Entry) => Promise<void>;
  notify: (message: string) => void;
}) {
  const [page, openPage] = useState<StylePage>();
  return (
    <>
      <title>Profile · Workbench</title>
      <ScrollArea className={s.scroll}>
        <div className={s.page}>
          <div className={s.identity}>
            <Avatar src={photo} size={64} radius={0} />
            <div>
              <small>
                Profile
                {storage.demo
                  ? " · Demo"
                  : local
                    ? " · This browser only"
                    : " · Supabase"}
              </small>
              <h1>Ajinkya Gajbhiye</h1>
            </div>
          </div>
          <div className={s.pages}>
            {(["Taste", "Writing", "Speaking"] as const).map((name) => (
              <Button
                key={name}
                variant="outline"
                onClick={() => openPage(name)}
              >
                {name}
              </Button>
            ))}
          </div>
          <a href="#taste">Browse my references <Icon className={s.inlineIcon} name="arrow-up-right" size={14} /></a>
        </div>
      </ScrollArea>
      {page && (
        <StyleEditor
          page={page}
          entry={all.find((item) => item.meta?.memory?.page === page)}
          persist={storage.persist}
          close={() => openPage(undefined)}
          saved={() => {
            openPage(undefined);
            storage.notify(page + " saved");
          }}
        />
      )}
    </>
  );
}
