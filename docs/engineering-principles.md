# Engineering Principles

Workbench should be engineered like a serious long-term product, even while it remains personal in tone and scope.

No application code exists yet. These principles define how implementation should be approached when that phase begins.

## Core Principles

### Maintainability Over Momentum

Choose patterns that will still make sense after months of iteration. A small, understandable system is better than an impressive system that becomes hard to change.

### Systems Over Pages

Build reusable primitives for content, layout, navigation, media, metadata, and discovery. Individual pages should compose systems rather than reinvent structure.

### Structured Content First

Content should have clear models, stable identifiers, and metadata that supports search, filtering, feeds, collections, and future reuse.

### Composition Over Duplication

Prefer small composable pieces with clear responsibilities. Duplicate only when abstraction would hide important differences.

### Boring Infrastructure, Distinctive Experience

Use dependable technical choices for the foundation. Spend creative energy on product behavior, information architecture, interaction, motion, and content quality.

### Reversible Decisions

Avoid early commitments that are expensive to unwind. When a decision is significant, record the options, tradeoffs, recommendation, and rationale.

### Quality Gates Should Match Risk

Add linting, formatting, tests, previews, and accessibility checks in proportion to the system's complexity. Do not add ceremony for its own sake.

## Implementation Preferences

- Prefer simple data flow.
- Prefer explicit content schemas.
- Prefer stable URLs.
- Prefer accessible, semantic markup.
- Prefer progressive enhancement where possible.
- Prefer local development that is easy to run and debug.
- Prefer clear file organization over clever abstraction.

## Things To Avoid

- Framework setup before product scope is clear.
- Dependencies that solve small problems with large surface area.
- One-off content rendering paths.
- Hidden coupling between content, presentation, and routing.
- Generated structure that nobody understands.
- Premature dashboards, admin systems, or automation.

## Future Quality Baseline

When application code exists, the project should eventually define:

- Formatting.
- Linting.
- Type checking.
- Unit or integration tests where useful.
- Accessibility checks.
- Build verification.
- Preview or deployment workflow.

TODO: Convert this baseline into concrete commands after the application stack is chosen.
