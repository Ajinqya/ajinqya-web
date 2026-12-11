# Design Lab audit · December 12, 2026

## Scope

Follow a change from Surfaces through Colors, Website and Decisions on /design-lab. Reviewed the Next.js App Router, React, Tailwind 3, CSS and TypeScript-generated variables against AGENTS.md, docs/design-system.md and the November proposal. This is the existing prototype. The proposal is a future direction.

| Domain | Evidence | Result |
| --- | --- | --- |
| Writing and workflow | Save, Decisions, Website, src/app/layout.tsx | 2 high |
| Accessibility | Keyboard dismissal and control markup | 2 medium |
| Layout | Desktop and mobile Colors, Surfaces selectors | 1 medium |
| Color and UI | Grey ramp and theme switching | 1 medium |
| Typography | Font declarations and comparison | 1 low |
| Motion | No reduced-motion interaction pass | Not reviewed |

## Findings

| Severity | Domain | Location | Before | After | Why |
| --- | --- | --- | --- | --- | --- |
| High | Workflow | src/app/design-lab/page.tsx, DesignPreview | Website shows invented projects and seven broken links across #work, #contact and #system | Render the same homepage content as / with the draft theme, or label the specimen explicitly | A design can look right here and fail on the actual site |
| High | Writing | savePreset and localStorage effect | Save silently adds Direction N while edits already persist locally. The root layout reads starterSystem. A new preview origin has separate storage | Show draft status and origin, rename Save to Save local preset, surface export and add a validated import path | Users can mistake a browser snapshot for a published or portable change |
| Medium | Accessibility | Decisions aside | Escape leaves it open | Close on Escape and restore focus to Decisions. Keep the canvas reachable for a nonmodal panel | Keyboard users can return to their previous task |
| Medium | Accessibility | Preview controls | Five mode and size buttons indicate selection with CSS only | Expose aria-pressed on each | Assistive technology needs the same state as sighted users |
| Medium | Layout | Surfaces and usage | Opening screen combines a demo and repeated long definition pickers. 1,452 option nodes in the DOM | Start with a real screen, show one inspector for the selected property and offer search | Reduce repeated scanning when tracing one decision |
| Medium | Color | Colors, Ramps | The physical wall shows grey numbers and values with a separate Mappings tab | On swatch selection show consumers and paired light/dark samples next to the editor | A physical value alone cannot predict the effect on tabs or labels |
| Low | Typography | src/app/layout.tsx and font-comparison.tsx | Aileron has 400 and 600 faces. The 500 fallback is explained only in Compare | Show the resolved face alongside the applied weight | Keep weight decisions reproducible |

## Verification

- In fresh Chromium at 1440 x 900, open Surfaces, count select options, open Decisions and press Escape. The panel remains visible. Close it and open Website. Seven article links have no matching destination.
- Open Colors, resize to 390 x 844 and switch to Dark. The settled ramp renders in five columns. Document width matches viewport width at both tested sizes. This does not validate every editor or contrast pair.
- Storage and type behavior were inspected in source. Screen reader behavior, APCA, import recovery, reduced motion, Safari and real touch devices remain unverified.

## Verdict

**Block public release of the Lab.** A review preview is appropriate. Start with one task. Change the brand color, inspect a real action in both modes, save a named local preset, reload and recover the same result. Then repeat with a type change. Preserve the existing storage key during migration.
