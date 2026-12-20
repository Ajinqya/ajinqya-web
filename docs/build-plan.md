# Personal website build plan

Nov 3, 2026 · @Ajinkya

## How to use this doc

This is the build plan for my personal website and the design system it seeds. You are the agent building it. Read this before every task.

The site is the first product. Tools I build later live on top of it and use the same system. So every decision here must survive more than one product.

The doc has two kinds of rules:

- **Laws.** Non-negotiable. Enforced by lint where possible. Breaking one is a bug.
- **Taste.** Guides judgment. When taste is unclear, ask me. Don't guess.

Values live in the token files, not here. This doc holds only what you can't infer from code: the rules, the reasons, and the order of work.

## Laws

These never bend. If one blocks good UI, stop and raise it with me.

1. Components and pages use semantic tokens only. Never a primitive token, never a raw value.
2. No hex, rgb, oklch or raw px values outside the tokens folder. Lint enforces this.
3. Primitive tokens exist only inside token files.
4. If no semantic token fits, propose a new one with a one-line reason. Never hard-code a workaround.
5. Light and dark ship together. No change lands in one mode without being checked in the other.
6. Behavior comes from Base UI. Don't hand-build focus traps, menus, popovers or comboboxes.
7. No shadcn styling. Read shadcn source as reference only.
8. Interaction states (hover, pressed, focus) use the overlay formula. No per-component state colors.
9. Every bend gets a `ds-bend:` code comment with the reason. Untagged bends are bugs.
10. Don't build a component before a screen needs it. Extract it on second use, not first.
11. Never use Tailwind's `dark:` variant. Modes are handled by token swaps only. One write, every theme.
12. Never use Tailwind arbitrary values like `p-[13px]` or `bg-[#fff]`. If a value is missing, propose a token.

## Taste principles

These guide judgment. They are not lint rules.

- **Every pixel is intentional.** If you can't say why a value is there, it shouldn't be.
- **Less is more.** Remove before you add. Fewer tokens, fewer styles, fewer components.
- **Typography and neutrals carry most of the quality.** Spend effort there first.
- **Efficient but exploratory.** Explore freely in a sandbox route. Nothing from the sandbox ships until it is promoted into the system with a reason.
- **Same importance in both modes.** An element must feel equally prominent in light and dark. Matching hex logic is not the goal. Matching perception is.
- **The system serves the screen.** Work backwards: screen, then component, then token. A decision becomes a rule only when I'm fully confident in it.

## Stack decisions

| Layer | Choice | Why |
| --- | --- | --- |
| Behavior | Base UI (`@base-ui/react`) | Accessible primitives, no styling to undo |
| Framework | Next.js (React) | Base UI is React-only; later tools need app-like UI |
| Tokens | Plain CSS custom properties | Source of truth that survives any styling tool; theme swap is a variable swap |
| Styling | Tailwind v4, locked down | Agents write it fluently; only semantic tokens exist as utilities |
| Theming | `data-theme` attribute on `html`, defaults to system preference | One codebase, modes resolved by CSS |
| Lint | Stylelint no-raw-values rule, plus a Tailwind lint banning `dark:` and arbitrary values | Laws 1 to 3, 11 and 12 enforced by tooling, not review |
| Contrast check | APCA script run against token pairs | Parity measured, not eyeballed |

Framework is my default pick. Confirm with me before scaffolding if anything argues against it.

### File structure

- `tokens/primitives.css`: raw scales (grey, accent, etc.). Nothing else reads these except semantic files.
- `tokens/semantic.light.css` and `tokens/semantic.dark.css`: semantic names mapped to primitives per mode.
- `tokens/foundations.css`: type, spacing, radius, sizing, motion, elevation. Mode-independent.
- `tokens/contrast-targets.json`: the APCA target for each semantic text and border role.
- `docs/decision-log.md`: every decision with its reason.

### Tailwind setup

Tailwind is an authoring layer. Tokens stay in CSS variables. If Tailwind is ever removed, the system survives untouched.

1. Wipe every default in `@theme`: `--color-*: initial`, and the same for spacing, radius, font size and shadow. The wrong options must not exist.
2. Register only semantic tokens in `@theme inline`, pointing at the CSS variables. Utilities become `bg-neutral-subtle`, `text-brand-default`, `rounded-md`.
3. Never register primitive tokens in `@theme`. They stay invisible to components.
4. Add lint rules banning the `dark:` variant and arbitrary values. Lint fails the build.

Exit check for Phase 0 includes: `bg-blue-500` and `p-[13px]` both fail.

## Token architecture

Two tiers. Primitive tokens name raw values. Semantic tokens name jobs. Code only ever touches semantic tokens.

- **Primitive:** `grey-20 = oklch(...)`. A literal color. Same value in every mode.
- **Semantic:** `text-neutral-strong → grey-90` in light, `→ grey-dark-10` in dark. The mapping changes per mode. The name never does.
- **No component tier yet.** Add one only when a component genuinely needs to diverge from the semantic layer.

### Naming formula

`{property}-{sentiment}-{emphasis}`, with an optional `-{state}`.

| Part | Allowed values |
| --- | --- |
| Property | bg, text, border, icon |
| Sentiment | neutral, brand, positive, negative, warning, accent |
| Emphasis | subtle, default, strong |
| State | selected, disabled |

Example: `text-brand-default`, `bg-neutral-subtle`, `border-negative-strong`. Don't add a fourth emphasis without asking me.

### Primitive scales

- Generate scales in OKLCH with even perceptual lightness steps.
- Numbers mean literal lightness position, not prominence. `grey-90` is the same dark grey in both modes.
- Dark mode gets its own neutral primitives (`grey-dark-*`). Dark neutrals need different steps and chroma.
- Tint neutrals slightly toward the brand hue.

### Light and dark parity

Parity is defined by contrast targets, not by matching values.

1. Every semantic text and border role has an APCA target against its background, stored in `contrast-targets.json`. Example: `text-neutral-strong` is Lc 90 on `bg-neutral-default` in both modes.
2. Each mode picks whichever primitive hits the target.
3. When tuning a mode, adjust toward the target. Never adjust to match the other mode.
4. When two roles share a value in one mode but need different values in the other, split them into two semantic tokens. This is expected, not duplication.

### Elevation

- Light mode separates layers with shadows.
- Dark mode separates layers with lighter surfaces. Shadows barely read on dark.
- Surfaces: `bg-surface-base` and `bg-surface-elevated`. Elevated is lighter in dark mode.

### States

- **Hover, pressed, focus:** an overlay of the content color at fixed opacity. Hover 8%, pressed 12%. One formula for every interactive element. Works in both modes automatically.
- **Focus ring:** one token, one width, one offset. Always visible on keyboard focus.
- **Selected:** a persistent state, not an interaction. It gets its own semantic token per sentiment (`bg-brand-selected`).
- **Disabled:** reduced emphasis tokens, not opacity on the whole component.

## Typography, spacing and sizing

### Typography

Role decides behavior. Size decides size. They are separate tokens.

- **Roles:** display, title, body, label, code. A role sets line height, weight and letter spacing.
- **Sizes:** one scale, eight steps maximum. Generate with a base and ratio, then round to whole pixels and hand-adjust. Small sizes use a gentler ratio than large ones.
- **Style names:** `text-{role}-{size}`, for example `text-body-sm`.

Decision rules:

1. If text can ever wrap, it is body. Tooltips, captions, helper text, descriptions: body.
2. Label is only for single-line text inside a fixed-height control.
3. Controls use fixed heights and center their content. Line height doesn't affect them.
4. Containers (cards, tooltips, toasts) use padding and grow with content. Body line height applies.
5. `text-box: trim-both cap alphabetic` is an optional enhancement. Never rely on it for layout.

### Spacing

- 4px base with a 2px half-step for closely linked details.
- Check [spacing relationships](design-system.md#spacing-relationships) without borders or fills. Compare visible gaps on the same axis and leave more room between groups than within them.

### Radius

- A small fixed scale.
- Nesting rule: inner radius = outer radius minus padding.

### Sizing

- Control heights: `control-sm`, `control-md`, `control-lg` on the 4px grid.
- Every control shares them: button, input, select, segmented control, toggle group. Anything side by side at the same size aligns automatically.
- Icon size and horizontal padding derive from control size. Never chosen per component.

### Motion

- Three durations, three easings. Nothing else.
- Respect `prefers-reduced-motion`.

## Roadmap to v1

Five phases. Don't start a phase until the previous one meets its exit criteria. I review at every gate.

### Phase 0: setup

- [ ] Scaffold Next.js with TypeScript
- [ ] Install Base UI and Tailwind v4, then lock Tailwind down per the setup rules
- [ ] Create the tokens folder and empty token files
- [ ] Wire the `data-theme` theme provider with system default and a manual toggle
- [ ] Add Stylelint with the no-raw-values rule
- [ ] Create `docs/decision-log.md`

Exit: lint fails on a raw hex in a component. Theme toggle swaps variables without a reload.

### Phase 1: thin foundations

Deliberately incomplete. Set the grammar, not the vocabulary.

- [ ] Neutral primitives for light and dark in OKLCH
- [ ] One accent primitive scale
- [ ] Semantic color tokens for neutral and brand only. Other sentiments wait for a screen that needs them.
- [ ] Contrast targets for every text and border role
- [ ] Type scale and the five roles
- [ ] Spacing, radius, control heights, motion, elevation

Exit: APCA script passes every target in both modes. I approve neutrals and type by eye.

### Phase 2: the system page

A `/system` route that renders the system from the token files. Never hand-written.

- [ ] Every color token, light and dark side by side
- [ ] Contrast value next to every text and background pair
- [ ] Every type style with a wrapping and non-wrapping sample
- [ ] Spacing, radius and control height scales
- [ ] Every component in every state, added as components appear

Exit: adding a token to a file makes it appear on `/system` with no other change.

### Phase 3: first screens

Home page first. I'll specify the next pages.

- [ ] Build the home page using only existing tokens
- [ ] Every missing token: propose it with a reason, wait for approval, then add it
- [ ] Extract a component only on second use
- [ ] Log every decision

Exit: zero untagged bends. Home page passes the parity check in both modes.

### Phase 4: launch

- [ ] Responsive check at every breakpoint
- [ ] Full keyboard pass: tab order, visible focus, escape closes overlays
- [ ] Parity check: every screen viewed side by side in both modes
- [ ] Reduced motion respected
- [ ] Performance: Lighthouse 95 or above on every page
- [ ] Meta tags, favicon, social preview image
- [ ] Deploy

Exit: site is live. All bends resolved or explicitly accepted by me.

## Continuous improvement

After launch, the system grows only under pressure from real screens and tools.

### Resolving bends

Every `ds-bend:` resolves into exactly one of three outcomes. There is no "discuss later".

| Outcome | Meaning | Action |
| --- | --- | --- |
| Add | The system is missing a token or variant | Add it, log the reason, remove the bend |
| Change | The rule itself is wrong | Update the rule and this doc, log the reason |
| Revert | The bend was a bad instinct | Remove it, use the system value |

The same bend appearing three times means a missing rule. Flag it to me.

### Monthly audit

- Count `ds-bend:` tags. The number should fall over time.
- List tokens with zero usages. Propose removing them.
- List values overridden most often. They point at missing variants.
- List one-off components used in two or more places. Propose promoting them.
- Rerun the APCA script in both modes.

### New tools on the site

Each new tool is a stress test. Forms, tables, menus and dense states will appear here first. Build them with the same protocol: screen first, then components, then tokens.

### Updating this doc

- A rule enters this doc only when I'm fully confident in it. Until then it lives in the decision log.
- Keep this doc short. Don't restate values that live in token files. Agents perform worse with redundant context.

## Agent working protocol

Follow this loop on every task.

1. Read this doc and the token files.
2. Identify the screen or tool being built. Start there, not with components.
3. For every visual need, check: does a semantic token exist? If yes, use it.
4. If no, stop and propose a new token: name, mode values, contrast target, one-line reason. Wait for approval.
5. For any taste call (layout, hierarchy, which emphasis), show me options in both modes. Don't pick silently.
6. Before handing off, run lint, run the APCA script, and check `/system` and the screen in both modes.
7. Log every decision in `docs/decision-log.md`.

### Decision log format

One row per decision, newest first.

```markdown
| Date | Decision | Why | Status |
| --- | --- | --- | --- |
| 2026-11-10 | Split text-link-default from text-brand-default | Links needed lighter value in dark mode to hit Lc 75 | Rule |
```

Status is either **Log** (still testing) or **Rule** (I'm confident, it moves into this doc).
