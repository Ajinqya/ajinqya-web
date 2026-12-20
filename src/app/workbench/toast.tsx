import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { toastDefaults, type Changes } from "@/lib/workbench-foundations";
import { Button } from "./button";
import s from "./workspace.module.css";

export type Notice = { text: string; tone: "success" | "error" };

export function Toast({ notice, changes, dismiss, pinned = false }: {
  notice: Notice; changes: Changes; dismiss: () => void; pinned?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const failed = notice.tone === "error";
  const recipe = { ...toastDefaults, ...changes.toast };
  const delay = recipe[notice.tone];
  useEffect(() => {
    if (pinned || hovered || focused) return;
    const timer = setTimeout(dismiss, delay);
    return () => clearTimeout(timer);
  }, [notice, hovered, focused, delay, pinned, dismiss]);

  return (
    <div className={s.toast}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <Icon name={failed ? "circle-exclamation" : "circle-check"} size={recipe.icon} />
      <span className="text-pretty" role={pinned ? undefined : failed ? "alert" : "status"}>
        {notice.text}
      </span>
      <Button size="sm" aria-label="Dismiss notification" leading={<Icon name="x" size={16} />}
        onClick={dismiss} />
    </div>
  );
}

export function useToast(changes: Changes) {
  const [notice, setNotice] = useState<Notice | null>(null);
  function notify(text: string, tone: Notice["tone"] = "success") {
    setNotice({ text, tone });
  }
  const dismiss = useCallback(() => setNotice(null), []);
  const toast = notice && <Toast notice={notice} changes={changes} dismiss={dismiss} />;
  return { notify, toast };
}
