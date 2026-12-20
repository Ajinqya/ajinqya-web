# Color Nomenclature

Definitions name physical colours such as grey-0, grey-60 and purple-60. Semantic tokens describe the job. Graphite light is the current Workbench web direction. Any future dark mapping needs separate review.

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
| Hover / press | overlay-hover over the current fill |
| Selected segment in Graphite light | bg-neutral on the bg-neutral-normal track |
| Idle label | text-subtle |
| Selected label | text-normal |
| Keyboard focus | ring-focus |

Selection uses a shared overlay rather than a new fill for each component. Grey-0 is white. The generated grey ramp runs from 10 to 100. Earlier definitions remain available to saved directions.

## Grammar

Use `application-sentiment-emphasis` for mapped roles such as `text-accent-normal`. Applications are bg, text, icon and border. Emphasis is subtle, normal or strong. Neutral shorthand such as `text-normal` remains a component reference. Keep ring and interaction overlays separate.

## Surfaces

| Neutral fill | Light | Example |
| --- | --- | --- |
| bg-neutral | grey-0 | Workspace, entry preview |
| bg-neutral-subtle | grey-10 | Sidebar |
| bg-neutral-normal | grey-20 | Composer, tab track |
| bg-neutral-strong | grey-30 | Higher separation when needed |

The unsuffixed fill is the base, not another emphasis level. Use it anywhere
the surface should sit at the same level as the workspace. The other three
steps increase contrast against that base. Use text-normal unless the content
itself needs more or less emphasis.

Use `bg-inverted` (grey-100) with `text-inverted` (static white) for the highest-emphasis command. Keep this pair independent of accent and sentiment remapping. If the grey ramp is removed from a study, the command falls back to static black.

### Inversion in Colors

Decision, 19 December 2026: keep polarity separate from emphasis for all four applications. A dark fill inside the light theme is an inverted surface. It does not switch the theme or add a fourth emphasis level.

- Background: `bg-{sentiment}-inverted` selects one opaque step in the assigned ramp. The existing `bg-inverted` and `text-inverted` command pair stays independent, even when Neutral is reassigned.
- Foreground: use `text-inverted-subtle`, `text-inverted-normal` and `text-inverted-strong` for a hierarchy on the same dark surface. Icon and border follow the same pattern, with independent strengths. White at partial opacity blends with the actual fill. Never dim the whole container.
- Inheritance: `text-positive-inverted-normal` follows `text-inverted-normal` until a measured pairing needs an exception. Returning to the shared value removes the exception. An explicit override of the same percentage stays independent.

Use the [reviewed percentages](design-system.md#studio). Check each foreground after compositing, especially when the background changes. Strong does not guarantee enough contrast for white ink.

## Sentiment Examples

Neutral, positive, negative, accent, warning and brand each have a ramp. For example, pair `bg-positive-subtle` with `text-positive-normal` and `icon-positive-normal`. Choose the background independently of the foreground. Compare all three emphasis levels on the actual surface.

## Text, Icons And Borders

| Token | Use |
| --- | --- |
| text-subtle | Supporting descriptions, metadata and placeholders |
| text-normal | Titles, body copy, entered field values |
| text-strong | Highest-emphasis neutral text, grey-100 |
| text-{sentiment}-{emphasis} | Sentiment content on a tested surface |
| icon-neutral-normal | Standalone neutral icons |
| icon-{sentiment}-{emphasis} | Standalone sentiment icons |
| border-normal | Component boundaries |
| border-subtle | Quiet structural dividers |
| border-neutral-strong | Higher separation where needed |
| border-{sentiment}-subtle | Sentiment container boundaries |
| ring-focus | Visible keyboard focus |

Icons beside text inherit its color unless a separate meaning requires a token.
Muted text still needs readable contrast; disabled controls currently use the
component's disabled opacity and disabled behavior rather than another ramp.

## States And Modes

### Interaction study

Decision, 19 December 2026: Workbench uses hover, selected and disabled. Keep press feedback without a separate pressed colour.

- Hover is temporary. Press reuses the hover colour and can use the component's existing physical feedback.
- Selected persists after the pointer leaves. Use the shared overlay on the resting fill unless the component chooses an explicit fill in its place.
- Disabled suppresses hover and press. Soften the foreground without hiding an existing selection. The component must also prevent activation.

Provisional decision: keep the selected colour unchanged on hover for [tabs](design-system.md#workbench-tabs) and [sidebar destinations](design-system.md#workbench-sidebar). Hover helps identify other destinations. The current one is already marked. Test other components before generalising this rule. Do not add a separate selected-hover token.

Keep keyboard focus independent. The [Colors playground](design-system.md#studio) still compares rest, hover, selected, selected with hover, disabled and selected while disabled. Check light and inverted surfaces before choosing opacity values or changing shared defaults.

### Static colours

Use the same opaque value in both modes when the colour must stay fixed. For example, a white icon over a photograph can stay white even when the surrounding theme changes. Inverted roles instead follow the polarity of their surface. An alpha value can stay fixed while the visible colour changes with the surface.

The study exports `static-white` (the same white as `grey-0`) and `static-black` for fixed colours. A tinted grey ramp does not guarantee pure black. Keep the static pair independent of the ramp and avoid duplicating the full semantic palette.

### Current component behaviour

On light surfaces, hover uses 4% black and selection uses 6% black. On inverted fills they use 6% and 10% white. Disabled ink uses 50% opacity. Hover and press never stack. Legacy pressed references resolve to the same colour as hover. Keyboard focus adds ring-focus independently. The earlier mode bindings remain only for compatibility and isolated checks.

## Source And Compatibility

shadcn uses semantic background/foreground pairs, CSS variables and explicit
dark overrides: https://ui.shadcn.com/docs/theming. We adopt those principles
with explicit public names. IDs and aliases preserve existing component bindings.
Earlier Design Lab names are retained only for compatibility with saved directions.
