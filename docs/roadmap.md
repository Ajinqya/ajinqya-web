# Roadmap

See the [visual roadmap](workbench-roadmap.html), [parallel work guide](parallel-work.md) and [shared UI rollout](design-system.md#distribution).

## Workbench plan

This is the working sequence, not a release schedule. Update this list as priorities change. Keep component behavior in the [design system](design-system.md) and setup in [Private Workbench](workbench.md).

1. Effortless capture from your phone, Mac and other applications
2. Connected thoughts and automatic organization
3. Persistent, controlled access between Workbench and Codex
4. Replies, decisions, feedback and outcomes
5. Contextual Home and daily routines
6. Projects and publishing
7. Specialized applications and deeper automation

## Earlier planning

See [current status](context.md) and the [November build proposal](build-plan.md). The original phases below are historical planning notes.

The roadmap should help protect sequence. Workbench should become a serious product through clear decisions, not through premature scaffolding.

## Roadmap Principles

- Validate product shape before implementation.
- Ship a strong first system, not a pile of pages.
- Keep each phase small enough to finish.
- Record decisions as they become real.
- Delay tooling choices until they support a concrete need.

## Phase 0: Foundation

Status: Complete

- Establish repository documentation.
- Define vision, content model, design principles, and architecture direction.
- Define engineering principles and Codex collaboration rules.
- Record open decisions and placeholders.
- Avoid committing to a frontend framework prematurely.

Exit criteria:

- README explains the project and current status.
- AGENTS.md gives clear collaboration rules.
- `docs/` covers vision, roadmap, design, content, architecture, engineering, and changelog format.

## Phase 1: Product Definition

Status: TODO

- Define version-one scope.
- Identify core content types.
- Draft information architecture.
- Choose tone, visual direction, and editorial principles.
- Define how exploration, discovery, and "something new every visit" should work.
- Decide what must ship first versus what can wait.

Exit criteria:

- Version-one content types are named.
- Initial navigation and discovery model are described.
- First release scope is small enough to build well.

## Phase 2: Technical Foundation

Status: In progress

- Set up application framework and local development.
- Define content storage strategy.
- Set up formatting, linting, testing, and CI.
- Establish environment and deployment workflow.
- Create first implementation skeleton.

Exit criteria:

- Architecture decision records exist for major choices.
- The project can run locally.
- Basic quality gates exist.
- The first content model can be rendered end to end.

Current progress:

- Next.js App Router is configured.
- TypeScript is configured with `@/*` absolute imports.
- Tailwind is configured with semantic design tokens.
- shadcn/ui project configuration is recognized.
- next-themes supports light and dark mode.
- ESLint runs successfully.
- Production build passes.

## Phase 3: First Public Version

Status: TODO

- Build homepage.
- Build core content routes.
- Publish initial content.
- Build an initial index or discovery surface.
- Add metadata, SEO, accessibility, analytics, and feed support as appropriate.
- Deploy a stable first version.

Exit criteria:

- The site communicates the product clearly.
- Core content is structured and discoverable.
- Important pages have stable URLs and metadata.
- Deployment is repeatable.

## Phase 4: Ecosystem Expansion

Status: TODO

- Add richer project pages.
- Add experiments or tools.
- Add search, tags, collections, or graph-like navigation.
- Improve authoring workflow.
- Explore integrations with other personal systems.
- Expand beyond `ajinqya.com` into other Workbench products when ready.

Exit criteria:

- New surfaces extend the system rather than bypassing it.
- Content remains searchable, structured, and maintainable.
- Workbench can support more than one product without confusion.

## Parking Lot

- TODO: Newsletter or updates feed.
- TODO: Private dashboard.
- TODO: Visual archive.
- TODO: Music archive or releases surface.
- TODO: Motion design gallery.
- TODO: Public API or structured content export.
- TODO: AI-assisted maintenance or curation tools.
