"use client";

import { useCallback, useEffect, useState } from "react";
import { HomeIntro, introDefaults, makeIntro } from "./home-intro";

export function Greeting() {
  const [run, setRun] = useState<ReturnType<typeof makeIntro> | null | false>(null);
  const finish = useCallback(() => setRun(false), []);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
      let returning = false;
      let settings = introDefaults;
      try {
        returning = !!localStorage.getItem("workbench:visited");
        localStorage.setItem("workbench:visited", "1");
        const saved = JSON.parse(localStorage.getItem("workbench:home-hero:v2") || "{}");
        settings = { ...introDefaults, ...saved.intro, mode: "Type" };
      } catch {}
      setRun(makeIntro(settings, returning ? "again" : "first"));
    });
    return () => cancelAnimationFrame(frame);
  }, [finish]);
  return run === false ? null : <HomeIntro run={run} finish={finish} />;
}
