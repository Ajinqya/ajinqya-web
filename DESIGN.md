# Workbench design rules

These rules cover Workbench and its [Design Studio](docs/design-system.md#studio). Studio layout rules apply to the editor itself. Components on the canvas retain their own recipes.

## Surfaces

1. **Use zero corner radius for Studio navigation and structural controls.** Keep the sidebar, search field, page rows and group headers square so they share the same geometry.
   <!-- 2026-12-20: "0 corner radii. Even in the sidebar." -->
2. **Mark the current Studio page with a left edge and darker text.** Hover darkens the label only. Keep both backgrounds transparent to reduce visual noise. Preserve keyboard focus indicators.
   <!-- 2026-12-20: "just the left edge and the text color should do" -->

## Typography and spacing

3. **Use the shared text-sm token for Studio navigation.** Sections and categories use medium weight. Regular page labels, indentation and guide lines show the hierarchy. See [Accordion and section navigation](docs/design-system.md#accordion-and-section-navigation).
   <!-- 2026-12-20: Studio settings for Accordion and Navigation item use sm (12px). -->
4. **Keep the active edge one text line high.** Separate adjacent labels with space around that line and leave the full row clickable. The shorter indicator keeps the list easy to scan without crowding the labels.
   <!-- 2026-12-20: "reduce the vertical padding of each page that can be selected and increase the gap" -->

## Copy

5. **Name the purpose of an adjacent editor panel instead of repeating the selected component.** Use “Tune properties” in Studio. The navigation and preview already identify the component.
   <!-- 2026-12-20: "We don't need to write it on top of the tuning column." -->

## Interaction

6. **Reuse the shared Workbench primitive wherever a UI pattern recurs.** Render shortcut hints in Search, tooltips and menu actions with [Kbd](src/app/workbench/controls.tsx). Keep contextual colour bindings local so a single change to the shortcut recipe reaches all three.
   <!-- 2026-12-20: "Our tooltips and context menus can reuse the KBD component." -->
7. **Default Studio decision exports to the active editor with Changes only checked.** Make wider scopes and full exports explicit choices. This keeps pasted decisions small and limits review to what changed.
   <!-- 2026-12-20: "So we only process what has changed" -->
8. **Float a square scrollbar over Studio's internal navigation.** The thumb has zero radius and takes no space from the list. This keeps label positions stable and reduces distraction.
   <!-- 2026-12-20: "0 corner radii floating scrollbar" -->

## Motion

9. **Animate layout changes by default.** When a sidebar collapses, an accordion opens or content enters and moves nearby elements, transition between the two layouts. This makes the change feel more tasteful and less jarring to the eye. Keep instant changes for deliberate exceptions, including reduced motion. See [sidebar motion](docs/design-system.md#workbench-sidebar) and [Accordion](docs/design-system.md#accordion-and-section-navigation).
   <!-- 2026-12-20: "majority of the time we are going to try to animate it if there is a layout shift" -->

Use the [Workbench sidebar reveal](docs/design-system.md#workbench-sidebar) as the starting point for new layout motion. Move the edge, padding and row backgrounds together over 250ms with `cubic-bezier(0.2, 0.7, 0.2, 1)`. Keep controls at their original size. Clip labels as space changes and fade them over 150ms with ease-out. Reveal incoming content from 6px below and clear a 3px blur over the same 250ms. Keep stationary content sharp. Reverse from the visible position when interrupted. Direct dragging follows the pointer. The sidebar switches instantly for keyboard activation and reduced motion. Adjust the defaults when an interaction needs different timing.
<!-- 2026-12-20: "That is exactly the kind of motion we want to aim for by default." "That also has a blur effect." -->

## Verification

[Studio browser checks](tests/studio-navigation.mjs) cover navigation geometry, states, headings, copy defaults and Accordion motion with and without reduced motion. [Design system tests](tests/design-system.test.mjs) cover shortcut reuse and scoped payloads. Review new uses of other shared primitives in the diff.
