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
| Idle label | text-muted |
| Selected label | text-default |
| Boundary | border-default |
| Keyboard focus | ring-focus |

`bg-page` and `bg-app-frame` are layout-only roles, not control defaults. The
first paints the document canvas; the second paints surrounding workspace
chrome. A simple website may never need app-frame. Selection is a persistent
interaction state, so it uses `bg-neutral-selected`, not a floating-surface token,
even when both currently resolve to the same definition.

The imported neutral solids now share an ordered `grey-0` to `grey-1000` scale.
Intermediate indices preserve every imported color; indices are labels, not
lightness percentages. Alpha overlays are separate: `black-a012` is black at
1.2% opacity. Original IDs stay stable and old names remain compatibility aliases
unless a canonical definition already owns that name. Legacy pre-import greys
remain available as `legacy-grey-*` for older saved bindings.

## Grammar

Use `property-purpose[-emphasis][-state]`. Property is bg, text, icon, border,
or ring. Purpose is a layout role or sentiment. Include emphasis and state only
where they distinguish a real use. Do not use primary, secondary, or accent in
new public names. Those remain internal compatibility aliases for shadcn.

## Surfaces

| Background | Foreground | Use |
| --- | --- | --- |
| bg-page | text-default | Overall page canvas |
| bg-app-frame | text-default | Navigation chrome surrounding the workspace |
| bg-surface | text-on-surface | Distinct content container |
| bg-raised | text-on-raised | Floating menu, popover, dialog |
| bg-sunken | text-default | Recessed code or data well |
| bg-inverse | text-on-inverse | Deliberately inverted section |
| bg-neutral-subtle | text-default | Quiet supporting region |
| bg-neutral-tint | text-default | Neutral message background |

Default to transparent sections on bg-page. A separate surface should have a
content or interaction reason. Raised refers to floating content, not importance.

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
| text-default | Titles, body copy, entered field values |
| text-muted | Supporting descriptions, metadata and placeholders |
| text-{sentiment} | Sentiment content on the matching subtle background |
| text-on-{surface or sentiment} | Content on that exact paired background |
| icon-default | Standalone neutral icons |
| icon-{sentiment} | Standalone sentiment icons |
| border-default | Component boundaries |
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
