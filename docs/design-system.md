# Design System

## Direction

The current brand uses Aspekta Variable, Interfere's observed neutral palettes, and
accent #5A47D7. The earlier #18161E floor remains in legacy definitions but no
longer constrains the active neutral theme. These are editable starting values.

## Layers

Physical color foundations live in `src/lib/color-foundations.ts`. Legacy grey,
purple, red, green, and amber have stops 0, 50, 100, 200, 300, 400, 500,
600, 700, 800, 900, 950, 1000. Grey 0 is white, grey 1000 is #18161E, and
purple 600 starts at #5A47D7. Colored ramps keep their hue in dark shades.
Nonlinear lightness and chroma profiles distinguish colored surfaces from solid fills.
The active neutral definition set is separate: 12 solid and 12 alpha stops for
each mode, captured from Interfere's live CSS in `src/lib/interfere-neutrals.ts`.
It includes exact P3 coordinates, opacity, and custom page/shell/modal values.
The wall switches between light/dark and solid/alpha scales. Legacy grey stops
remain available in the raw-definition selector, not as the active neutral wall.
See [the complete before/after values](neutral-palette-adoption.md) and the
retained Radix Colors license at `public/licenses/radix-colors.txt`.
Defaults request body weight 400, title weight 450, and button/label weight 450.
Body tracking is 0em (0%). Aspekta Variable supports 100-900, including exact 450.
Its local WOFF2 and OFL license live in public/fonts/aspekta. Aileron remains
available for older saved directions.
The active working direction adopts these values once. Saved directions retain
their authored values, and subsequent edits to the working direction persist.
Body tracking and weight resolve within the editable preview scope.
Thin (200) and Light (300) remain available as explicit modifiers.
Colors are converted and constrained to sRGB with Color.js rather than custom
conversion formulas. This dependency provides conversion and contrast checks.

Sentiments are separate bindings: neutral -> grey, brand -> purple,
negative -> red, positive -> green, warning -> amber. Semantic roles map
those purposes to backgrounds, text, borders, icons, actions, and focus.
Components consume roles rather than ramp values. The legacy neutral/brand
palette fields in `brand.ts` remain only for compatibility and migration;
version 2 graph definitions own the editable raw color values.

## Playground

The current color vocabulary is documented in [Color nomenclature](color-nomenclature.md)
and Foundations / Nomenclature. Earlier names below are retained as compatibility
aliases. The working direction adopts the new names without changing raw colors.

Foundations / Patterns generates dots, grid, horizontal lines and diagonal lines.
Spacing, thickness, opacity and semantic color bindings are saved in the design
system JSON. Copy CSS exports a `.wb-pattern` recipe; full CSS exports include it
after a pattern has been edited. Pattern colors track themes and token renames.
The page background is plain; creating a pattern does not apply it to the page.

The lab opens on Surfaces & usage. Its working workspace specimen distinguishes
shell chrome, normal content, a raised disclosure, a sunken well, and neutral
controls. Each contract includes editable definition bindings for both modes.
The new vocabulary is `bg-page`, `bg-shell`, `bg-surface`, `bg-raised`,
`bg-sunken`, and `bg-control`, plus explicit control hover and pressed fills.
Raised describes a floating plane, not importance. Shell is app chrome;
surface is content. Sunken is recessed content; control is interactive fill.
Ordinary sections should not acquire extra surfaces just for decoration.

Existing background/card/popover/secondary roles retain stable IDs and theme
references. Only their unchanged default public names adopt the new vocabulary;
custom names remain. Old consumer and public aliases continue to resolve.
An additive foundation migration leaves authored sizes and colors intact.
The neutral layer now adopts Interfere's values and mode-specific surface/control
bindings. Colored physical ramps and custom token names are retained. This is
not a copy of Interfere's complete component implementation.

The Neutral controls strip at the top of Surfaces & usage explicitly shows
`bg-control`, `bg-control-hover`, and `bg-control-pressed`. Workspace/Open notes
buttons and the Components / Actions / Buttons secondary specimen consume the
same roles. Alpha colors are composited on their actual surface for contrast
previews. The raw color editor preserves alpha while changing OKLCH channels.

The Ramps view edits individual OKLCH stops. Each swatch shows its definition
name and hex equivalent. The inspector accepts raw CSS colors and OKLCH
sliders. Custom definitions remain editable through the definition selector.

The Design System tab has left navigation for colors, typography, spacing,
icons, and radii/layout. Grouped component navigation below foundations includes
Actions / Buttons, Form / Inputs, Displaying data / Typography and Icons,
and Feedback / Alerts. Components also has its own top tab; Website remains a preview.
The inset vertical rails have been removed.

`src/lib/design-system.ts` defines the editable model. A definition owns a raw
value and public name. A semantic color points to definition IDs for light and
dark themes. For example, `grey-1000` holds #18161E and `bg-neutral-strong`
references it in light mode. Renaming either token leaves its bindings intact.
Names are validated against duplicates and reserved compatibility aliases.

Mappings are searchable by usage or token name, grouped by sentiment. Connected
rows show raw value -> definition -> semantic role for both light and dark mode.
Registered component usages and typography recipes are listed with each role.
Light and dark specimen previews use actual paired roles and show text contrast.
Unregistered custom roles are identified as such; the usage list is curated,
not a static-analysis dependency graph.

Mapping edits are staged until Apply mapping. Recommended pair stages a
role-specific pair; it does not silently replace an authored choice. Apply
family remaps purpose bindings while leaving unrelated purposes alone.
Raw edits apply immediately. Save stores a reusable direction in this browser.
Custom definitions and color semantics can be added.

Dark mode is not a reversed ramp. Surfaces, text, boundaries, inverse contexts,
and solid actions have separate recommended pairs. Sentiment surfaces use
50 / 950, text and icons use 700 / 200, and boundaries use 200 / 700. Solid
actions prefer 600 in light mode and 400 in dark mode, with contrast-aware
fallback stops and on-action text selected from grey endpoints. Existing
independent mode bindings survive legacy graph migration. Appearance adoption
then explicitly replaces registered neutral bindings in the active direction.
Saved preset records are not changed; applying one creates an active direction
with the current appearance policy. Arbitrary user edits can still
reduce contrast; previews flag text below 4.5:1 rather than blocking exploration.

Colors can be adaptive (independent mode references) or static (the light
reference in both modes). Static white and black definitions do not invert.
Solid brand and destructive action recipes use static white text and fixed
fills, including explicit hover/pressed colors. Fill stops are selected for
at least 4.5:1 against white, instead of making their labels black in dark mode.
Neutral buttons remain adaptive. Mode behavior is editable in Mappings.

Save stores a direction in this browser. JSON export includes the editable
model, and CSS export emits definitions, semantic references, typography
recipes, and compatibility aliases. Legacy fields remain for preset migration;
the editable model takes precedence once present.

The new starter uses storage key v3. Older directions remain in v2 storage,
but are not loaded automatically because their palette structure differs.
Browser edits do not publish or change repository defaults.

Unmodified v3 starter colors and weights migrate to the revised brand values.
Custom stops, renamed tokens, independent theme bindings, overridden roles,
notes, and saved directions are retained. The graph version is now 2;
the browser storage key stays v3. The homepage uses the supplied halftone
portrait at `public/ajinkya-portrait.png` without altering the source image.

## Atoms

Foundations are colors, typography, icons, and layout. Shared `Text`, `Icon`,
`Stack`, and `Container` atoms live in `src/components/ui` alongside `Button`
and `Input`.
The Components tab demonstrates the same atoms used in product surfaces.

Typography has exactly two recipe roles: `title` and `text`. Each has xs, sm,
md, lg, xl, and 2xl sizes. Each recipe references separate family, size, weight,
line-height, letter-spacing, and preferred semantic color definitions.
Family values can be edited independently for titles and text. Font family
strings only select available fonts; they do not download or upload font files.
The Typography workbench has title/text specimens, a selected-recipe inspector,
and a raw-definition view with custom definitions. Each size is generated as
base multiplied by ratio to the scale exponent (md is exponent zero).
Mobile (<640px), tablet (640-1023px), and desktop (>=1024px) have independent
base and ratio settings. Apply scale updates all generated size definitions;
individual raw sizes and mobile/tablet overrides remain editable afterward.
Existing directions are not rescaled until Apply scale is used.

The Text atom chooses discrete responsive tiers, never continuous viewport
font scaling. Public pages follow viewport width. Lab specimens follow their
preview container, so a mobile preview on desktop actually uses mobile sizes.
Control-label sizes remain stable. CSS exports include the responsive rules,
and JSON exports retain generator settings and generated tier values.

Weight modifiers (light, regular, semibold, bold) and leading modifiers (tight,
normal, relaxed) are shared definitions exposed as Text props. The specimen
modifier selectors are temporary previews; the recipe inspector persists
definition bindings. The default modifier values use the hosted Aileron weights.
Renaming recipes and definitions preserves their responsive and modifier aliases.
The Text atom consumes these recipes. Its older variants remain compatibility
shortcuts, not additional design-system roles. Explicit tone props override
a recipe's preferred color when a composition requires it.

Text tones map to `text.primary`, `text.secondary`, `text.accent`, and
`text.on-action` through semantic CSS variables. Font weights are shared values,
not independent choices inside individual components. Existing styles also use
these weight tokens; future components should compose the atoms directly.

The icons are Ajinkya's Tweak SVG assets, vendored at a recorded Git commit.
The shared Icon atom uses alpha masks to inherit `currentColor`, preserves the
original artwork, and provides token-based sizes and accessible label handling.
Only required assets are included. There are no runtime GitHub requests.

Spacing has named semantic tokens from `spacing-2xs` through `spacing-3xl`,
backed by editable numeric definitions. Its generator applies a base unit to
the initial scale. Layout and radius bindings are separately editable.
Stack, Container, Button, and Input consume shared variables. The public page
receives the starter model, while lab edits stay scoped to the workbench.
Page compositions still own their responsive grid arrangements.

Navbar is a shared flat, full-width header for the homepage and lab. It uses
normal surface/foreground roles, a weak bottom border, and the fixed brand
action pair. The inverse capsule and curved shoulders have been removed.
Navigation wraps into a second row on narrow screens. Inverse tokens remain
available for genuinely inverted contexts, not for normal navigation.
The lab's bottom toolbar contains only theme and device preview controls.

The current visual direction uses no shadows. The lab has a quiet 32px grid,
a slightly subdued outer canvas, and faint borders and section rules around
the central content. Spacing density still controls the grid interval.

## Naming Direction

Reviewed references:

- [Tailwind theme namespaces](https://tailwindcss.com/docs/theme)
- [Tailwind typography](https://tailwindcss.com/docs/font-size)
- [Tailwind color scales](https://tailwindcss.com/docs/colors)
- [Tailwind spacing](https://tailwindcss.com/docs/padding)
- [Tailwind responsive layout](https://tailwindcss.com/docs/responsive-design)
- [shadcn semantic pairs](https://ui.shadcn.com/docs/theming)

These reference conventions inform the implementation above. User-defined
title/text recipes take precedence over earlier naming proposals below.
Current Tailwind documentation describes v4; this repository uses v3.
Do not introduce `@theme` syntax without a separate, reviewed upgrade.

Keep three layers: foundation values, semantic roles, and component recipes.
Components consume roles; roles reference foundations. Avoid independent values
for each specimen or page.

### Color

Use physical numeric ramps for definitions, such as `grey-50` and `purple-600`.
Tailwind uses 50 through 950; our 0 and 1000 are intentional endpoint extensions.
Stable IDs preserve saved references even when public names change. Numeric steps describe
order, not a guarantee of equal contrast or perceptual distance.

Preserve shadcn pairs such as `background` / `foreground`, `primary` /
`primary-foreground`, and `popover` / `popover-foreground` at the component
boundary. Our inverse roles are a custom extension. Keep typography tones as
aliases to semantic color roles rather than independent color values.
Do not assume shadcn's `accent` means the brand hue: it is an interactive surface
role. Brand color belongs in the foundation ramp and is assigned by role.

### Typography

Recommended foundation names are `type.xs`, `type.sm`, `type.base`, `type.lg`,
`type.xl`, and `type.2xl` upward. Each step includes size and line height; font
family and weight remain independently editable. Text recipes such as caption,
body, label, heading, and display bind to these steps.

Use an editable base size and ratio to generate the scale. Device adjustments
should use explicit breakpoint or container tiers, not continuous viewport font
scaling. Keep control labels stable; change editorial heading recipes only
where the available space requires it. This generation rule is our choice,
not a prescription from Tailwind or shadcn.

### Spacing And Layout

Use `space.unit` with a 4px starting value and numbered multiples such as
`space.1`, `space.2`, `space.4`, and `space.8`. Map padding, gaps, and margins
through that shared scale rather than keeping Tailwind and custom spacing
disconnected. A density setting should update this source once.

Use purpose-based layout roles such as `layout.page-gutter`,
`layout.content-max`, `layout.prose-max`, and `layout.section-gap`.
Start with mobile layout and add wider-screen arrangements as needed.
Use container queries for reusable compositions when their parent width,
rather than the whole screen, determines the appropriate layout.

Shared type and spacing mappings are now implemented, with stable-ID preset
bindings and tests for rename safety, references, migration, and exports.

## Align UI Reference

[Align UI's color foundations](https://www.alignui.com/docs/v1.2/foundation/color)
show raw palette tokens mapped to theme-aware background, text, and stroke
roles. Its [documentation organization](https://www.alignui.com/docs/v1.2/introduction)
separates foundations and component families. This inspired the navigation
and explicit mappings, without adding Align UI dependencies or copying its
component library. Our two title/text roles are a project-specific choice.

## Next

- TODO: Import and validate presets, including a migration workflow.
- TODO: Add font uploads and remote font loading.
- TODO: Add a reviewed apply-to-site workflow and portable font manifests.
- TODO: Expand specimens with component states and accessibility checks.
- TODO: Add token-backed component recipes and page templates beyond the current atoms.
