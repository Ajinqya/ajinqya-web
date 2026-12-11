export type BackgroundPattern = {
  kind: "grid" | "dots" | "lines" | "diagonal";
  spacing: number;
  thickness: number;
  opacity: number;
  background: string;
  ink: string;
};

export const defaultPattern: BackgroundPattern = { kind: "dots", spacing: 24, thickness: 1, opacity: 0.3, background: "background", ink: "foreground" };

export function patternStyle(pattern: BackgroundPattern, colors: { id: string; name: string }[]) {
  const token = (id: string, fallback: string) => `var(--${colors.find((role) => role.id === id)?.name ?? fallback})`;
  const ink = `color-mix(in srgb, ${token(pattern.ink, "foreground")} ${Math.round(pattern.opacity * 100)}%, transparent)`;
  const line = `${ink} ${pattern.thickness}px, transparent ${pattern.thickness}px`;
  const images = {
    grid: `linear-gradient(90deg, ${line}), linear-gradient(${line})`,
    dots: `radial-gradient(circle, ${ink} ${pattern.thickness}px, transparent ${pattern.thickness}px)`,
    lines: `linear-gradient(${line})`,
    diagonal: `repeating-linear-gradient(45deg, ${ink} 0 ${pattern.thickness}px, transparent ${pattern.thickness}px ${pattern.spacing}px)`,
  };
  return { backgroundColor: token(pattern.background, "background"), backgroundImage: images[pattern.kind], backgroundSize: pattern.kind === "diagonal" ? "auto" : `${pattern.spacing}px ${pattern.spacing}px` };
}

export function patternCss(pattern: BackgroundPattern, colors: { id: string; name: string }[]) {
  const style = patternStyle(pattern, colors);
  return `.wb-pattern {\n  background-color: ${style.backgroundColor};\n  background-image: ${style.backgroundImage};\n  background-size: ${style.backgroundSize};\n}`;
}
