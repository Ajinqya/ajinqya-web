# Workbench

Workbench is the internal codename for Ajinkya Gajbhiye's long-term personal digital ecosystem.

The first product inside Workbench is `ajinqya.com`: a personal website that should feel less like a portfolio and more like a living product. Over time, Workbench may also include software tools, experiments, plugins, AI projects, music, resources, and other products.

Start with the [launch checkpoint](docs/context.md), [decisions](docs/decision-log.md) and [November proposal](docs/build-plan.md).

[Parallel work](docs/parallel-work.md) · [Shared UI roadmap](docs/design-system.md#distribution) · [Project changelogs](docs/changelog.md#projects)

## Current Status

The Next.js site is a preview. Framer continues to serve ajinqya.com.

- Next.js App Router, TypeScript, Tailwind, shadcn/ui conventions, and next-themes are configured.
- The homepage is a prototype. The six index entries share a placeholder destination.
- The [Design Lab](http://localhost:3000/design-lab) stores drafts in this browser. Read the [audit](docs/design-lab-audit.md) and [skill guide](docs/ui-skills.md).
- Product, content, architecture, and design decisions continue to live in `docs/`.
- The proposed Tailwind 4, Base UI and CSS token migration is pending.

## Repository Map

```text
.
|-- AGENTS.md
|-- README.md
`-- docs/
    |-- architecture.md
    |-- changelog.md
    |-- content-model.md
    |-- context.md
    |-- design-manifesto.md
    |-- design-principles.md
    |-- engineering-principles.md
    |-- roadmap.md
    `-- vision.md
|-- src/
|   |-- app/
|   |-- components/
|   `-- lib/
```

## Documentation

- [Vision](docs/vision.md): what Workbench is, who it serves, and why it exists.
- [Roadmap](docs/roadmap.md): phases, priorities, and open milestones.
- [Context](docs/context.md): current project state and operating context.
- [Design Manifesto](docs/design-manifesto.md): the timeless design philosophy for Workbench.
- [Design Principles](docs/design-principles.md): product and interface values.
- [Content Model](docs/content-model.md): the core types of content and metadata.
- [Architecture](docs/architecture.md): technical direction, constraints, and future decisions.
- [Engineering Principles](docs/engineering-principles.md): how the codebase should be built once implementation begins.
- [Changelog](docs/changelog.md): notable repository and product changes.

## Working Principles

- Start with intent before implementation.
- Build systems instead of one-off pages.
- Treat everything as structured, indexable content.
- Prefer durable structure over short-lived cleverness.
- Keep the site personal, useful, enjoyable, and maintainable.
- Document decisions as they become real.
- Discuss meaningful architecture tradeoffs before committing to them.

## Decision Standard

Significant product, design, content, and architecture decisions should answer:

- What are the realistic options?
- What are the tradeoffs?
- What is the recommendation?
- What are we deliberately not doing yet?

## Development

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Run quality checks:

```bash
npm run lint
npm run build
```
