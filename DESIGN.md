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

## Message layout

9. **Keep compact notifications and banners aligned on the first line.** Centre the leading icon and dismiss action on the first line of the title. Let descriptions grow downward so adding or wrapping text preserves the top and end padding. See [Toast](docs/design-system.md#workbench-toasts).
   <!-- 2026-12-20: "the icon, the title and the cross button is in the same line. Doesn't matter if it's one line or two lines." -->

## Colour

10. **Make component colour pickers searchable.** Offer all semantic colour tokens through [ColorPicker](src/app/workbench/color-picker.tsx) with inline search. Show the matching family first, such as `text-`, `icon-`, `border-` or `bg-`. Recommendations speed up common choices while keeping other families available for experiments.
    <!-- 2026-12-20: "we need to show all tokens. and also have an inline search." -->

## Motion

11. **Let people scrub time-based Studio previews.** When an animation has a progress value, provide a pinned state with a 0–100% control. Hold the chosen point during edits so people can compare colours and opacity without replaying the animation.
    <!-- 2026-12-20: "a slider in the pinned state to control the progress of the overlay so I can tweak the colors and opacity without having to replay the toast every time" -->
12. **Glide existing items into place when a stack changes.** When an item arrives or leaves, move its neighbours smoothly from their current positions so they never jump. Respect reduced motion and explicit motion-off settings.
    <!-- 2026-12-20: "the existing toasts don't glide smoothly when other toasts come in." -->
13. **Preserve proportions when expanding layers.** Translate each layer along the stack axis first, then scale both axes together to 100%. This makes the layer appear to come forward without stretching or folding.
    <!-- 2026-12-20: "translating in y and scaling to 100%" and "coming forward." -->

## Studio previews and controls

14. **Keep tuning controls and primary actions in reach.** In [desktop Studio](docs/design-system.md#studio), keep the properties column visible while the preview scrolls. Pin primary actions such as Copy decisions to its footer so they stay available when the controls scroll.
    <!-- 2026-12-20: "that right column can be sticky" and "decision copy can be a sticky button in the tune column on the right." -->
15. **Show variants together in multi-instance previews.** Include one of each meaningful variant before repeating any. This lets people judge how the variants look together, as in Show 3 toasts with Error, Success and Neutral.
    <!-- 2026-12-20: "show one of each type so I can see how they look together" -->
16. **Keep preview state separate from design decisions.** Exclude temporary controls such as playback position from saved recipes and [decision exports](src/lib/studio-decisions.ts), including full exports. Keep product settings such as duration and opacity so the output describes what ships.
    <!-- 2026-12-20: "So we only process what has changed" and "I agree with the reasons for 2 and 8 as well." -->

## Verification

[Studio browser checks](tests/studio-navigation.mjs) cover navigation, sticky actions, first-line alignment, colour search, pinned progress, stack movement, uniform scaling and mixed variants. [Design system tests](tests/design-system.test.mjs) cover shortcut reuse, token families, saved recipes and scoped payloads. Check that scrubbing alone leaves copied decisions unchanged. Review new uses of shared primitives in the diff.
