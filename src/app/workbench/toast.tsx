import { useEffect, useState } from "react";
import { HugeiconsIcon as Icon } from "@hugeicons/react";
import {
  AlertCircleIcon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "./button";
import s from "./workspace.module.css";

type Notice = { text: string; tone: "success" | "error" };

export function useToast() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const failed = notice?.tone === "error";
  useEffect(() => {
    if (!notice || hovered || focused) return;
    const timer = setTimeout(() => setNotice(null), failed ? 8000 : 3000);
    return () => clearTimeout(timer);
  }, [notice, hovered, focused, failed]);

  function notify(text: string, tone: Notice["tone"] = "success") {
    setNotice({ text, tone });
  }

  const toast = notice && (
    <div
      className={s.toast}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <Icon icon={failed ? AlertCircleIcon : CheckmarkCircle02Icon} size={18} />
      <span role={failed ? "alert" : "status"}>{notice.text}</span>
      <Button
        size="sm"
        aria-label="Dismiss notification"
        leading={<Icon icon={Cancel01Icon} />}
        onClick={() => {
          setHovered(false);
          setFocused(false);
          setNotice(null);
        }}
      />
    </div>
  );
  return { notify, toast };
}
