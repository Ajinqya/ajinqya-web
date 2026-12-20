# Workbench design rules

These rules cover Workbench and its [Design Studio](docs/design-system.md#studio). Studio layout rules apply to the editor itself. Components on the canvas retain their own recipes.

## Surfaces

1. **Use zero corner radius for Studio navigation and structural controls.** Keep the sidebar, search field, page rows and group headers square so they share the same geometry.
   <!-- 2026-12-20: "0 corner radii. Even in the sidebar." -->
2. **Mark the current Studio page with a left edge and darker text.** Hover darkens the label only. Keep both backgrounds transparent to reduce visual noise. Preserve keyboard focus indicators.
   <!-- 2026-12-20: "just the left edge and the text color should do" -->

## Typography and spacing

3. **Step down one type size per level of Studio navigation.** Use text-md for section headings, text-sm for categories and text-xs for page labels. The size change makes the hierarchy visible.
   <!-- 2026-12-20: "as we enter one level the font size should be smaller" -->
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

## Verification

[Studio browser checks](tests/studio-navigation.mjs) cover navigation geometry, states, headings and copy defaults. [Design system tests](tests/design-system.test.mjs) cover shortcut reuse and scoped payloads. Review new uses of other shared primitives in the diff.
