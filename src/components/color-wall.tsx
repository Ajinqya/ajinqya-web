"use client";

import Color from "colorjs.io";
import * as React from "react";
import { Text } from "@/components/ui/text";
import { colorSteps, colorValue, type BrandPalettes, type ColorStep } from "@/lib/brand";

export function ColorWall({ palettes, onChange }: {
  palettes: BrandPalettes;
  onChange: (family: keyof BrandPalettes, step: ColorStep, value: string) => void;
}) {
  const [selected, setSelected] = React.useState<{ family: keyof BrandPalettes; step: ColorStep }>({ family: "brand", step: 600 });
  const color = new Color(palettes[selected.family][selected.step]).to("oklch");
  const coords = color.coords.map((value) => value ?? 0);
  function update(index: number, value: number) {
    const next = [...coords];
    next[index] = value;
    onChange(selected.family, selected.step, colorValue(next[0], next[1], next[2]));
  }
  return (
    <section className="lab-color-wall" aria-label="Color foundations">
      <header><Text as="p" variant="caption" tone="secondary">Foundations / Color</Text><Text as="h1" variant="display">Color Wall</Text></header>
      {(["neutral", "brand"] as const).map((family) => (
        <section className="lab-ramp" key={family}>
          <Text as="h2" variant="heading">{family === "neutral" ? "Neutral" : "Brand"}</Text>
          <div className="lab-ramp-grid">
            {colorSteps.map((step) => {
              const value = palettes[family][step];
              const swatch = new Color(value);
              const whiteContrast = swatch.contrast(new Color("white"), "WCAG21");
              const blackContrast = swatch.contrast(new Color("black"), "WCAG21");
              return (
                <button key={step} type="button" aria-pressed={selected.family === family && selected.step === step}
                  onClick={() => setSelected({ family, step })}>
                  <span className="lab-ramp-swatch" style={{ background: value, color: whiteContrast > blackContrast ? palettes.neutral[0] : palettes.neutral[1000] }}>{step}</span>
                  <Text as="strong" variant="label">{family}.{step}</Text><Text as="small" variant="caption" tone="secondary">{swatch.to("srgb").toString({ format: "hex" })}</Text>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <section className="lab-ramp-editor" aria-label="Selected color">
        <div><h2>{selected.family}.{selected.step}</h2><code>{color.toString({ precision: 5 })}</code></div>
        {(["Lightness", "Chroma", "Hue"] as const).map((label, index) => (
          <label key={label}><span>{label}</span><input type="range" min="0" max={index === 0 ? 1 : index === 1 ? 0.4 : 360}
            step={index === 2 ? 1 : 0.001} value={coords[index]} onChange={(event) => update(index, Number(event.target.value))} />
            <output>{coords[index].toFixed(index === 2 ? 1 : 3)}</output></label>
        ))}
        <div className="lab-contrast-pairs"><span>On white: {color.contrast(new Color("white"), "WCAG21").toFixed(2)}:1</span>
          <span>On black: {color.contrast(new Color("black"), "WCAG21").toFixed(2)}:1</span></div>
      </section>
    </section>
  );
}
