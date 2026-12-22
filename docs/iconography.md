# Workbench iconography

Use [draw-workbench-icon](../.agents/skills/draw-workbench-icon/SKILL.md) for the drawing workflow and comparison tool. See the [family review](icon-library-plan.md#family-review) for the current drawings, size selection and exceptions.

Crisp with arcs is the working direction. The sidebar and shared controls use the same [editable drawings](../src/lib/icon-paths.json). Review and [edit paths](icon-library-plan.md#edit-a-drawing) in Workbench under Design System > Icons. The reference sheets below preserve earlier comparisons.

![Twelve sidebar icons and four new examples at 18px](icon-studies.svg)

Each named path in [the editable sheet](icon-studies.svg) uses local 18 × 18 coordinates. The translations only position the drawings on the sheet. Read the first row in sidebar order, beginning with the panel toggle.

The [Graphite sidebar](design-system.md#workbench-sidebar) now uses 14px leading icons. See the [Taste study](icon-library-plan.md#taste-at-14px) for a comparison at that size. The 18px guides below describe the earlier study.

## Draw a new icon

1. Name the visible object. Use `light-bulb` for Ideas and `flame` for Fire. Keep synonyms as search terms. Give the control its own accessible action label.
2. Pick the closest silhouette and a second reference with similar detail. Compare a calendar with the folded note for shape and the panel for density. Compare a minus with the arrow for the length of its main stroke.
3. Start with the smallest set of features that identifies the object. Home uses a continuous roof, walls and base without a door. Preserve the notch in a bookmark and the fold in a note.
4. Draw a 1px centered outline in currentColor. Use straight runs, rounded ends and circular arcs. Start with a 1.5px centerline radius on outer corners. Tighten small folds and points so their direction stays clear.
5. Keep structural edges continuous. A gap can separate a lens from its handle or turn the outline of a bulb into a filament. A viewfinder needs open corners. Reject gaps that change meaning, such as a break in a closed padlock.

## Fit the silhouette

Design at 20px first. Fit the drawing to the size used by the component. These guides describe outer painted bounds including the stroke. Center them on the artboard.

| Shape | 20px grid | 18px study | Example |
| --- | --- | --- | --- |
| Circle | Ø16 | Ø14 | Clock |
| Square | 14 × 14 | 12 × 12 | Folded note |
| Tall | 12 × 16 | 12 × 14 | Bookmark |
| Wide | 16 × 12 | 14 × 12 | Split panel |

At 18px, the tall and wide guides keep the short side of the existing sidebar studies. A peaked roof, an open frame or a diagonal can use more of the corners' empty space. Judge the main body first, then add projections such as a pencil tip or flagpole.

## Balance by comparison

View the candidate between its two references in the same color at actual size. Check visual size, density and center separately.

- **Looks large even when blurred slightly.** Bring the dominant contour inward. Shorten the ends of an open frame before moving its corner anchors.
- **Looks dark only at full detail.** Remove redundant marks or open up a junction. Try to leave at least 1px of clear space between unrelated strokes at 18px. Preserve meaningful detail. The swatches can lose their pivot dot and still read as a fan.
- **Looks small despite enough height.** Extend a defining line, widen a narrow body or give a round shape more reach. A minus needs a convincing span even with very little ink.
- **Leans to one side.** Compare the whitespace on opposing sides. Adjust the heavy part or counterbalance it with a projection. A flag's pole and a magnifier's handle naturally pull the ink centroid off center.

For a close call, compare two local edits with the original. Use the smallest change that works in both the expanded row and the rail. Save the correction in the drawing so consumers only choose the icon and its size.

### Evidence from the 18px study

The saved adjustments below are relative to the original study geometry. They describe the preferred direction and are specific to those paths. The fitted drawings use local edits.

| Saved adjustment | Objects | Drawing response |
| --- | --- | --- |
| +1px | Arrow up right | Extend the tail while keeping the head aligned |
| −0.5px | Frame plus, bookmark, pencil | Shorten arms, lift tips or trim the diagonal |
| −1px | Swatches | Narrow the fan and simplify the joint |
| 0px | House, folded note, flag, sliders, arrow out of door | Preserve the overall footprint |

Split panel and magnifying glass had no saved override. The next pass removed the door from the house. In the current reference, the lens has a 12px outer diameter, each swatch measures 5px between stroke centers, and the slider tracks sit 9px apart at y = 4.5 and 13.5.

Measure ink by rendering each path at 12× on transparency, summing alpha coverage from 0 to 1 and dividing by 144. The saved arrow had about 32px² of ink, the bookmark 46px² and the swatches 64px². Compare similar constructions. A single target would enlarge simple marks and crowd detailed ones. Check the actual raster separately because the same amount of ink can spread across different pixels.

## Test a close call

1. The author checks the full family at its intended sizes first. Verify the rendered SVG origin and viewBox, inspect 1× and 2× rasters, and fix layout errors before proposing changes to a path.
2. Compare one remaining difference at a time. Show two copies of the same control with the same neighbors, color, state and label. Use actual sizes in both themes. Hide measurements and randomize the sides. Ask a specific question, such as which plus looks clear and centered. Allow no preference.
3. Include one identical pair and one repeat with the sides reversed. Count neither as an extra vote. If a preference changes sides with the drawing, it is worth investigating. A conflicting repeat or a strong preference between identical copies calls for a second look at the setup.
4. Reveal the paths and pixel detail after judging the controls. Keep the current drawing on a tie. Verify an apparent exception at the same size in a second component before making a size-specific change. A single review is evidence for a design choice, not a general usability finding.

Use this comparison for disputed details. For a familiar construction, apply the established rule and check the result alongside its references. Test recognition separately by asking someone to find the intended action in an unlabeled row.

## Keep strokes clear

- Use a matching viewBox and rendered size. At 1× with an integer origin, center 1px vertical strokes on half-integer x coordinates and horizontal strokes on half-integer y coordinates. An edge centered at 3.5 covers 3 through 4. Curves and diagonals can use fractional coordinates and normal antialiasing.
- Preserve symmetry within a frame. The plus in `frame-plus` sits at (9, 9). Snapping it independently to (8.5, 8.5) shifted it toward the upper left. Accept softer edges at 1× and give each arm enough length to read clearly.
- Check the SVG origin in layout. Centering 18px in 39px leaves 10.5px per side. Use 11px and 10px in that slot or an even-width alignment box. Check the header as well as the rows.
- Adjust endpoints, angles, arc radii and spacing directly. Scaling an entire path by a fraction can move every edge off the grid even when the stroke stays 1px. Avoid global `crispEdges` for this family.
- Review at 100% in light and dark, expanded and collapsed, at 1× and 2×. Check a fractional zoom for disappearing gaps. Compare a selected row with resting neighbors. Keep the paths stable between states.

See MDN on [stroke placement](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Drawing_shapes) and [SVG shape rendering](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/shape-rendering).
