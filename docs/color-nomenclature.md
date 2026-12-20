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
| Idle label | text-neutral-subtle |
| Selected label | text-neutral-normal |
| Keyboard focus | ring-focus |

Selection uses a shared overlay rather than a new fill for each component. Grey-0 is white. The generated grey ramp runs from 10 to 100. Earlier definitions remain available to saved directions.

## Grammar

Use `application-sentiment-emphasis` for mapped roles such as `text-accent-normal`. Applications are bg, text, icon and border. Emphasis is subtle, normal or strong. Use the full neutral name in recipes. Saved shorthand such as `text-normal` becomes `text-neutral-normal` when restored. Keep ring and interaction overlays separate.

## Surfaces

| Neutral fill | Light | Example |
| --- | --- | --- |
| bg-neutral | grey-0 | Workspace, entry preview, Graphite composer |
| bg-neutral-subtle | grey-10 | Sidebar |
| bg-neutral-normal | grey-20 | Tab track |
| bg-neutral-strong | grey-30 | Higher separation when needed |

The unsuffixed fill is the base, not another emphasis level. Use it anywhere
the surface should sit at the same level as the workspace. The other three
steps increase contrast against that base. Use text-neutral-normal unless the content
itself needs more or less emphasis.

### Inversion in Colors

Inverted is one of six sentiments. Its backgrounds start at grey 80, 90 and 100. Its text, icons and borders use white at independently adjustable opacities. Solid commands pair `bg-inverted-strong` with `text-inverted-strong` and `icon-inverted-strong`.

## Semantic inventory

Workbench has 79 colour tokens. The 72 regular names combine four applications (text, icon, bg and border), six sentiments (neutral, brand, accent, positive, negative and inverted) and three emphasis levels (subtle, normal and strong). A shared ramp step can serve multiple roles.

The seven exceptions are `static-white`, `static-black`, `bg-neutral`, `overlay-hover`, `overlay-selected`, `overlay-disabled` and `ring-focus`. The ring follows step 60 on the assigned accent ramp in both previews.

On restore, old Warning references use Neutral at the same emphasis. Old inverted references use the corresponding Inverted role. Only neutral opacity overrides carry forward. Saved originals remain untouched. Yellow remains available as a raw ramp.

## Text, Icons And Borders

| Token | Use |
| --- | --- |
| text-neutral-subtle | Supporting descriptions, metadata and placeholders |
| text-neutral-normal | Titles, body copy, entered field values |
| text-neutral-strong | Highest-emphasis neutral text, grey-100 |
| text-{sentiment}-{emphasis} | Sentiment content on a tested surface |
| icon-neutral-normal | Neutral icons, including those beside labels |
| icon-inverted-strong | Icons on solid inverted commands |
| icon-{sentiment}-{emphasis} | Standalone sentiment icons |
| border-neutral-normal | Component boundaries |
| border-neutral-subtle | Quiet structural dividers |
| border-neutral-strong | Active lines and boundaries |
| border-{sentiment}-subtle | Sentiment container boundaries |
| ring-focus | Visible keyboard focus |

Workbench icons use icon tokens even beside a label. SVG strokes can use `currentColor` once the icon has its own colour. Explicit Studio experiments can still choose another family.
Muted text still needs readable contrast. Disabled controls use a shared overlay.

## States And Modes

### Interaction study

Decision, 19 December 2026: Workbench uses hover, selected and disabled. Keep press feedback without a separate pressed colour.

- Hover is temporary. Press reuses the hover colour and can use the component's existing physical feedback.
- Selected persists after the pointer leaves. Use the shared overlay on the resting fill unless the component chooses an explicit fill in its place.
- Disabled suppresses hover and press. Cover the control with the disabled overlay without hiding an existing selection. The component must also prevent activation.

Provisional decision: keep the selected colour unchanged on hover for [tabs](design-system.md#workbench-tabs) and [sidebar destinations](design-system.md#workbench-sidebar). Hover helps identify other destinations. The current one is already marked. Test other components before generalising this rule. Do not add a separate selected-hover token.

Keep keyboard focus independent. The [Colors playground](design-system.md#studio) still compares rest, hover, selected, selected with hover, disabled and selected while disabled. Check light and inverted surfaces before choosing opacity values or changing shared defaults.

### Static colours

Use the same opaque value in both modes when the colour must stay fixed. For example, a white icon over a photograph can stay white even when the surrounding theme changes. Inverted roles instead follow the polarity of their surface. An alpha value can stay fixed while the visible colour changes with the surface.

The study exports `static-white` (the same white as `grey-0`) and `static-black` for fixed colours. A tinted grey ramp does not guarantee pure black. Keep the static pair independent of the ramp and avoid duplicating the full semantic palette.

### Current component behaviour

In Graphite light, hover uses 4% black, selection uses 6% black and disabled uses 50% white. Dark previews swap black and white. Press uses hover. The disabled overlay covers the whole control once and preserves an existing selection beneath it. Busy buttons keep the spinner visible.

## Source And Compatibility

shadcn uses semantic background/foreground pairs, CSS variables and explicit
dark overrides: https://ui.shadcn.com/docs/theming. We adopt those principles
with explicit public names. IDs and aliases preserve existing component bindings.
Earlier Design Lab names are retained only for compatibility with saved directions.
