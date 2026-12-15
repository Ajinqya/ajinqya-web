# Workbench icon library plan

Start with a small shared vocabulary. Grow it one family at a time. A family is ready when its construction decisions carry over to the next drawing and its members work together in the product.

## Resume here

**Batch 01 is in review.** Compare the [essential symbols](icon-essentials.svg) with the [sidebar studies](icon-studies.svg) using the [drawing guidelines](iconography.md). Preserve the recent corrections to the capture frame, search lens, swatches and sliders.

Next, settle the span of simple marks, the proportions of directional marks and the size of ellipsis dots. Record the choices and exceptions here before extending the arrow and chevron family in Batch 02. The current drawings are studies. The application still uses its existing icons.

## Scope

- **Core** covers recurring controls across products. Draw these proactively.
- **Product** covers objects and actions needed by real screens. Start with Workbench's composer, entries, editor, buttons and tabs.
- **Signature** covers expressive subjects such as the flame, bulb, music and experiments. Explore these when the metaphor earns a distinctive treatment.

All three share the same outline language. Keep familiar symbols recognizable. Develop personality through proportions, corners, spacing and the way contours meet.

## First collection

Aim for roughly 60 to 80 useful drawings. Counts are estimates and include reusable studies. Count an object once across all sizes, aliases and contexts.

| Batch | Collection | Estimate | First decisions | Status |
| --- | --- | ---: | --- | --- |
| 01 | Essential symbols and controls | 10 | Span, intersections, bends, dots | In review |
| 02 | Arrows and navigation | 14 | Shaft and head proportions, direction, corners, turns | Planned |
| 03 | Common actions | 12 | Copy, delete, share, upload, download, undo | Planned |
| 04 | Files, folders and organization | 8 | Folds, stacks, tabs and archive shapes | Planned |
| 05 | Time and scheduling | 6 | Dials, hands, calendar grids and reminders | Planned |
| 06 | Communication and media | 8 | Paperclip, microphone, envelope, playback controls | Planned |
| 07 | Status and feedback | 6 | Enclosures, interior marks and small-size legibility | Planned |
| 08 | Appearance and system | 8 | Themes, panels, devices, sliders and swatches | Planned |

Reuse the right arrow and down chevron from Batch 01 in Batch 02. Study modifiers such as plus, check, cross, lock and slash alongside the first objects that need them. Keep their attachment, clearance and relative size consistent.

## How to grow a family

1. Inventory real uses and search existing drawings by object and synonyms. Record the control's meaning separately.
2. Study how established libraries solve the same drawing problem. Compare proportions and construction, then draw original geometry.
3. Explore two or three alternatives for the decisions that will repeat. Keep the other properties steady.
4. Fit the 20px master to the actual component sizes. The author handles optical corrections using two comparable references. Review family decisions and exceptions together.
5. Check actual size in light and dark, both alone and with labels. Inspect 1× and 2× pixels, keyboard focus and the relevant interaction states before adoption. Confirm the action still reads without a label.
6. Record the accepted construction, contexts, exceptions and editable paths. Adopt a family only after review, preserve saved selections and retire equivalent temporary artwork as consumers move over.

## Batch 01

| Group | Canonical names | First comparison |
| --- | --- | --- |
| Simple marks | `plus`, `minus`, `x`, `equal` | Compact and longer strokes. Judge the x by its diagonal reach. |
| Directional marks | `check`, `chevron-down`, `arrow-right`, `slash` | Compare steeper and shallower diagonals with similar overall width. |
| Dots | `ellipsis`, `ellipsis-vertical` | Compare 1.5px and 2px dots at the same pitch. |

The first row in the study sheet is the working proposal. The second row contains alternatives. The 20px paths use local coordinates. Group translations only arrange the sheet.

### First review

- Start with a 14px painted span for plus and minus on the 20px grid. Give each diagonal of the x the same length as one arm-to-arm stroke of the plus. This keeps the x from dominating the row.
- Try 45° segments for the check, chevron and arrowhead. The chevron and arrowhead share a 0.75px arc at the tip. Carry that relationship into Batch 02 if it survives review.
- Prefer 2px dots in both directions. The 1.5px dots lose contrast in the 14px button.
- Revisit the standalone plus at 1×. Its strokes cross at (10, 10) and look softer than the minus at y = 9.5. Check a snapped version in the button before deciding whether the half-pixel shift is worth it. Keep the framed plus centered.

The size trials keep a 1px outline and adjust the paths for each canvas. See [Nucleo on stroke scaling](https://nucleoapp.com/blog/post/how-to-resize-svg-icons) and [Lucide on visual weight](https://lucide.dev/contribute/icons/design-principles). The dimensions above are Workbench proposals.

TODO: Record which constructions survive review at 14, 16, 18 and 20px. Keep any small-size adjustments specific to the affected drawing.

## Library tooling

Keep one editable source for each object and its size-specific paths. When the first family is adopted, connect those sources to a typed registry with stable object names, aliases and usage notes. Preserve existing picker values through explicit name mappings. For example, the picker can find `x` through “close” while the button supplies the accessible name “Close preview”.

Build on the existing Icons reference and picker as the collection grows. Prioritize object and synonym search, family browsing, actual-size comparison and component previews. Add keyline inspection, editable source, export and construction notes when authors need them. Motion and filled variants remain open.
