---
name: draw-workbench-icon
description: Draw, redraw, size or review custom Workbench interface icons, including new glyphs inside larger features. Compare recognition, abstraction and optical weight against the existing family. Skip when only placing an existing icon.
---

# Draw a Workbench icon

Work from the active checkout. Read [Iconography](../../../docs/iconography.md), the [design decision](../../../DESIGN.md#iconography) and relevant [saved adjustments](../../../docs/icon-adjustments.jsonl). The [Taste study](../../../docs/icon-library-plan.md#taste-at-14px) shows why a smaller copy can match the ink yet look too dense.

## Find the identifying feature

- Search the [registry and aliases](../../../src/lib/icon-drawings.ts) and [paths](../../../src/lib/icon-paths.json) first. Reuse an existing object if it already conveys the intended action. Name new artwork for the visible object. Keep action labels and search synonyms separate.
- Inspect the real component and active theme. Find the rendered size, stroke, alignment and neighbours. A fallback can differ from the product. Pick two references, one close in silhouette and one close in detail, using actual neighbours where possible.
- Name the smallest cue that makes the object readable. A roof, a speech bubble's tail and a tongue's rounded tip with a crease all do different jobs. Match how much the family leaves out.

## Draw and simplify

Start with a silhouette. Restore one cue at a time, keeping the footprint and stroke steady. For a detailed subject, compare the simplest readable version with one that restores a defining detail. Try sharing an edge where contours meet. If the drawing only reads when crowded, explore another metaphor and check for collisions with existing meanings.

Use the 20px master and a 1px non-scaling stroke with round caps and joins. Fit smaller sizes where needed. Preserve the cue by adjusting contours, gaps and endpoints locally. Keep each independently editable contour on an absolute `M` with one command per segment. See [editor constraints](../../../docs/icon-library-plan.md#learn-from-corrections). Keep experiments out of the live picker.

## Compare before adopting

1. Inspect the drawing between its references at actual size before looking at numbers or zooming in. Compare apparent reach, centre, open space and dark junctions. Check the SVG origin and viewBox before changing geometry.
2. Run the [comparison tool](scripts/compare.mjs) from the repository root with the candidate first, then the two references. Inspect both temporary PNGs at 1× and 2×. The candidate sits in the middle of each group.

   ```sh
   # Explore a draft before adding it to the library. Pass the path and its canvas size.
   node .agents/skills/draw-workbench-icon/scripts/compare.mjs 'M1.5 2.5A7 7 0 0 0 12.5 2.5M3.5 4.2321V8.5A3.5 3.5 0 0 0 10.5 8.5V4.2321M7 5.1699V8' Home Stream 14
   # Check the registered fits.
   node .agents/skills/draw-workbench-icon/scripts/compare.mjs tongue Home Stream
   ```

   Use one quoted SVG path starting with `M` and one size for a draft. Registry names and aliases use 14, 16, 18 and 20 by default. Append specific sizes to override that list. The tool uses the project's installed Sharp package. If unavailable, compare rendered SVGs in the browser using the [alpha method](../../../docs/iconography.md#evidence-from-the-18px-study).

3. Read `ink` as total coverage and `threeRows` and `threeColumns` as the heaviest continuous three-pixel bands. Compare related shapes at the same size. These are clues, never pass marks. A narrow minus and a layered folder need different amounts of ink. If coverage matches but the drawing still looks dense, open the cramped junction or remove a redundant line.
4. Check the real control in context, with and without labels, in light and dark previews. Separate “What object is this?” from “Where would you go for this action?” If the object reads but the action does not, revisit the metaphor. For an unresolved choice show the actual-size alternatives with the same neighbours, give a recommendation and ask only about that choice. Distinguish your visual inspection from recognition confirmed by a person.

## Finish

For implementation, keep one canonical object and its fitted paths in the registry. Preserve saved names. Use the shared `Icon` renderer. Add useful search terms in [Icons](../../../src/app/workbench/icon-playground.tsx) and name independently editable parts in the [editor](../../../src/app/workbench/icon-editor.tsx) where helpful.

Check the intended sizes and editing behaviour with `node --test tests/icon-drawings.test.mjs tests/icon-editor.test.mjs` and follow [project verification](../../../AGENTS.md#verification). Summarise the cue retained, what changed and any remaining uncertainty. Keep one drawing's measurements local to its study.
