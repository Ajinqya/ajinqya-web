# AGENTS.md

Guidance for Codex and other collaborators working in this repository.

## Project Identity

Workbench is the internal codename for Ajinkya Gajbhiye's long-term personal digital ecosystem.

The first product inside Workbench is `ajinqya.com`. It should not feel like a generic portfolio; it should feel like a living product and growing archive of what Ajinkya designs, builds, writes, thinks about, learns, creates, and shares.

Treat this repository like a long-term software product, not a disposable website scaffold. The public expression may be personal, but the engineering and documentation should be calm, durable, and intentional.

## Current Phase

The repository is in Sprint 1 platform foundation.

- Next.js App Router, TypeScript, Tailwind, shadcn/ui conventions, and next-themes are now allowed foundation choices.
- Keep the homepage minimal until product and design direction are ready.
- Prefer infrastructure, tokens, providers, and reusable primitives over finished website sections.
- Use placeholders where decisions are not ready yet.

## Who decides what

- Ajinkya sets the intent, decides how the product should behave and judges the experience. A plain-language description of the desired outcome is enough to start.
- Codex owns implementation and verification. Derive the rules, look for missing cases, choose the technical approach, implement it and check the result. Do not ask Ajinkya to enumerate edge cases, design algorithms or choose between equivalent technical options.
- Use existing product decisions and sensible, reversible defaults. When a choice would materially change the experience or create a lasting commitment, explain the practical consequences and recommend an option. Ask only for the unresolved decision.
- Lead with what changed for the user, what was checked and any remaining uncertainty. Explain implementation details when asked or when they affect a decision.

## Collaboration Style

- Preserve the user's wording and intent where it exists.
- Before writing Workbench interface copy, read [Product copy](docs/product-copy.md) and relevant examples in `docs/product-copy-examples.jsonl` if present. Treat examples as writing samples only.
- When Ajinkya explicitly approves Workbench wording in chat, record each approved change once in `docs/product-copy-examples.jsonl` following [Learn from edits](docs/product-copy.md#learn-from-edits). The personal product copy skill reads this file across projects. Keep drafts and private content out.
- Make small, coherent changes.
- Avoid broad refactors or speculative structure.
- Before significant architecture decisions, explain the options, tradeoffs, and recommendation.
- Challenge ideas when a simpler, clearer, or more maintainable approach is likely better.
- Keep docs readable to a future version of the project, not just the present task.

## Codex Operating Rules

- Read existing docs before changing direction.
- Keep the product vision, content model, architecture, and engineering principles aligned.
- If a request implies a major decision, present the decision frame before implementing it.
- Prefer practical defaults, but mark unresolved choices clearly.
- Do not turn placeholders into fake certainty.
- Update `docs/changelog.md` when making meaningful foundation changes.
- For documentation-only changes, do not invent test commands.

## File Conventions

- Use Markdown for product and architecture notes.
- Keep headings concise and scannable.
- Prefer plain language over process jargon.
- Use `TODO:` placeholders for intentionally unresolved decisions.
- Avoid em dashes in project documentation.
- Record notable changes in `docs/changelog.md`.

## Product Priorities

For Design Lab experiments, put tuning controls in a viewport-fixed floating action button (FAB) using LabControls. Keep the specimen scrollable, retain settings when closed, and check for overlap with the preview toolbar on mobile.

Workbench should eventually support:

- A personal homepage and identity surface.
- A living archive of product design, visual design, motion design, software, AI experiments, music, writing, resources, and personality.
- A design language that feels editorial, product-like, timeless, minimal, warm, interactive where appropriate, and carefully crafted.
- A maintainable technical foundation.

The goal is not self-promotion. The goal is to build something genuinely useful and enjoyable to explore.

## Engineering Philosophy

- Optimize for long-term maintainability.
- Build systems instead of isolated pages.
- Prefer composition over duplication.
- Make content structured, reusable, and indexable.
- Avoid over-engineering; tooling should earn its complexity.
- Keep implementation decisions reversible until product needs justify commitment.
- Favor boring infrastructure and thoughtful product behavior.

## Guardrails

- Do not create application code until the user asks for it.
- Do not build the full website until the user asks for product UI work.
- Do not introduce external services or dependencies without a clear reason.
- Do not default to trendy portfolio layouts or generic SaaS aesthetics.
- Do not overwrite user-authored content casually.
- Do not treat temporary placeholders as final decisions.
- Do not add dependencies, services, or generated files just to make the repository look more complete.

## Verification

For changes to Workbench behaviour, follow [Intent and verification](docs/verification.md) without waiting for a reminder.

- Restate the intended outcome in plain language. Identify what must stay true, the input domain, exceptions and one plausible way to satisfy the words but miss the intent.
- Derive the logic and propose missing cases. Use existing decisions to resolve ambiguity. Ask only when materially different product outcomes remain open.
- Encode important rules as executable checks against the real implementation. Prefer exhaustive checks for small finite domains and reproducible generated cases for larger ones. Keep a regression case for each bug.
- Try to break the rule. Report what ran, what it covers and what remains uncertain. Reserve proof claims for checked proofs with explicit assumptions.

For documentation-only changes, verify by checking file presence and reviewing Markdown structure. When application code is introduced later, add appropriate build, lint, test, and preview steps here.

For application and design-system changes:

- Run `npm run lint`, `npm test`, and `npm run build`.
- Preview with `npm run dev` and verify the relevant flow at `/design-lab`.
- Check desktop and mobile layouts, light/dark bindings, and browser console health.
- For token changes, verify propagation, rename safety, saved directions, and exports.
