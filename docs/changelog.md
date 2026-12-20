# Changelog

## 2026-12-20

- Added search above Foundations, a square floating scrollbar in the Design System sidebar and a larger Copy decisions button.

- Made [Copy decisions](design-system.md#studio) default to changes in the current editor. Choose Global for shared settings or All for the entire draft. Kept the copy controls at the bottom of the phone drawer on short pages.

- Added a collapsible [Properties panel](design-system.md#studio) across Design System. The heading reads “Tune properties” in every editor. Copy decisions stays visible as the controls scroll. Extended the column dividers and separated sidebar categories with smaller nested labels and more space.

- Made Design System page labels smaller and spaced them farther apart. The selected edge follows the text line while the full row stays clickable.

- Anchored the Design System sidebar to the left and centred editors in the remaining space. Hover darkens the label. Selection also darkens the left edge.

- Grouped [Design System](design-system.md#workbench-runtime) navigation into Foundations and Components. The sidebar and mobile picker share the same collapsible groups and existing editor links.

- Moved Design System sections to the left, with a picker on narrow screens. Added [Toast](design-system.md#workbench-toasts) and [KBD](design-system.md#workbench-keyboard-shortcuts) to Components. Search, tooltips and menu actions share shortcut styling.

## 2026-12-17

- Replaced browser speech recognition with owner-only Groq dictation. Record, cancel, retry or review the transcript before sending it from the composer.

- Pinned the composer across Workbench, added dismissible notifications and kept interim dictation text when recognition ends without a final result. Aligned the outlined tools, workspace selector and filled Send button at the shared medium size.

- Made Stream a conversation with grouped messages and quoted replies. Replaced the separate Note mode with inline formatting and draft saving. Simplified Library to one list with a filter.

- Reorganized Workbench around Home, Stream and Library. Added search over the current view, entry collections and a capture-first Home using the shared controls. Replaced voice recordings with editable browser dictation.

## 2026-12-16

- Verified the applied Menu settings against the built-in defaults, documented the three sizes and added a regression test for the preset. Moved the roadmap to consistency across Workbench.

- Adopted the saved square Tooltip and Slider presets. Added an action Menu playground and theme shortcuts for making a copy or exporting CSS and JSON.

- Adopted the saved Input sizes in Search and the inline note link editor. Added Tooltip and Slider playgrounds, shared icon hints and a native range control for component settings, typography and theme editing.

- Added the [Batch 04 file and organization study](icon-organization.svg) with eight drawings at four sizes. Recorded the proposed folds, folder states and stack spacing in the [icon library plan](icon-library-plan.md#batch-04).

- Added a single-line Input playground with paired light and dark previews, editable size and type, icons, colors, motion and interaction states. Applied Input settings now style Theme name and Button's sample label. Line tabs now default to small with 2px of extra line gap.

- Added the [Batch 03 common action study](icon-actions.svg) and documented the object names, size adjustments and open choices in the [icon library plan](icon-library-plan.md#batch-03).

- Adopted the applied line-tab presets. Added per-tab icons, placement and per-size controls for icon sizing, icon gap and extra space above the underline.

## 2026-12-15

- Added the [Batch 02 navigation study](icon-navigation.svg) with fourteen drawings at four sizes and recorded the proposed construction rules in the [icon library plan](icon-library-plan.md#batch-02).

- Adopted Select for Design System fields and separated trigger chevron spacing from the other icon gaps. Added editable line tabs to component navigation and fixed indicator positioning on spacing changes.

- Recorded the preferred symbol proportions and an actual-size comparison method for close icon decisions.

- Added Components / Select with paired interactive previews, saved decisions and contrast checks. Applied it to the composer destination. Recorded the [Workbench plan](roadmap.md#workbench-plan).

- Made icon-only buttons and individual tab segments square, including their loading and selected states.

- Unified button and tab track heights at 24, 28 and 32px. Both editors tune the same height per size. Existing component settings keep their spacing, icons and type.

- Adopted the tuned tab sizes and small workspace filter with leading icons. Selection now uses bg-neutral-strong with hover and press overlays. Saved references migrate without changing the strong color binding.

- Recorded the eight-batch icon library plan and started the ten essential symbols with two drawings per symbol for review.

- Added independent small and large tab settings alongside existing medium edits. The workspace filter supports per-option icons and label, leading, trailing and icon-only layouts. Added text-strong as a neutral color independent of font weight.

- Added a manual Loading switch to the Button preview. Added editable segmented Tabs with shared selection motion, contrast checks, keyboard support and live light and dark examples using the workspace filter.

- Refined the 18px icon studies with a centered capture plus, a larger search lens, wider swatches and more space between the settings tracks.

- Removed simulated loading from the Button prototype and added independent leading and trailing icon pickers. Shared Workbench buttons now transition between sizes and content changes with reduced-motion support.

- Documented the Crisp with arcs icon study, sidebar sizing preferences and pixel alignment checks. Added editable 18px reference drawings, including a doorless house. The application icons are unchanged.

- Adopted the tuned 28, 32 and 44px Button presets with square corners, a subtle outline and 99% press scale. Applied the shared component to sign-in, composer commands, View all and Design System resets.

- Added Button to Workbench Design System with editable sizes, typography, semantic assignments and motion. Solid actions use neutral inverted colors. The playground compares both modes and checks contrast, including interaction states.

- Set Workbench `text-xs` to 11px and lowered its editor minimum to match. Explicit size overrides remain in place.

- Adopted the locally tuned type scale, sidebar styles and neutral curve as Workbench defaults. New theme libraries include editable Brown. Shared neutral fills now start at bg-neutral, followed by subtle, normal and strong. Hover and press use composited opacity layers. Older browser assignments migrate on read.

- Added Composer to Design System with independent input and control typography, shared role assignments, Capture and Note state previews, and contrast checks across themes.

- Replaced Workbench's named typography recipes with an editable text scale, weight and line-height modifiers. Sidebar title and rows use these choices directly. Existing browser overrides stay active until replaced.

## 2026-12-14

- Replaced the generic surface editor with sidebar decisions that use shared roles directly. Added light and dark state previews, composited contrast checks, role usage, and a grouped color wall with neutral ramp control. Removed the redundant side toggle from the draggable inspector.

- Made Workbench typography, primitive colors, mode bindings and compatible surface assignments editable. Apply checks all saved themes in both modes; Appearance remains a picker.

- Restored live typography, semantic color and sidebar icon references beside Themes. The development popover can be dragged and resized.

- Simplified Design System to named themes. Appearance only selects a theme, the development inspector is read-only, and previous browser settings are retained.

- Moved Design Lab into Workbench. Design System and Settings share a color engine, saved directions include appearance, and the development inspector previews changes without saving. The former public lab now redirects to Workbench.

- Workbench entries now open in a read-only preview. Editing is explicit, so reading a saved entry leaves the composer untouched.

- Adopted Compact for Workbench, fixed the full-height sidebar and introduced eleven original navigation icons.

- Added the Workbench home, workspace filters, bottom composer, rich notes, drafts and private attachment support. Existing installations need the Workbench media migration.

- Gave the homepage stories a shared introduction and interest labels. Inactive tags widen slightly on hover; the active tag controls playback.

- Added a hand-drawn PR-4E with six playable strings, and a story selector with in-tag timing, manual pause and temporary pauses during interaction.

- Added the interactive DualSense to the homepage gaming story, with a drawing fallback and a dedicated preview at `/?story=ps5`.

- Defined continuous thumbstick contours in Hidden line and removed the whole-controller click response from that view.

## 2026-12-13

- Made controller seams follow visible part boundaries, with fractional stroke coverage for fine lines at different viewing angles.

- Switched Hidden line in the illustration lab to the supplied DualSense mesh with depth-tested contours, full horizontal rotation and adjustable part separation.

- Added a standalone DualSense illustration lab with six rendering styles, saved composition controls and replayable GSAP motion.

- Redrew the Nikon, replaced the hero progress strip with an interactive story tag, and added full-width Corners and adjustable separator lines.

- Added saved Corners composition controls, optional frames, uppercase sequence tags and rolling action labels. Refined the book, camera and guitar drawings.

- Added Corners and Stack hero compositions, returned actions to neutral and moved Pixel motion behind the Type greeting.

- Added an optional Pixel greeting, equal hero actions with orange or neutral accents, a fading illustration grid and separate book and PS5 stories without morphing.

- Added a quieter Type intro, framed and diagonal layouts, fixed action slots and keyboard-aligned object projections. Updated the homepage headline defaults.

- Made Matrix open cell by cell with a sentence-case shimmer. Added a ruled diagonal hero, story-specific copy and actions, index access, timed story steps and dimensional line studies.

- Added Field, Matrix and Inventory intro studies with optional browser time. Added illustration tags, a shared guitar and camera transition, and an interactive lat pulldown.

- Added a replayable square intro with local greeting, timing and easing controls for new and returning browsers. Paired full-screen hero titles with the illustrations, including a single-cutaway guitar.

- Replaced the count with rotating greetings and a square reveal. Added personal hero drafts, negative tracking, illustrated stories and a browser-local first or repeat visit action.

- Swapped the dial for a square opening wipe with plain numerals. Added interactive interface and cursor studies with local illustration placement, copy and action choices.

- Added browser-local hero copy and type controls, left alignment, clipped outline actions and square index bullets.

- Switched the homepage to grayscale, plain first-name identification and technical line drawings of instruments and keyboard switches.

- Added a skippable opening animation, interactive line drawing, clipped action and numbered homepage index. Draft writing and a type collection sit alongside projects and latest updates.

## 2026-12-12

- Restored the standard capital I, retaining the curled lowercase l. Tried a conversational homepage opening with a playable Signal Field before projects, writing and personal updates.

- Refined the homepage into a compact personal index, with a halftone signature, paired activity rows, project illustrations and writing.

- Added a local Discord listener (`npm run discord:watch`) for the configured user's PS5 games. The homepage reads the last observation from ignored local storage, not from a hosted service.

- Replaced the embedded Spotify player with a compact track link showing album artwork, title and artist.

- Updated the homepage bio and social links, featured Clueso Design and the brand article, and embedded the latest Spotify track.

- Removed the top navigation from the homepage and its Lab preview. Contact remains in the footer.

- Added a local Spotify authorization command and a cached last-track feed. PS5 activity is manually curated in home-update.ts. Both rows stay hidden without data.

- Added a dated homepage update with an optional last track. The homepage and Lab preview share a dark neutral palette and 15px, weight 350 body type.

- Removed the portrait from the homepage and its Design Lab preview.

- Built one homepage for the public route and the Lab Website preview. Linked Signal Field and Color in context to the working experiments, added three draft notes and reused the signal renderer.

- Moved Context settings to a reusable floating controls panel that stays accessible while scrolling. Desktop users can switch sides without changing the comparison.

- Added a three-way Context comparison: original ink, harmonised ink and an optimised fill with tunable contrast and ink polarity. The experiment leaves shared tokens unchanged.

- Added a Context experiment in Foundations. Compare fixed, alpha and locally adjusted ink on the same reading sample. Unmapped fills are marked Trial. Contrast bands, divider adjustments and disabled styling are local to the experiment.

- Repaired retired neutral labels in previously migrated Lab drafts and saved directions. Preserved custom overrides independently. Replaced nested preview toggles with one divided bar using the shared selection, hover, press and focus colors.

- Consolidated neutral background choices into subtle, normal and strong. Component names are usage examples, not additional default colors. Kept explicit interaction states independent.

- Replaced elevation and page-specific color names with emphasis and purpose in the Lab. Migrated shipped names in saved directions without changing their colors or custom names.

- Unified solid neutral surfaces on the editable grey ramp. Kept text and dividers relative to their background, separated pressed and selected tabs, and added surface and state comparisons to Surfaces & usage. Saved custom mappings stay intact.

- Switched the shared UI icon component to Hugeicons Free pending original drawings. Consolidated the brand ramp around Periwinkle at purple-500, with darker steps for solid actions. Removed extra accent presets and the multicolor signal gradient.

- Standardized UI icons on Lucide and retained the searchable icon gallery. Retired family comparison, upload and trial loading from the Lab. Overused Grotesk keeps its typesetting and OpenType controls.

- Added 12 stylistic sets and five character variants to Color Study, plus a two-family Compare view. The optional local trial route reads Regular and Medium WOFF2 files from an extracted Displaay download configured via LAB_TRIAL_DIR in .env.local. Production does not serve these files.

- Adopted Overused Grotesk for titles, body, controls and study previews. The site and Lab default to a curled lowercase l (ss02) and serif capital I (ss11) to distinguish I, l and 1.

- Bundled Overused Grotesk Variable with its OFL license. System fonts now checks for original Matter, Helvetica Now Text and Neue Haas Grotesk Text separately from Matter SQ Trial.

- Added Matter SQ Trial Regular to the local-only system font check. Bundled Latin variable Hanken Grotesk and Schibsted Grotesk with their OFL licenses for comparison.

- Added editable Studio button layers, live and held interaction states, and a local Inter variable font with its OFL license. Button settings persist in the study; preview state is temporary.

- Added Studio to Color Study: a halftone signal generator with PNG export, paired themes, and flat or dimensional buttons. The finish stays local to the study.

- Added Electric, Periwinkle and Orchid to Color Study. Electric starts new studies without changing saved colors or the public site.

- Added a monochrome baseline and four purple studies with separate light and dark OKLCH controls. These experiments stay in the Lab.

- Fixed live tracking on study headlines and paragraphs. New studies start with violet. System fonts checks eight shortlisted families on request, without uploading fonts.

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
- Switched the public homepage to text with the greeting intact. Added `/workbench` capture, searchable notes, local development preview and Google sign-in with an owner-only database policy.

