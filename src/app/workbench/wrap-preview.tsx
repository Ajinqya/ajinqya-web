import { useState } from "react";
import { Properties } from "./studio-properties";
import type { Step } from "@/lib/workbench-foundations";
import { Slider, SliderRow } from "./controls";
import s from "./writing.module.css";

const modes = [
  ["text-wrap", "Normal"],
  ["text-balance", "Short headings"],
  ["text-pretty", "Body copy"],
] as const;

export function WrapPreview({
  size = "md",
  copy,
}: {
  size?: Step;
  copy?: string;
}) {
  const [width, setWidth] = useState(24);
  const [sample, setSample] = useState(
    "Couldn’t open Workbench. Check your connection and reload.",
  );
  return (
    <section className={s.preview} aria-label="Compare text wrapping">
      {copy === undefined && (
        <label className={s.field}>
          Sample text
          <textarea
            rows={2}
            value={sample}
            onChange={(e) => setSample(e.target.value)}
          />
        </label>
      )}
      <Properties>
        <SliderRow>
          Max width
          <Slider
            aria-label="Max width"
            min={14}
            max={64}
            value={width}
            unit="ch"
            onChange={(e) => setWidth(e.target.valueAsNumber)}
          />
        </SliderRow>
      </Properties>
      {modes.map(([utility, hint]) => (
        <div className={s.row} key={utility}>
          <div>
            <code>{utility}</code>
            <small>{hint}</small>
          </div>
          <p
            className={utility}
            style={{ font: "var(--font-" + size + ")", maxWidth: width + "ch" }}
          >
            {copy ?? sample}
          </p>
        </div>
      ))}
    </section>
  );
}
