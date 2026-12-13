# Architecture

This document captures technical direction for Workbench.

Sprint 1 establishes the application foundation. Product UI, content routes, and full website design remain out of scope until later sprints.

The architecture should make Workbench feel like a durable product system. `ajinqya.com` is the first expression, but the underlying model should leave room for future tools, experiments, plugins, AI projects, and other products.

## Goals

- Keep the system maintainable for one primary owner.
- Support a fast public website.
- Support durable content and stable URLs.
- Make content easy to author, revise, and archive.
- Make content structured, reusable, and indexable.
- Build reusable systems instead of isolated pages.
- Leave room for future tools, experiments, and integrations.
- Keep major implementation choices explainable.

## Non-Goals

- No shared publishing database or final hosting commitment yet.
- No premature microservices or complex infrastructure.
- No admin surface until authoring needs justify one.
- No full website implementation during platform foundation.

## Likely System Areas

Future architecture may include:

- Public web application.
- Content source and authoring workflow.
- Design system and component library.
- Content registry or content indexing layer.
- Asset pipeline for images and media.
- Search and discovery.
- Analytics or observability.
- Deployment and preview environments.

## Architecture Direction

Current architecture favors:

- Next.js App Router.
- TypeScript.
- Tailwind with semantic CSS tokens.
- shadcn/ui conventions.
- next-themes for light and dark mode.
- Absolute imports through `@/*`.
- A mostly static public site.
- Repository-backed or file-backed content at first.
- Explicit content schemas.
- A small design system.
- Stable routing conventions.
- A generated or queryable content index.

This is still a foundation, not the full product architecture. Content storage, hosting, analytics, search, and authoring workflow remain open.

## Candidate Decisions

These are not decided yet:

- Content format.
- Hosting platform.
- Image and asset storage.
- Analytics provider.
- Search strategy.
- Feed or syndication support.

Each major decision should include at least two realistic options and one recommendation.

## Constraints

- The site should be easy to operate over the long term.
- The content model should not depend on fragile vendor-specific assumptions.
- The architecture should support static or mostly-static delivery unless dynamic behavior is clearly needed.
- Tooling should earn its complexity.
- Prefer composition over duplication.
- Avoid over-engineering before content and product needs are clear.

## Decision Practice

Before significant architectural decisions, document:

- Options considered.
- Tradeoffs.
- Recommendation.
- Rationale.

Preferred format:

```text
Decision:
Status:
Options:
Tradeoffs:
Recommendation:
Rationale:
Consequences:
```

## Decision Log

Record architecture decisions here as they become real.

| Date | Decision | Context |
| --- | --- | --- |
| 2026-12-14 | Private notes use Google via Supabase Auth and owner-only Postgres policies. | Browser-only storage works for local trials but cannot sync. Managed storage avoids running a separate identity service. See [setup](workbench.md). |

## Open Questions

- TODO: Should content live in the repository at first?
- TODO: What needs to be editable from a phone or browser?
- TODO: How important is full-text search for version one?
- TODO: What integrations should be planned for but not built yet?
