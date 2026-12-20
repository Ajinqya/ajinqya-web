# Workbench icon library plan

Start with a small shared vocabulary. Grow it one family at a time. A family is ready when its construction decisions carry over to the next drawing and its members work together in the product.

## Resume here

**Custom drawings are in use.** Review the 65 objects in Design System > Icons before growing the next batch. The app now uses the working variants, including the doorless house, cut paper corners, lower-right folder plus and two-sheet stack. Shipping a variant for review does not settle the open decisions below.

**Batch 04 is in review.** Compare [folder corners and paper folds](icon-organization-details.svg) at actual size. The open folder and two-layer stack stay as drawn. The 14px tag loses the eyelet. Batches 02 and 03 remain in review. Time and scheduling are next.

The longer spans, steeper diagonals and 2px dots are the agreed starting point. Keep the standalone plus centered provisionally. Use the [comparison method](iconography.md#test-a-close-call) if it needs another pass.

Before expanding the collection, review the two arrows, books, pause, speech bubble and trash can. Ajinkya adjusts existing drawings. The assistant studies the changes, documents confirmed rules and applies them when drawing and optically balancing new icons.

## Scope

- **Core** covers recurring controls across products. Draw these proactively.
- **Product** covers objects and actions needed by real screens. Start with Workbench's composer, entries, editor, buttons and tabs.
- **Signature** covers expressive subjects such as the flame, bulb, music and experiments. Explore these when the metaphor earns a distinctive treatment.

All three share the same outline language. Keep familiar symbols recognizable. Develop personality through proportions, corners, spacing and the way contours meet.

## First collection

Aim for roughly 60 to 80 useful drawings. Counts are estimates and include reusable studies. Count an object once across all sizes, aliases and contexts.

| Batch | Collection | Estimate | First decisions | Status |
| --- | --- | ---: | --- | --- |
| 01 | Essential symbols and controls | 10 | Span, intersections, bends, dots | Direction agreed |
| 02 | Arrows and navigation | 14 | Shaft and head proportions, direction, corners, turns | In review |
| 03 | Common actions | 12 | Copy, delete, share, upload, download, undo | In review |
| 04 | Files, folders and organization | 8 | Folds, stacks, tabs and archive shapes | In review |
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

### Agreed direction

- Start with a 14px painted span for plus and minus on the 20px grid. Give each diagonal of the x the same length as one arm-to-arm stroke of the plus. This keeps the x from dominating the row.
- Use 45° segments for the check, chevron and arrowhead. The chevron and arrowhead share a 0.75px arc at the tip. Carry that relationship into Batch 02.
- Prefer 2px dots in both directions. The 1.5px dots lose contrast in the 14px button.

### Open question

At 20px the standalone plus crosses at (10, 10). Compare this with the same path shifted 0.5px left and up so the horizontal arm aligns with the minus at y = 9.5. Check clarity and apparent centering together. Keep the plus inside the capture frame centered. The standalone test has no bearing on it.

The size trials keep a 1px outline and adjust the paths for each canvas. See [Nucleo on stroke scaling](https://nucleoapp.com/blog/post/how-to-resize-svg-icons) and [Lucide on visual weight](https://lucide.dev/contribute/icons/design-principles). The dimensions above are Workbench proposals.

TODO: Record which constructions survive review at 14, 16, 18 and 20px. Keep any small-size adjustments specific to the affected drawing.

## Batch 02

![Fourteen navigation drawings at 20, 18, 16 and 14px](icon-navigation.svg)

Open the [editable sheet](icon-navigation.svg) at 100% for actual size. Each path uses local coordinates, a 1px stroke and a size suffix. Translations place the drawings on the sheet. The 18px and 20px versions share a painted footprint to preserve the reach of the sidebar arrows.

- **Straight arrows.** Mirror the Batch 01 right arrow horizontally for the left arrow. Transpose the axes for the vertical pair. Both horizontal shafts share a row and both vertical shafts share a column. This prevents a one-pixel jump when direction changes.
- **Diagonals.** Keep the 18px sidebar up-right arrow, including its extended tail. Reflect both axes as needed. Fit the horizontal and vertical head segments to 8px at 18 and 20px, 6.5px at 16px and 5px at 14px. These lengths include the corner before rounding.
- **Chevrons.** Reflect or transpose the Batch 01 down chevron. Keep its 45° sides and 0.75px arc. Use a chevron for a compact choice or disclosure and a full arrow for a directed action.
- **Turns.** Use `arrow-turn-left` and `arrow-turn-right` for the drawings. Undo and Redo are use cases. The sheet shows the proposed broad bend with a 4px radius at 18 and 20px, 3px at 16px and 2px at 14px. The alternative uses a 1.5px radius at every size. Only the bend changes.

At 20px, the straight arrows cover about 28.7px², diagonals 30.1px², chevrons 16.0px² and broad turns 31.7px² using the [ink measurement](iconography.md#evidence-from-the-18px-study). The extra line in a turn accounts for its heavier appearance. Keep the chevrons light.

TODO: Confirm the bend in the 16px history controls and compare diagonal reach in the 20px position controls before adoption.

## Batch 03

![Twelve common actions shown at 20, 18, 16 and 14px](icon-actions.svg)

View the [editable sheet](icon-actions.svg) at 100%. The column labels describe what the controls do. Each path ID names the object and its local canvas size. These are proposed drawings.

| Action | Drawing | Construction |
| --- | --- | --- |
| Edit | `pencil` | Preserve the [sidebar pencil](icon-studies.svg) at 18px. Keep the writing line separate from the point. |
| Copy | `overlapping-squares` | Keep the front square closed. At 20px, offset it 4px down and right and leave 1px of visible space at both ends of the rear outline. |
| Paste | `clipboard` | Let the clip interrupt the top edge. Leave the board blank. |
| Delete | `trash-can` | Separate lid and tapered body by 1px. Keep the two inner lines at 18 and 20px and omit them at 14 and 16px. |
| Save for later | `bookmark` | Reuse the sidebar notch. Reserve this for saving a reference. Saving edits needs its own action label. |
| Pin | `pushpin` | Align the point with the center of the flared base on a 45° diagonal. |
| Link | `chain-link` | Two open loops and a short diagonal connect visually. Use for Copy link where the URL matters. |
| Share | `connected-circles` | Terminate each connector at the circle outline. Keep the three centers clear. |
| Upload, Download | `arrow-up-tray`, `arrow-down-tray` | Keep the tray fixed. Reverse only the arrow above it. Use the same 45° head and 0.75px tip radius as the [navigation family](icon-navigation.svg). |
| Undo, Redo | `arrow-turn-left`, `arrow-turn-right` | Reuse the broad turns from Batch 02 at all four sizes. |

### Review notes

The proposed Copy gap separates the layers at toolbar size. Compare it with a joined rear sheet. The lighter Delete combines a lifted lid with a shorter body and fewer interior details at small sizes. At 16px its [ink coverage](iconography.md#evidence-from-the-18px-study) drops from 55.1 to 41.3px², close to the clipboard at 44.4px². The three circles give Share a distinct silhouette next to Upload. The alternative, `arrow-out-of-square`, has a similar upward arrow to Upload.

TODO: Check Copy beside Paste at 14px, Delete at 16px in the attachment row, and Share beside Upload before adopting the proposals.

## Batch 04

![Eight file and organization drawings at 20, 18, 16 and 14px](icon-organization.svg)

View the [family sheet](icon-organization.svg) at 100%. Each drawing has a 1px outline and a path fitted to its canvas. The sheet keeps the original folds and centered plus for reference. The 18px note and folder reuse the [sidebar drawings](icon-studies.svg).

| Drawing | Proposed construction |
| --- | --- |
| `file`, `folded-note` | At 20px the file is 12 × 16px with a 4px cut at the upper right. The note is 14 × 14px with a lower-right cut and one line of writing. Compare both without the inner fold. |
| `folder`, `open-folder` | Give the closed folder a 16 × 12px footprint at 20px. Keep the raised tab visible when open and tilt the front panel forward. Reserve the open folder for the current or expanded directory. |
| `folder-plus` | Open the lower-right corner for the plus. Keep the tab and upper edge of the closed folder intact. Use for New folder. |
| `stacked-sheets` | Use a closed top sheet and one parallel lower edge for Collections. Keep the sheets vertically aligned so the silhouette stays distinct from the offset squares used for Copy. |
| `tag` | Omit the eyelet at 14px. Keep the outer contour intact. Retain the eyelet at 16, 18 and 20px. |
| `archive-box` | Use an overhanging lid and a short handle. Limit the lid to 14px wide at 20px to balance the extra horizontal strokes against the wider folder. |

### Review notes

![Folder plus positions, file and note corners, and the small tag](icon-organization-details.svg)

The [detail sheet](icon-organization-details.svg) compares the following choices. The open folder and two-layer stack received positive feedback and remain unchanged.

- **New folder.** The centered plus felt crowded. At 14px the nearest gap between painted edges grows from 0.75px in the center to about 1.7px in the lower-right opening. The upper-right version leaves less of the tab at small sizes. Prefer the lower right for review.
- **File and Note.** Fold retains the small triangle. Cut removes the inner strokes and keeps the diagonal. Round removes the diagonal too. Prefer Cut for both objects so the corner position still distinguishes them in the collapsed sidebar.
- **Tag.** Removing the eyelet at 14px reduces [ink coverage](iconography.md#evidence-from-the-18px-study) from 34.1 to 27.9px². Use the same outer shape in a tag label and on its own.

TODO: Confirm the corner placement for New folder and the treatment of File and Note before adopting these drawings.

## Library tooling

The [typed registry](../src/lib/icon-drawings.ts) reads each 20px master and fitted paths from [icon-paths.json](../src/lib/icon-paths.json). The shared renderer keeps a 1px non-scaling stroke. Existing button and sidebar names are aliases, so saved choices still refer to the same objects. A speech bubble identifies chat sources alongside their text labels. It is not a brand mark.

In Design System > Icons, search by object or use. Compare actual sizes in both modes. Select a drawing, explain the issue and choose Add note. Each note records the object, size, preview mode and date. Select its size and mode to restore the preview. Resolve or reopen individual notes. Filter by open notes before another drawing pass.

Notes are local to this browser and origin. Export notes downloads the full history, including resolved notes, as JSON. Keep the export before clearing browser data. Do not put feedback into the user's capture stream or send it to an external service.

## Edit a drawing

Run `npm run dev` and open [Icons in the local demo](http://localhost:3000/workbench/demo?section=icons#design-system). Choose the target size before opening Edit paths. The 20px master feeds sizes without their own drawing. Applying at a smaller size creates or updates just that fit.

1. Pick a path by its outline or name. Shift-click or use Multi to select several. Arrow groups the head and shaft without the tray or door. Hide omits selected paths from the result. Restore them before applying if needed.
2. Drag or nudge with the arrow keys. Step starts at 0.25px. Shift moves 1px. Snap rounds drag distances to the chosen grid interval. Grid visibility and centre guides are independent.
3. Enter X, Y, width or height and press Enter. Bounds measure the centreline of the selection. Choose which of nine anchor points stays fixed while resizing. Start from scales another size into the target canvas. Undo, redo and reset work within the current edit.
4. Compare before and after at actual sizes in both themes. Check the silhouette, detail and ink next to related drawings. A mathematically centred 1px line may soften at 1×.
5. Write the reason and choose Apply to library. This writes local source data and appends a record to `docs/icon-adjustments.jsonl` with the size, original, reference, transforms, result and reason. The file starts with the first applied edit. Nothing is committed or published. Browser feedback stays separate.

## Learn from corrections

Review the adjustment log before the next drawing pass. Describe the relationship that changed, the affected sizes and any exceptions. Check the same relationship on a second icon and in context at actual size in both themes. Record confirmed guidance in [iconography](iconography.md) and keep unresolved cases here. Avoid generalising a single numeric offset to every drawing.

For new artwork, begin each independently adjustable contour with an absolute `M`. Write one explicit command per segment. Use lines, quadratic or cubic curves, axis-aligned elliptical arcs and closed paths as supported by the [transform code](../src/lib/icon-transforms.ts). Run the editor tests before adding a new command form.
