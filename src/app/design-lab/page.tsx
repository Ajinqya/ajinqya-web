"use client";

import { physicalRamp, sameColor } from "@/lib/color-foundations";
import { adoptPeriwinkle } from "@/lib/tokens/study";
import { adoptBrandRamp } from "@/lib/brand";

import {
  CheckIcon,
  Code2Icon,
  CopyIcon,
  DownloadIcon,
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  PanelRightCloseIcon,
  PlusIcon,
  SaveIcon,
  Settings2Icon,
  SmartphoneIcon,
  SunIcon,
  TabletIcon,
} from "@/components/ui/icon";
import { Homepage } from "@/components/homepage";
import Color from "colorjs.io";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { baseFont, starterPalettes, semanticColors, paletteCss, typographyDefaults, createPalettes, type BrandPalettes, type ColorStep } from "@/lib/brand";
import { DesignSystemEditor, FoundationNav, ComponentWorkbench, type FoundationSection, type ComponentSection } from "@/components/design-system-editor";
import { createDesignSystem, adoptConcreteFoundations, adoptDesignDirection, adoptTypographyDefaults, adoptInterfereNeutrals, upgradeColorSystem, upgradeFoundations, resolveColors, systemVariables, systemCss, type DesignSystem } from "@/lib/design-system";
import { Navbar } from "@/components/ui/navbar";
import { cn } from "@/lib/utils";

type ThemeMode = "light" | "dark";
type PreviewSize = "desktop" | "tablet" | "mobile";
type ActivePanel = "decisions" | null;

type ColorTokenKey =
  | "background"
  | "foreground"
  | "card"
  | "cardForeground"
  | "popover"
  | "popoverForeground"
  | "primary"
  | "primaryForeground"
  | "secondary"
  | "secondaryForeground"
  | "muted"
  | "mutedForeground"
  | "accent"
  | "accentForeground"
  | "destructive"
  | "destructiveForeground"
  | "border"
  | "input"
  | "ring"
  | "rule"
  | "surfaceInverse"
  | "textInverse";

type TypographyTokens = {
  sans: string;
  serif: string;
  mono: string;
  baseSize: number;
  bodyWeight: number;
  headingWeight: number;
  labelWeight: number;
  headingScale: number;
  heroScale: number;
  lineHeight: number;
  tracking: number;
};

type LayoutTokens = {
  pageWidth: number;
  gutter: number;
  sectionGap: number;
  radius: number;
  ruleWidth: number;
  density: number;
};

type MotionTokens = {
  duration: number;
  easing: string;
};

type DesignTokens = {
  system?: DesignSystem;
  brandVersion?: number;
  palettes: BrandPalettes;
  colors: Record<ColorTokenKey, string>;
  darkColors?: Partial<Record<ColorTokenKey, string>>;
  typography: TypographyTokens;
  layout: LayoutTokens;
  motion: MotionTokens;
};

type Preset = {
  id: string;
  name: string;
  updatedAt: string;
  tokens: DesignTokens;
  rationale: string;
};

type LabState = {
  periwinkleApplied?: boolean;
  fontDefault?: string;
  presets: Preset[];
  selectedPresetId: string;
  tokens: DesignTokens;
  rationale: string;
  themeMode: ThemeMode;
};

// Stable consumer keys for older directions and CSS exports, not display labels.
const colorTokens: { key: ColorTokenKey }[] = [
  { key: "surfaceInverse" },
  { key: "textInverse" },
  { key: "background" },
  { key: "foreground" },
  { key: "rule" },
  { key: "border" },
  { key: "card" },
  { key: "cardForeground" },
  { key: "popover" },
  { key: "popoverForeground" },
  { key: "muted" },
  { key: "mutedForeground" },
  { key: "input" },
  { key: "primary" },
  { key: "primaryForeground" },
  { key: "secondary" },
  { key: "secondaryForeground" },
  { key: "accent" },
  { key: "accentForeground" },
  { key: "ring" },
  { key: "destructive" },
  { key: "destructiveForeground" },
];

const defaultTokens: DesignTokens = {
  brandVersion: 1,
  palettes: starterPalettes,
  colors: semanticColors(starterPalettes),
  typography: {
    sans: baseFont,
    serif: baseFont,
    mono: "SFMono-Regular, Consolas, Liberation Mono, monospace",
    baseSize: 16,
    ...typographyDefaults,
    headingScale: 1.1,
    heroScale: 1.04,
    lineHeight: 1.55,
    tracking: 0,
  },
  layout: {
    pageWidth: 1160,
    gutter: 48,
    sectionGap: 88,
    radius: 8,
    ruleWidth: 1,
    density: 1,
  },
  motion: {
    duration: 180,
    easing: "cubic-bezier(0.23, 1, 0.32, 1)",
  },
};

const storageKey = "workbench-design-lab-v3";
const initialRationale =
  "Simple enough to ship tonight, expressive enough to grow into a living archive. The system should support sparse personal pages, dense indexes, interactive essays, and small design-system specimens without changing personality.";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function tokenToCssName(key: ColorTokenKey) {
  return key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function toCss(tokens: DesignTokens) {
  const colors = colorTokens
    .map(({ key }) => `  --${tokenToCssName(key)}: ${tokens.colors[key]};`)
    .join("\n");
  const dark = { ...semanticColors(tokens.palettes, true), ...tokens.darkColors };
  const darkCss = colorTokens.map(({ key }) => `  --${tokenToCssName(key)}: ${dark[key]};`).join("\n");

  return `:root {
${paletteCss(tokens.palettes)}
${colors}
  --font-sans: ${tokens.typography.sans};
  --font-serif: ${tokens.typography.serif};
  --font-mono: ${tokens.typography.mono};
  --text-primary: var(--foreground);
  --text-secondary: var(--muted-foreground);
  --text-accent: var(--accent);
  --text-on-action: var(--primary-foreground);
  --font-weight-body: ${tokens.typography.bodyWeight};
  --font-weight-heading: ${tokens.typography.headingWeight};
  --font-weight-label: ${tokens.typography.labelWeight};
  --space-unit: 4px;
  --layout-gutter: ${tokens.layout.gutter}px;
  --layout-max-width: ${tokens.layout.pageWidth}px;
  --icon-size-sm: 16px;
  --icon-size-md: 20px;
  --icon-size-lg: 24px;
  --radius: ${tokens.layout.radius}px;
  --page-width: ${tokens.layout.pageWidth}px;
  --section-gap: ${tokens.layout.sectionGap}px;
  --motion-duration: ${tokens.motion.duration}ms;
  --motion-ease: ${tokens.motion.easing};
}
.dark {
${darkCss}
}
${systemCss(tokens.system ?? createDesignSystem(tokens), tokens.palettes)}`;
}

function createPreset(name: string, tokens: DesignTokens, rationale: string): Preset {
  return {
    id: crypto.randomUUID(),
    name,
    updatedAt: new Date().toISOString(),
    tokens,
    rationale,
  };
}

function upgradeBrand(tokens: DesignTokens): DesignTokens {
  tokens = { ...tokens, colors: { ...semanticColors(tokens.palettes), ...tokens.colors } };
  if (tokens.system) tokens = { ...tokens, system: upgradeFoundations(upgradeColorSystem(tokens.system, tokens.palettes)) };
  if (tokens.brandVersion === 1) return tokens;
  const previous = createPalettes("#000000");
  const matches = (left: string, right: string) => {
    try { return new Color(left).to("srgb").toString({ format: "hex" }) === new Color(right).to("srgb").toString({ format: "hex" }); }
    catch { return false; }
  };
  const palettes = { neutral: { ...tokens.palettes.neutral }, brand: { ...tokens.palettes.brand } };
  for (const family of ["neutral", "brand"] as const) {
    for (const step of Object.keys(previous[family]).map(Number) as ColorStep[]) {
      if (matches(palettes[family][step], previous[family][step])) palettes[family][step] = starterPalettes[family][step];
    }
  }
  const before = semanticColors(tokens.palettes);
  const after = semanticColors(palettes);
  const colors = { ...tokens.colors };
  colorTokens.forEach(({ key }) => { if (matches(colors[key], before[key])) colors[key] = after[key]; });
  const typography = { ...tokens.typography };
  if (typography.bodyWeight === 400) typography.bodyWeight = typographyDefaults.bodyWeight;
  if (typography.headingWeight === 600) typography.headingWeight = typographyDefaults.headingWeight;
  if (typography.labelWeight === 700) typography.labelWeight = typographyDefaults.labelWeight;
  return { ...tokens, palettes, colors, typography, brandVersion: 1 };
}

function createInitialLabState(): LabState {
  const starter = createPreset("Overused Grotesk / Periwinkle", defaultTokens, initialRationale);

  if (typeof window === "undefined") {
    return {
      presets: [starter],
      selectedPresetId: starter.id,
      tokens: defaultTokens,
      rationale: initialRationale,
      themeMode: "light",
    };
  }

  const stored = window.localStorage.getItem(storageKey);
  if (!stored) {
    return {
      presets: [starter],
      selectedPresetId: starter.id,
      tokens: defaultTokens,
      rationale: initialRationale,
      themeMode: "light",
    };
  }

  try {
    const parsed = JSON.parse(stored) as Partial<LabState>;
    if (parsed.tokens && !parsed.periwinkleApplied) {
      const { system, palettes } = parsed.tokens;
      const old = physicalRamp("purple", "#5a47d7");
      for (const entry of system?.definitions ?? []) {
        if (entry.family === "purple" && entry.step !== undefined && sameColor(entry.value, old[entry.step])) {
          entry.value = starterPalettes.brand[entry.step];
        }
      }
      const before = semanticColors(palettes);
      palettes.brand = adoptBrandRamp(palettes.brand);
      const after = semanticColors(palettes);
      const colors = parsed.tokens.colors;
      colorTokens.forEach(({ key }) => {
        if (sameColor(colors[key], before[key])) colors[key] = after[key];
      });
      if (system?.study) system.study = adoptPeriwinkle(system.study);
    }
    // Update the active draft once, leaving named directions intact.
    if (parsed.tokens && parsed.fontDefault !== baseFont) {
      const { typography, system } = parsed.tokens;
      const oldDefault = "var(--font-aileron), Arial, ui-sans-serif, system-ui, sans-serif";
      if (typography?.sans === oldDefault) typography.sans = baseFont;
      if (typography?.serif === oldDefault) typography.serif = baseFont;
      for (const entry of system?.definitions ?? []) {
        if ((entry.id === "font-title" || entry.id === "font-text") && entry.value === oldDefault) entry.value = baseFont;
      }
      if (system?.study) {
        delete system.study.font;
        delete system.study.bodyFont;
        delete system.study.titleFont;
      }
    }

    return {
      presets: parsed.presets?.length ? parsed.presets.map((preset) => ({ ...preset, tokens: upgradeBrand(preset.tokens) })) : [starter],
      selectedPresetId: parsed.selectedPresetId ?? starter.id,
      tokens: parsed.tokens ? upgradeBrand(parsed.tokens) : defaultTokens,
      rationale: parsed.rationale ?? initialRationale,
      themeMode: parsed.themeMode ?? "light",
    };
  } catch {
    return {
      presets: [starter],
      selectedPresetId: starter.id,
      tokens: defaultTokens,
      rationale: initialRationale,
      themeMode: "light",
    };
  }
}

function subscribeToBrowser() { return () => {}; }

export default function DesignLabPage() {
  const ready = React.useSyncExternalStore(subscribeToBrowser, () => true, () => false);
  return ready ? <DesignLab /> : <main aria-label="Design Lab" aria-busy="true" className="min-h-screen bg-background" />;
}

function DesignLab() {
  const initialState = React.useMemo(() => createInitialLabState(), []);
  const [tokens, setTokens] = React.useState<DesignTokens>(() => ({ ...initialState.tokens, system: adoptConcreteFoundations(adoptDesignDirection(adoptTypographyDefaults(adoptInterfereNeutrals(initialState.tokens.system ?? createDesignSystem(initialState.tokens))))) }));
  const [themeMode, setThemeMode] = React.useState<ThemeMode>(initialState.themeMode);
  const [previewSize, setPreviewSize] = React.useState<PreviewSize>("desktop");
  const [activePanel, setActivePanel] = React.useState<ActivePanel>(null);
  const [rationale, setRationale] = React.useState(initialState.rationale);
  const [presets, setPresets] = React.useState<Preset[]>(initialState.presets);
  const [selectedPresetId, setSelectedPresetId] = React.useState<string>(
    initialState.selectedPresetId,
  );
  const [copied, setCopied] = React.useState<"json" | "css" | null>(null);
  const [view, setView] = React.useState<"system" | "components" | "website">("system");
  const [componentSection, setComponentSection] = React.useState<ComponentSection>("Buttons");
  const [foundation, setFoundation] = React.useState<FoundationSection>(() => new URLSearchParams(window.location.search).get("study") === "context" ? "context" : "color study");
  const system = React.useMemo(() => tokens.system ?? createDesignSystem(tokens), [tokens]);

  React.useEffect(() => {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({ presets, selectedPresetId, tokens, rationale, themeMode, fontDefault: baseFont, periwinkleApplied: true }),
    );
  }, [presets, rationale, selectedPresetId, themeMode, tokens]);

  const visibleTokens = React.useMemo(() => ({ ...tokens, colors: { ...tokens.colors, ...resolveColors(system, tokens.palettes, themeMode === "dark") } }), [themeMode, tokens, system]);
  const labStyle = React.useMemo(() => {
    const style = {
      "--lab-font-sans": visibleTokens.typography.sans,
      "--lab-font-serif": visibleTokens.typography.serif,
      "--lab-font-mono": visibleTokens.typography.mono,
      "--lab-base": `${visibleTokens.typography.baseSize}px`,
      "--lab-body-weight": visibleTokens.typography.bodyWeight,
      "--lab-heading-weight": visibleTokens.typography.headingWeight,
      "--lab-label-weight": visibleTokens.typography.labelWeight,
      "--font-weight-body": visibleTokens.typography.bodyWeight,
      "--font-weight-heading": visibleTokens.typography.headingWeight,
      "--font-weight-label": visibleTokens.typography.labelWeight,
      "--text-primary": visibleTokens.colors.foreground,
      "--text-secondary": visibleTokens.colors.mutedForeground,
      "--text-accent": visibleTokens.colors.accent,
      "--text-on-action": visibleTokens.colors.primaryForeground,
      "--layout-gutter": `${visibleTokens.layout.gutter}px`,
      "--layout-max-width": `${visibleTokens.layout.pageWidth}px`,
      "--font-sans": visibleTokens.typography.sans,
      "--font-serif": visibleTokens.typography.serif,
      "--lab-heading-scale": visibleTokens.typography.headingScale,
      "--lab-hero-scale": visibleTokens.typography.heroScale,
      "--lab-line": visibleTokens.typography.lineHeight,
      "--lab-tracking": `${visibleTokens.typography.tracking}em`,
      "--lab-width": `${visibleTokens.layout.pageWidth}px`,
      "--lab-gutter": `${visibleTokens.layout.gutter}px`,
      "--lab-gap": `${visibleTokens.layout.sectionGap}px`,
      "--lab-radius": `${visibleTokens.layout.radius}px`,
      "--lab-rule-width": `${visibleTokens.layout.ruleWidth}px`,
      "--lab-density": visibleTokens.layout.density,
      "--lab-duration": `${visibleTokens.motion.duration}ms`,
      "--lab-ease": visibleTokens.motion.easing,
    } as React.CSSProperties & Record<`--${string}`, string | number>;

    colorTokens.forEach(({ key }) => {
      style[`--lab-${tokenToCssName(key)}`] = visibleTokens.colors[key];
      style[`--${tokenToCssName(key)}`] = visibleTokens.colors[key];
    });

    Object.assign(style, systemVariables(system, tokens.palettes, themeMode === "dark"));
    style["--lab-font-sans"] = "var(--text-md-family)";
    style["--lab-font-serif"] = "var(--title-md-family)";
    style["--lab-base"] = "var(--text-md-size)";
    style["--lab-body-weight"] = "var(--text-md-weight)";
    style["--lab-heading-weight"] = "var(--title-xl-weight)";
    style["--lab-label-weight"] = "var(--font-weight-label)";
    style["--lab-tracking"] = "var(--text-md-letter-spacing)";
    style["--lab-line"] = "var(--text-md-line-height)";
    style["--lab-gutter"] = "var(--layout-gutter)";
    style["--lab-width"] = "var(--layout-max-width)";
    style["--lab-gap"] = "var(--section-gap)";
    style["--lab-radius"] = "var(--radius)";

    return style;
  }, [visibleTokens, system, tokens.palettes, themeMode]);

  function updateSystem(next: DesignSystem) {
    setTokens((current) => ({ ...current, system: next }));
    setSelectedPresetId("working");
  }

  function savePreset() {
    const next = createPreset(`Direction ${presets.length + 1}`, tokens, rationale);
    setPresets((current) => [next, ...current]);
    setSelectedPresetId(next.id);
  }

  function applyPreset(preset: Preset) {
    const savedSystem = adoptInterfereNeutrals(preset.tokens.system ?? createDesignSystem(preset.tokens));
    setTokens({ ...preset.tokens, system: adoptConcreteFoundations({ ...savedSystem, fontRevision: 2 }) });
    setRationale(preset.rationale);
    setSelectedPresetId(preset.id);
  }

  async function copyValue(type: "json" | "css") {
    const value =
      type === "json"
        ? JSON.stringify({ name: "Workbench Design Direction", tokens, rationale }, null, 2)
        : toCss(tokens);

    await navigator.clipboard.writeText(value);
    setCopied(type);
    window.setTimeout(() => setCopied(null), 1400);
  }

  function downloadValue(type: "json" | "css") {
    const value =
      type === "json"
        ? JSON.stringify({ name: "Workbench Design Direction", tokens, rationale }, null, 2)
        : toCss(tokens);
    const blob = new Blob([value], {
      type: type === "json" ? "application/json" : "text/css",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `workbench-design-tokens.${type}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const reading = view === "system" && foundation === "color study";
  const previewControls = (<div className="lab-preview-controls" aria-label="Preview controls">
        <div role="group" aria-label="Theme">
          <button
            aria-pressed={themeMode === "light"}
            onClick={() => setThemeMode("light")}
            type="button"
          >
            <SunIcon aria-hidden="true" className="size-4" />
            Light
          </button>
          <button
            aria-pressed={themeMode === "dark"}
            onClick={() => setThemeMode("dark")}
            type="button"
          >
            <MoonIcon aria-hidden="true" className="size-4" />
            Dark
          </button>
        </div>
        <div role="group" aria-label="Preview size">
          {[
            ["desktop", MonitorIcon],
            ["tablet", TabletIcon],
            ["mobile", SmartphoneIcon],
          ].map(([size, Icon]) => (
            <button
              aria-label={`${size} preview`}
              aria-pressed={previewSize === size}
              title={`${size} preview`}
              key={size as string}
              onClick={() => setPreviewSize(size as PreviewSize)}
              type="button"
            >
              <Icon aria-hidden="true" className="size-4" />
            </button>
          ))}
        </div>
      </div>);

  return (
    <main className="design-lab design-lab-floating" style={labStyle}>
      <Navbar label="Canvas view" actions={<>
          <button
            className="wb-nav-tool"
            aria-label="Color foundations"
            title="Color foundations"
            onClick={() => { setView("system"); setFoundation("colors"); setActivePanel(null); }}
            type="button"
          >
            <PaletteIcon aria-hidden="true" className="size-4" />
          </button>
          <button
            className="wb-nav-tool"
            aria-label="Decisions"
            aria-pressed={activePanel === "decisions"}
            title="Decisions"
            onClick={() => setActivePanel(activePanel === "decisions" ? null : "decisions")}
            type="button"
          >
            <Settings2Icon aria-hidden="true" className="size-4" />
          </button>
          <Button className="wb-nav-action" onClick={savePreset} size="sm" type="button">
            <SaveIcon aria-hidden="true" className="size-4" />
            Save
          </Button>
        </>}>
        <button type="button" aria-pressed={view === "system"} onClick={() => setView("system")}>Design System</button>
        <button type="button" aria-pressed={view === "components"} onClick={() => setView("components")}>Components</button>
        <button type="button" aria-pressed={view === "website"} onClick={() => setView("website")}>Website</button>
      </Navbar>

      {!reading && previewControls}

      <section className={cn("lab-canvas-shell", view !== "website" && "ds-canvas")} aria-label="Live design canvas">
        {view !== "website" && <FoundationNav section={view === "system" ? foundation : undefined} component={view === "components" ? componentSection : undefined} onChange={(section) => { setFoundation(section); setView("system"); }} onComponentChange={(section) => { setComponentSection(section); setView("components"); }} />}
        <div className={cn("lab-preview-frame", `is-${previewSize}`)}>
          {reading && <div className="reading-controls">{previewControls}</div>}
          {view === "system" ? <DesignSystemEditor dark={themeMode === "dark"} system={system} section={foundation} onChange={updateSystem} /> : view === "components" ? <ComponentWorkbench tab={componentSection} system={system} onChange={updateSystem} /> : <Homepage />}
        </div>
      </section>

      {activePanel === "decisions" ? (
        <aside className="lab-floating-panel lab-floating-panel-right" aria-label="Saved decisions">
          <div className="lab-floating-panel-header">
            <div>
              <h1>Decisions</h1>
              <p>Save directions, write rationale, and export tokens.</p>
            </div>
            <button
              onClick={() => setActivePanel(null)}
              type="button"
              aria-label="Close decisions"
            >
              <PanelRightCloseIcon aria-hidden="true" className="size-4" />
            </button>
          </div>

          <section className="lab-control-section">
            <h2>References</h2>
            <div className="lab-reference-list">
              <span>Simple personal index</span>
              <span>Interactive essays</span>
              <span>Personal design system</span>
              <span>Editorial software craft</span>
            </div>
          </section>

          <section className="lab-control-section">
            <h2>Saved presets</h2>
            <div className="lab-preset-list">
              {presets.map((preset) => (
                <button
                  className={cn(
                    "lab-preset",
                    selectedPresetId === preset.id && "is-active",
                  )}
                  key={preset.id}
                  onClick={() => applyPreset(preset)}
                  type="button"
                >
                  <span>{preset.name}</span>
                  <small>{formatDate(preset.updatedAt)}</small>
                </button>
              ))}
            </div>
            <Button onClick={savePreset} type="button" variant="outline">
              <PlusIcon aria-hidden="true" className="size-4" />
              Save Current Direction
            </Button>
          </section>

          <section className="lab-control-section">
            <h2>Rationale</h2>
            <textarea
              maxLength={1100}
              onChange={(event) => setRationale(event.target.value)}
              value={rationale}
            />
            <span className="lab-count tabular-nums">{rationale.length}/1100</span>
          </section>

          <section className="lab-control-section">
            <h2>Export</h2>
            <div className="lab-export-grid">
              <button onClick={() => copyValue("json")} type="button">
                {copied === "json" ? (
                  <CheckIcon aria-hidden="true" className="size-4" />
                ) : (
                  <CopyIcon aria-hidden="true" className="size-4" />
                )}
                Copy JSON
              </button>
              <button onClick={() => downloadValue("json")} type="button">
                <DownloadIcon aria-hidden="true" className="size-4" />
                Download JSON
              </button>
              <button onClick={() => copyValue("css")} type="button">
                {copied === "css" ? (
                  <CheckIcon aria-hidden="true" className="size-4" />
                ) : (
                  <Code2Icon aria-hidden="true" className="size-4" />
                )}
                Copy CSS
              </button>
              <button onClick={() => downloadValue("css")} type="button">
                <DownloadIcon aria-hidden="true" className="size-4" />
                Download CSS
              </button>
            </div>
          </section>
        </aside>
      ) : null}
    </main>
  );
}
