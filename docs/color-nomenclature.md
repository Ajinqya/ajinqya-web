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
For content tabs, the editable recipe is:

| Part / state | Default semantic |
| --- | --- |
| Track | bg-neutral-subtle |
| Idle tab | transparent |
| Hovered tab | bg-neutral-interactive-hover |
| Selected tab | bg-neutral-selected |
| Idle label | text-subtle |
| Selected label | text-normal |
| Boundary | border-normal |
| Keyboard focus | ring-focus |

Choose a neutral background by emphasis, not by component. Selection persists
after release and is independent of the three background choices.

Solid neutrals use one editable grey-0 to grey-1000 ramp. Alpha overlays adapt to the surrounding fill. Previously bound sources remain available in saved directions.

## Grammar

Use `property-purpose[-emphasis][-state]`. Property is bg, text, icon, border,
or ring. Purpose is a layout role or sentiment. Include emphasis and state only
where they distinguish a real use. Do not use primary, secondary, or accent in
new public names. Those remain internal compatibility aliases for shadcn.

## Surfaces

| Background | Foreground | Use |
| --- | --- | --- |
| bg-neutral-subtle | text-normal | Lower emphasis: navigation, groups, tab tracks |
| bg-neutral-normal | text-normal | Standard emphasis: reading areas, cards, menus |
| bg-neutral-strong | text-on-neutral-strong | Higher emphasis: contrasting callouts |

These examples are not restrictions. A card can use any of the three fills.

## Sentiment And Interaction

| Background | Foreground | Use |
| --- | --- | --- |
| bg-neutral-interactive | text-on-neutral-interactive | Neutral filled control |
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
| text-normal | Titles, body copy, entered field values |
| text-subtle | Supporting descriptions, metadata and placeholders |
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

Append hover or pressed to the background it modifies, for example
bg-brand-strong-hover or bg-neutral-interactive-pressed. Selection is persistent
and uses a selected component recipe; keyboard focus always uses ring-focus.
Do not use a hover treatment as the only focus or selection indication.

Shared light/dark state overlays are a proposed future simplification. The
current runtime retains explicit hover and pressed mappings. An overlay must
be chosen for the control's base fill and tested with its foreground.

Light/dark mode changes definitions, never component token names. Keep background
and foreground pairs together. White action labels remain static; the fill must
retain sufficient contrast in both modes. Never reverse an entire ramp blindly.

## Source And Compatibility

shadcn uses semantic background/foreground pairs, CSS variables and explicit
dark overrides: https://ui.shadcn.com/docs/theming. We adopt those principles
with explicit public names. IDs and aliases preserve existing component bindings.
The complete available guide is also under Foundations / Nomenclature.
