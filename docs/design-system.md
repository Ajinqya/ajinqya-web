# Design System

## Workbench runtime

Design System is the editor. Settings only selects a theme. The private workspace uses the following working subset of [the color vocabulary](color-nomenclature.md). The earlier lab below is historical, not a list of approved Workbench decisions.

- The theme generator supplies raw colors. The neutral ramp control starts at 25 and adjusts OKLCH lightness before fixed overrides. Each solid primitive can follow the theme or use a fixed sRGB value. OKLCH edits are gamut mapped and stored as hex. Black and white opacity steps stay translucent.
- The workspace and entry preview share `bg-neutral` (grey-0 / grey-1000). Subtle, normal and strong increase separation from that base. The current component fill stays in place under hover and press, including on selected and brand actions.
- Each shared role binds to one primitive per mode. Components store the role directly. For example, the sidebar background uses `bg-neutral-subtle`, bound to `grey-25` and `grey-975`. Changing that assignment affects just the sidebar; changing the role affects all listed consumers. There is no sidebar color token.
- The sidebar is the first component reviewed this way. Hover and press are alternative opacity layers over the resting or selected fill. Press must be stronger than hover. Counts and icons follow the active label during interaction or selection. Keyboard focus adds an outline independently.
- The composer shares input and control styles across quick messages, replies and formatted editing. By default the input uses lg and controls use xs. Its toolbar uses the same hover and press layers over transparent or selected controls. Send shares the inverted pair with solid buttons. Drafts and saved entries do not store these styles.
- Typography uses one selected typeface and a shared scale. Saved changes span all themes on this browser; unapplied edits stay in memory.
- Apply checks both modes of every saved theme. Text pairs require 4.5:1, including hovered actions. Focus and active icons require 3:1, or 4.5:1 on backgrounds that also carry link text. Role ratios show the weakest tested pairing for the current theme. Heading contrast must not fall below metadata on the workspace. A 1.01:1 near-equality check catches disappearing fills and lines, not sufficient perceptual separation. These are product checks, not a complete accessibility audit.

The source of the bindings and checks is src/lib/workbench-foundations.ts. Keep new roles provisional until a real component needs them.

### Icon studies

Use the [icon drawing guidelines](iconography.md) and editable examples when exploring new icons. Crisp with arcs is provisional.

### Workbench type

Choose HTML for meaning and text size for visual hierarchy. Start with `text-md` (16px). Step down for density or up for prominence. The initial sizes from `text-xs` through `text-4xl` are 11, 14, 16, 17, 22, 28, 36 and 48px. The workspace page uses 4xl on desktop and 3xl on phones.

Each step has a default line height. Keep Auto unless a particular layout needs tighter or more relaxed spacing. Change weight before changing size when adding emphasis at the same level. For example, section headings and entry text share md but use medium and regular respectively. The editable weights are regular, medium and strong. The editable line heights are tight, normal and relaxed.

Regular, medium and strong start at 300, 400 and 470. Tight, normal and relaxed start at 1.15, 1.4 and 1.55. The sidebar title uses md medium with automatic leading and rows use xs regular with tight leading. Size, weight and line-height scales must each increase in order. Previous custom recipes remain in effect until explicitly replaced or reset.

### Shared control heights

Use the same size for buttons and segmented tabs that share a row. Shared height in either editor changes the same outer dimension: sm 24px, md 28px, lg 32px by default. Heights must increase in order. Padding, icons and label styles remain local to each component. Previous per-component heights no longer apply.

Icon-only controls are square. A button uses the full control height for both dimensions. A tab and its selection highlight use the inner height after subtracting both track insets. Center the icon and ignore label padding. If both button icons are configured, the leading icon takes precedence while the label is empty.

### Workbench buttons

Use Solid for the main command, Soft for a secondary action, Outline for a visible alternative and Ghost for quiet actions. Change these settings in Components / Button. The sample label, icon placement and simulated state are preview choices, not saved defaults.

Size describes the whole control. Choose the label independently for legibility and visual balance. All variants share these defaults, in pixels:

| Control | Height | Horizontal padding | Gap | Icon | Label |
| --- | ---: | ---: | ---: | ---: | --- |
| sm | 24 | 8 | 4 | 14 | text-xs |
| md | 28 | 8 | 6 | 16 | text-sm |
| lg | 32 | 12 | 8 | 20 | text-md |

Labels use medium weight and tight leading. Buttons have square corners, a 150ms transition and a 99% pressed scale. Outline uses `border-subtle`. Use sm for compact toolbar commands, md for standard actions and lg for prominent standalone actions such as sign-in.

The prototype responds to repeated presses without triggering loading. Toggle Loading to hold both previews in the busy state. Turning it off restores the prior state; choosing another state exits loading. Pick leading and trailing icons independently, or choose None. With an icon selected, clearing the sample label previews an icon-only button. These choices do not change icons on real actions.

Size, spacing, icons and labels transition together using the button duration. Changes start from the current width without stretching glyphs. Press scales the content and control together without changing layout. Disabled actions use subtle text. Loading is opt-in for real actions and preserves the accessible name and dimensions. Reduced motion turns off transitions, scaling and spinner rotation. A keyboard focus ring stays independent of press and hover.

### Workbench tabs

Components / Tabs has two styles. Use Segmented for a compact choice such as a workspace filter, and Line for navigating related panels such as the component library. Panel tabs activate on arrow keys, Home and End. Filters use pressed buttons: arrows move focus, and Enter or Space selects.

Line tabs use the canvas and a sliding underline. They share control heights and keyboard behavior with segmented tabs. Size, padding, gaps, type, label colors, indicator color, thickness and motion are independent. Reset affects the style being edited. The line starts at 1px and must contrast at least 3:1 against the surface, including hover and press.

Line tabs default to small, label only, with text-xs medium, 6px horizontal padding and a 12px tab gap. The Icons panel edits the actual component navigation. Both styles offer label, leading, trailing and square icon-only layouts. With no icon, the label remains visible. Each size has its own icon size and icon gap. Extra line gap lifts the whole row of labels and icons without changing the target or underline position. It starts at 2px for each size.

The workspace filter starts small with leading icons. Compare the entire track with neighboring controls: a single row includes the inner tab and two insets. All sizes start with square corners.

| Size | Tab height | Inset | Track height | Icon | Label |
| --- | ---: | ---: | ---: | ---: | --- |
| sm | 20 | 2 | 24 | 14 | text-xs medium |
| md | 22 | 3 | 28 | 15 | text-xs medium |
| lg | 24 | 4 | 32 | 16 | text-sm regular |

The selected tab uses `bg-neutral-strong` over a `bg-neutral-normal` track. Hover and press each overlay the current fill. The selection moves and resizes over 150ms unless motion is reduced. Narrow layouts can reduce padding or wrap.

Apply saves the chosen size and icon arrangement for the workspace filter. Other segmented controls use medium with labels. Each workspace option can have a leading or trailing icon using the shared placement setting. Icon-only controls retain accessible names and show their label when no icon is assigned. Color assignments and motion are shared across sizes. The selected example and simulated state remain temporary.

The track and selection inherit the existing raised and selected surfaces until explicitly changed. Hover and press composite the shared overlays over the actual surface. Check both label states and focus against both fills in every theme.

### Workbench single select

Use Select to choose one value from a list, not to run a command. It controls the composer destination and Design System fields for typography, components and semantic mappings. Radix Select handles focus, arrow keys, typeahead, selection, dismissal and positioning. The trigger reserves room for the longest workspace option so changing workspaces does not shift nearby actions.

The default is a large outline trigger with a subtle border and square menu. Trigger icon gap controls spacing before the chevron, independently of leading icons and menu items. Older saved sizes inherit their existing gap until edited.

Components / Select previews both modes on the composer surface. Rest is interactive. Open keeps both menus visible for tuning. The example value and simulated states are temporary. Apply saves the size, trigger variant, optional workspace icons, menu geometry, motion and semantic assignments. Reset size affects local geometry and type only. Shared heights (24, 28 and 32px) also affect buttons and tabs.

Ghost and outline inherit the composer background. Soft has its own fill. Options use the menu fill or the selected fill plus hover or press overlays. A checkmark identifies the current option independently of color. Validate label contrast after blending and respect reduced motion.

### Workbench inputs

Use Input for single-line text, including Search, note links, theme names and sample labels. Keep multiline capture, rich text, color pickers and uploads separate. Search filters immediately. In Notes, Enter applies the URL, Escape cancels and clearing an existing URL allows removal.

The default is a large outline with square corners, a subtle border and strong text. Small, medium and large use 12/14/16px icons and 6/8/8px horizontal padding and icon gaps. In Components > Input, type in either preview to compare the same value in light and dark. Rest allows live interaction. Hover, pressed and focus can be held for inspection. Read only and disabled use native input behavior.

Apply saves the outline or soft variant, default size, color bindings and transition. Each size has its own text, horizontal padding, radius, icon size and gap. Height is shared with the other controls. Contrast and fit checks run before applying. Sample text, placeholder, leading and trailing icon choices and preview state stay in the playground.

### Workbench tooltips

Keep accessible names on icon controls. Use a tooltip for the compact sidebar, note formatting, attachments and other icon actions. Radix handles hover, keyboard focus, Escape and viewport collisions. The first hover waits 300ms by default. Moving quickly between triggers skips the delay. The inverted preset has square corners, an 8px offset and a 120ms transition.

Compare Inverted and Neutral foreground/background pairs with a minimum text contrast of 4.5:1. Apply saves the pair, typography, padding, radius, offset, delay and transition. Pinned keeps the sample visible while tuning. Live uses the real trigger. Sample text, placement and preview mode are temporary.

### Workbench sliders

Use a native range input for numeric adjustments. Keep a 32px interaction area independent of the visible track and thumb. The value updates immediately during a drag. Hue controls retain their spectrum. Keyboard focus rings and disabled behavior are independent of hover growth.

Apply saves track height, thumb size, radius, semantic colors, hover growth and transition. Standard fill and thumb must each contrast at least 3:1 against the track and canvas. Preview state, values and the choice between Standard and Hue stay local to the playground.

The default track is 2px high. The 14px square thumb stays the same size on hover. The transition is 150ms.

### Workbench menus

Use Menu for commands and Select for choosing a value. In Design System > Themes, the action menu opens an unsaved copy or exports the saved theme as JSON or CSS. Appearance stays a picker. Radix handles arrow keys, typeahead, dismissal and focus return.

Menu inherits Select's popup geometry, motion, border, background and label color until overridden. The reviewed default has square corners, a 4px inset, a 4px trigger offset and a 150ms transition. Use `bg-neutral-subtle` for the fill, `border-subtle` for borders and dividers, `text-normal` for labels and `text-subtle` for icons.

Rows start at medium with icons visible. All sizes use regular weight, tight line height and square corners.

| Size | Height | Label | Horizontal padding | Icon | Icon gap |
| --- | ---: | --- | ---: | ---: | ---: |
| sm | 24px | text-xs | 6px | 12px | 6px |
| md | 28px | text-sm | 8px | 14px | 8px |
| lg | 32px | text-md | 8px | 16px | 8px |

Apply saves size, per-size typography and geometry, icon visibility, surface, semantic colors and motion. Reset Menu restores inheritance without changing Select.

Open keeps both examples visible. Hover, Pressed, Focus and Disabled target the first command. Live shows only the triggers until opened. Sample commands and icon choices stay in the preview. Check labels at 4.5:1 and icons at 3:1 over resting, hovered and pressed surfaces in both modes.

## Historical Design Lab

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

Surfaces & usage compares three neutral fills by emphasis:
`bg-neutral-subtle`, `bg-neutral-normal` and `bg-neutral-strong`.
Cards and menus consume these choices rather than defining new ones. Neutral controls
have independent rest, hover, pressed and selected bindings.
Ordinary sections should not acquire extra surfaces just for decoration.

Existing component variables resolve to the shared fills. Custom bindings and
names remain independently editable in saved designs.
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
