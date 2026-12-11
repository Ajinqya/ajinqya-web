# Context

This file captures the current operating context for Workbench.

## Current Sprint

December 12, 2026. Day 1 preview checkpoint.

Review the prototype on a preview branch. Keep Framer, DNS and email unchanged. Before launch preserve or redirect /, /projects, /projects/rising-design-system, /photos and /bookshelf. Keep Design Lab out of the public release until explicitly approved.

The [November plan](build-plan.md) records the proposed direction. See the [decision log](decision-log.md) for open questions and the [audit](design-lab-audit.md) for the first review.

## Current Stack

- Next.js App Router.
- TypeScript.
- Tailwind.
- shadcn/ui conventions.
- next-themes.
- ESLint.
- npm.

## Current Scope

In scope:

- Project structure.
- App Router shell.
- Tailwind configuration.
- Semantic design tokens.
- shadcn/ui configuration and first primitive.
- Light and dark mode provider.
- Absolute imports.
- Basic linting.
- Prototype homepage and editable Design Lab with browser-local presets and JSON/CSS export.

Out of scope:

- Full website design.
- Final homepage.
- Content routes.
- CMS or database setup.
- Search.
- Analytics.
- Deployment configuration.
- Complex animation or interaction systems.

## Implementation Notes

- Keep infrastructure simple and reversible.
- Prefer semantic tokens over hard-coded visual decisions.
- Validate token and component changes against actual homepage content in both themes.
- Keep documentation aligned when the platform foundation changes.

## Verification

Current checks:

- `npm run lint`
- `npm test`
- `npm run build`
