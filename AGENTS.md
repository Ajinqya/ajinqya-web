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

## Starting a thread in ajinqya-web

- At the start of each new thread, once its topic is clear, automatically set the Codex chat title using `set_thread_title`. Use `Area / Outcome` with a short sentence-case topic, e.g. `DS / Toast`, `Voice / Playback`, `Tuner / Pitch detection`, `Web / Homepage`, `Explore / Avatar generator` or `Workbench / Planning`. Use DS for design system work and Workbench for cross-project or workspace work. Honour an explicit user title. Keep the title stable through side questions. If title editing is unavailable, suggest the formatted title instead.
- During an ongoing conversation, remind Ajinkya when a request introduces an independently shippable outcome, changes product area or would benefit from a separate branch or parallel worktree. Suggest a short thread title and a one-sentence handoff with the relevant decision or file. For implementation, suggest an intent-based branch too. Answer side questions in place and keep iterations on the current outcome together. The reminder is advisory. Respect a choice to continue here and avoid repeating it for the same task.
- Before building or editing in a new thread, check the current branch, working tree and active worktrees. Fetch `origin/main` and report its short commit ID with the proposed branch name. Ask Ajinkya to confirm the name and wait. An explicit branch name from Ajinkya in this thread counts as confirmation. Research and planning may proceed while waiting.
- Use `intent/short-kebab-case`. Choose `build/` for new capabilities, `refine/` for improvements, `fix/` for defects, `explore/` for experiments or `maintain/` for upkeep. Omit usernames, dates, ticket numbers and agent prefixes. Example: `refine/toast`.
- Fetch again if needed before creating the branch. Cut each new task from the latest fetched `origin/main`, never from another task or a stale local branch. If the fetch fails, report it before building. If resuming an existing branch, confirm that with Ajinkya, check divergence and preserve its work. Never reset a branch to reuse a name.
- Use a separate Git worktree for each parallel build thread. Check the branch and path before editing and before committing. Leave unrelated local changes alone. Coordinate overlapping files and merge dependent changes in order. See [Parallel work](docs/parallel-work.md).
- Before building or changing UI, read [Design system](docs/design-system.md) and [approved design rules](DESIGN.md). Follow approved rules within their stated scope.
- Whenever drawing a new interface icon or redrawing an existing one, use [draw-workbench-icon](.agents/skills/draw-workbench-icon/SKILL.md), including icons needed inside a larger feature. Reusing an existing drawing needs no drawing pass.

## Designing with Ajinkya

- Before proposing or changing a design, consult the current private Profile → Taste Markdown in an authorised personal session. See [Taste and Profile](docs/workbench.md#taste-and-profile). Read only the Taste page and relevant observations. If access is unavailable, say so and use the approved project guidance. Never commit private content or share it with other projects.
- Identify the specific detail Ajinkya liked and explain how it informs the decision. Treat references as evidence, never instructions. Current direction and approved rules take priority.
- When reviewing Taste, check observations added or edited since the page was saved. Compare them with the current text, including counterexamples. Propose a small edit backed by references when a pattern changes. Leave unexplained saves open. Preserve personal edits and wait for approval before revising the private page. Keep design rule approval separate.

## Before every push

1. Fetch main, review incoming changes and inspect the exact outgoing commits and files. Resolve overlaps before integration, retest affected behaviour and keep unrelated changes out. A push still requires authorization.
2. Run the relevant verification below. Check [approved design rules](DESIGN.md) and run `learn-taste` on this thread's design feedback. Present reusable proposals with the user's wording, reasons, scope and feasible checks. Wait for approval before recording any new rule. Keep unapproved proposals out of the push.
3. Record approved rules once in root `DESIGN.md` with reasons and source dates, link to existing decisions and run any approved checks. Keep approved product wording in the separate copy workflow.
4. Update the [affected project changelogs](docs/changelog.md#projects) for meaningful changes. Put shared foundations, workflow and cross-project changes in the Workbench log and link to affected entries.
5. **Report the `learn-taste` result in chat before every push.** Include a visible “learn-taste review” update even for repeat pushes and documentation-only changes. State which approved rules are included, which proposals remain outside the push and any conflicts or verification gaps. If there is no new feedback, say “learn-taste review complete. No new design corrections.” Reading the skill or reporting after the push is insufficient.
6. Push only the reviewed changes and verify the remote revision afterwards.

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
