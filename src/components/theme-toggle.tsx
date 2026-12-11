"use client";

import { MoonIcon, SunIcon } from "@/components/ui/icon";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <Button
      aria-label="Toggle theme"
      className="wb-nav-tool group relative overflow-hidden rounded-md transition-[box-shadow,scale] duration-200 ease-out active:scale-[0.96]"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      size="icon"
      type="button"
      variant="ghost"
    >
      <span className="absolute inset-0 flex scale-[0.25] items-center justify-center opacity-0 blur-[4px] transition-[opacity,filter,scale] duration-300 ease-[cubic-bezier(0.2,0,0,1)] dark:scale-100 dark:opacity-100 dark:blur-0">
        <SunIcon aria-hidden="true" className="size-5" />
      </span>
      <span className="flex scale-100 items-center justify-center opacity-100 blur-0 transition-[opacity,filter,scale] duration-300 ease-[cubic-bezier(0.2,0,0,1)] dark:scale-[0.25] dark:opacity-0 dark:blur-[4px]">
        <MoonIcon aria-hidden="true" className="size-5" />
      </span>
    </Button>
  );
}
