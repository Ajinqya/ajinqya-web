# Color Nomenclature

The public vocabulary describes a color's job. Physical definitions describe
actual colors: grey-0, grey-500, purple-600, and so on. Semantic tokens
reference these definitions independently in light and dark mode.

## Three Responsibilities

1. Definitions identify a physical color, never its mode or use.
2. Semantics identify a reusable job, never a particular component.
3. Component recipes assign semantic IDs to a part and state.

Two jobs can share a raw value. Keep them separate only when they should be
tunable independently. Do not create a new semantic token for every component.
For example, Workbench tabs use:

| Part / state | Default semantic |
| --- | --- |
| Track | bg-neutral-normal |
| Idle tab | transparent |
| Hover / press | overlay-hover / overlay-pressed over the current fill |
| Selected tab | bg-neutral-strong |
| Idle label | text-subtle |
| Selected label | text-normal |
| Keyboard focus | ring-focus |

Choose a neutral background by emphasis. Selection is a component state,
not a separate color role.

Solid neutrals use one editable grey-0 to grey-1000 ramp. Alpha overlays adapt to the surrounding fill. Previously bound sources remain available in saved directions.

## Grammar

Use `property-purpose[-emphasis][-state]`. Property is bg, text, icon, border,
ring or overlay. Purpose describes a shared role or sentiment, not a location. Include emphasis and state only
where they distinguish a real use. Do not use primary, secondary, or accent in
new public names. Those remain internal compatibility aliases for shadcn.

## Surfaces

| Neutral fill | Light | Dark | Example |
| --- | --- | --- | --- |
| bg-neutral | grey-0 | grey-1000 | Workspace, entry preview |
| bg-neutral-subtle | grey-25 | grey-975 | Sidebar |
| bg-neutral-normal | grey-50 | grey-950 | Composer, tab track |
| bg-neutral-strong | grey-100 | grey-900 | Higher separation when needed |

The unsuffixed fill is the base, not another emphasis level. Use it anywhere
the surface should sit at the same level as the workspace. The other three
steps increase contrast against that base. Use text-normal unless the content
itself needs more or less emphasis.

The selected tab keeps its strong fill after release. Hover and press each
paint one translucent layer over the current fill. Press replaces hover.

Use `bg-inverted` (grey-1000 / grey-0) with `text-inverted` (grey-0 / grey-1000)
for the highest-emphasis neutral command. Inversion switches polarity, not
emphasis. Both roles use grey primitives regardless of accent. Inverted
controls take their hover and pressed layers from the opposite mode.

## Sentiment Examples

These are naming examples, not a list of implemented Workbench roles.

| Background | Foreground | Use |
| --- | --- | --- |
| bg-brand-strong | text-on-brand | Filled brand action |
| bg-negative-strong | text-on-negative | Filled destructive action |
| bg-brand-highlight | text-on-brand-highlight | Interactive brand highlight |
| bg-{sentiment}-subtle | text-{sentiment} | Quiet message, badge or notification |

Sentiment is brand, positive, negative or warning. Neutral messages use the
neutral tint and default text. Strong fills currently exist for brand and
negative; add other strong pairs only when an actual component needs them.
Strong means emphasis, never a numeric ramp stop or a button variant.

## Text, Icons And Borders

| Token | Use |
| --- | --- |
| text-subtle | Supporting descriptions, metadata and placeholders |
| text-normal | Titles, body copy, entered field values |
| text-strong | Highest-emphasis neutral text, grey-1000 in light and grey-0 in dark |
| text-{sentiment} | Sentiment content on the matching subtle background |
| text-on-{surface or sentiment} | Content on that exact paired background |
| icon-normal | Standalone neutral icons |
| icon-{sentiment} | Standalone sentiment icons |
| border-normal | Component boundaries |
| border-subtle | Quiet structural dividers |
| border-input | Form control outlines |
| border-{sentiment}-subtle | Sentiment container boundaries |
| ring-focus | Visible keyboard focus |

Icons beside text inherit its color unless a separate meaning requires a token.
Muted text still needs readable contrast; disabled controls currently use the
component's disabled opacity and disabled behavior rather than another ramp.

## States And Modes

Hover and press are alternative alpha layers, never replacement fills.
By default overlay-hover uses 4% black in light mode and 5% white in dark.
Overlay-pressed uses 8% black and 9% white respectively. Press replaces hover
rather than stacking with it. Check the resulting composite against its label.

Selection persists underneath either overlay using the assigned selection fill.
Keyboard focus adds ring-focus independently. A selected tab under the
pointer therefore needs no extra selected-hover token.

Light/dark mode changes bindings, never component token names. Keep background
and foreground pairs together and verify both modes independently.

## Source And Compatibility

shadcn uses semantic background/foreground pairs, CSS variables and explicit
dark overrides: https://ui.shadcn.com/docs/theming. We adopt those principles
with explicit public names. IDs and aliases preserve existing component bindings.
Earlier Design Lab names are retained only for compatibility with saved directions.
