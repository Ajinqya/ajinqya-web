# Changelog

## 2026-12-12

- Added single-theme reading studies with two essays, custom copy, three compositions and a shared typeface. The font picker previews on hover. Typesetting settings persist with the local direction.

- Added brand-tinted OKLCH neutrals and independent type specimens to the Lab. Added 18 Latin regular faces from Fontsource with adjacent OFL licenses. User-attached fonts stay in the active tab.

- Linked interactions across Color Study samples. Added OKLCH neutral lightness, fixed versus matched divider contrast and selectable text measurements.

- Added a sandbox color study with independent light and dark examples, contextual text and dividers, and browser-local study settings. Production tokens remain unchanged.

- Recorded the Day 1 prototype, launch boundaries, proposed migration, Design Lab audit and UI skill inventory.

Notable changes to Workbench will be documented here.

This project does not have released versions yet.

## 2026-10-17

### Added

- Added an Aileron/Aspekta comparison with shared weight, size and specimen controls and live application to font roles. Aileron's missing native 500 face is explicitly identified.
- Added keyboard-accessible segmented and underline tabs with editable part/state semantic bindings and explicit mode references.

### Changed

- Restored Aileron as the default, with body 400 and requested title/label weight 500 (Aileron resolves that request to its available 400 face).
- Unified imported solid neutral definitions under a mode-independent grey-number scale without changing raw values or stable IDs; separated alpha overlays and retained legacy definitions.
- Documented the distinction between layout roles, interaction roles and component recipes. Added persistent neutral selection independently of floating surface roles.

### Verification

- ESLint, 25 design-system tests and production build passed. Checked font switching, keyboard tabs, desktop dark mode and mobile layout in the local preview.

## Format

Use reverse chronological order within each section.

Group changes under:

- `Added` for new docs, features, content types, or capabilities.
- `Changed` for updates to existing direction, structure, or behavior.
- `Fixed` for corrections.
- `Removed` for intentional removals.

When releases begin, use version headings:

```text
## [0.1.0] - YYYY-MM-DD

### Added

- Added a shared Supaste-inspired top-edge navbar with curved shoulders, responsive navigation, and token-driven inverse colors for the homepage and Design Lab.
- Added shared Text, Icon, Stack, and Container atoms and a Foundations specimen view.
- Integrated Ajinkya's Tweak icon assets in the lab and homepage using a shared color-inheriting icon component.
- Loaded Aileron Thin and Light weights and added independent dark semantic color editing.
- Added the editable OKLCH Color Wall, named neutral and brand ramps, per-stop contrast readings, and shared starter brand mappings.
- Added locally hosted Aileron fonts and a black/white starter with accent #5A47D7.
- Added design system foundation documentation and Color.js for color conversion, gamut mapping, and contrast.
- ...
```

Until then, keep current work under `Unreleased`.

## Unreleased

### Added

- Switched the working direction to locally hosted Aspekta Variable, with its OFL license and exact 450 weight support.
- Removed the Design Lab page grid and added a saved, theme-aware Patterns foundation with CSS export.
- Added a consistent public color vocabulary and in-app nomenclature guide, retaining compatibility aliases and existing color values.

- Updated the working typography direction to body 400, titles and labels 450, and zero body tracking; documented Aileron's static-weight fallback.
- Fixed preview tracking and label-weight bindings, scoped body inheritance, and label Text recipes; allowed single-unit weight adjustments.

- Adopted Interfere's observed light/dark neutral solid and alpha scales with raw values, surface/control bindings, provenance, and the retained Radix license.
- Added an explicit neutral-control state strip and static/adaptive semantic color behavior in Mappings.
- Added static white/black definitions, fixed white labels for solid actions, and contrast-tested default/hover/pressed fills.
- Added alpha-preserving OKLCH edits and composited contrast calculations, plus tests for the new palette, migration, static bindings, and action states.
- Added a Surfaces & usage foundation page with a working contextual specimen, editable light/dark contracts, and keyboard-dismissable raised disclosure.
- Added a typography specimen workbench, recipe inspector, custom definitions, independent device-tier base/ratio generation, and shared weight/leading modifiers.
- Added responsive Text recipes driven by viewport or preview-container width, with portable CSS and JSON exports.
- Added tests for additive foundation migration, surface aliases, responsive scale generation, invalid settings, serialization, and rename safety.
- Added five physical OKLCH ramps (grey, purple, red, green, amber), independent sentiment-family bindings, connected visual token mappings, usage search, staged edits, and light/dark contrast previews.
- Added grouped component sidebar navigation and token-driven sentiment alert specimens.
- Added Ajinkya's supplied halftone portrait to the homepage.
- Added tests for physical ramps, sentiment reassignment, explicit theme pairs, contrast, and migration of authored definitions.
- Added an editable raw-value, definition, and semantic token model with stable-ID references, rename validation, independent light/dark color bindings, title/text recipes, and shared spacing mappings.
- Added foundation navigation, searchable Tweak icons, base-and-ratio type generation, spacing generation, and a separate Components specimen tab.
- Added focused tests for preset migration, renaming, palette propagation, type composition, and CSS references.
- Documented a Tailwind and shadcn-informed naming direction for foundation scales, semantic pairs, typography recipes, spacing, and layout, without migrating existing presets.
- Added a Design Lab route for live token editing, preview specimens, browser-saved presets, rationale notes, and JSON/CSS export.
- Added the first editorial homepage surface with a living practice index, current-focus notes, responsive navigation, and a compact contact footer.
- Added project-local interface-polish and OKLCH color-system skills to guide ongoing design-system work.
- Added Sprint 1 platform foundation with Next.js App Router, TypeScript, Tailwind, shadcn/ui conventions, next-themes, absolute imports, and basic linting.
- Added minimal running-state homepage.
- Added semantic light and dark design tokens for future design system work.
- Added `docs/context.md` for current project context.
- Added the Workbench design manifesto for Sprint 1 design direction.
- Added engineering principles for future implementation work.
- Added clearer roadmap exit criteria.
- Added changelog format guidance.

### Changed

- Replaced the inverse capsule navbar with a normal flat, full-width, theme-aware header shared by the homepage and lab.
- Activated the new neutral appearance once per working direction while retaining saved source presets, colored ramps, custom names, and typography.
- Introduced page, shell, surface, raised, sunken, and control vocabulary while preserving saved references and custom names; neutral buttons now use semantic hover and pressed fills.
- Collapsed mobile foundation navigation and scale settings to leave more room for specimens, and made device-preview sizing immediate for inspection.
- Separated physical color definitions from semantic purpose names, with graph-version migration that retains custom values, names, and independent mode bindings.
- Replaced automatic ramp reversal with usage-specific recommended light/dark mappings and contrast-aware action defaults.
- Removed inset vertical content rails and replaced the floating token editor with foundation-specific editing in the Design System tab.
- Made inverse surface/text roles swap with the theme, removed shadows, and refined the Design Lab with a finer grid and faint structural content borders.
- Anchored the darkest neutral at #18161E, made typography weights token-driven, and migrated unchanged saved starter values while preserving custom edits.

- Reworked the semantic color tokens in OKLCH and refined light and dark themes around a warm editorial palette.
- Updated site metadata from the internal Workbench placeholder to Ajinkya’s public identity and archive description.
- Strengthened Workbench's foundation docs so the repository reads as a long-term product system, not a website scaffold.
- Captured Workbench context, including `ajinqya.com` as the first product and the long-term ecosystem direction.
- Added product, design, content, engineering, and collaboration philosophy to the foundation docs.
- Established the repository as the documentation-first foundation for Workbench.
- Added product documentation for vision, roadmap, design principles, content model, architecture, and changelog.
- Added collaborator guidance in `AGENTS.md`.

### Fixed

- Allowed renamed tokens to reclaim their own public aliases without allowing self-referencing consumer aliases.
- Made the navbar surface, text, shoulders, and primary action follow active theme tokens instead of always-dark inverse colors.
- Prevented hydration mismatches when the Design Lab loads saved browser directions and themes.
