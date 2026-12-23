# Workbench design rules

These rules cover Workbench and its [Design Studio](docs/design-system.md#studio). Studio layout rules apply to the editor itself. Components on the canvas retain their own recipes.

## Surfaces

1. **Use zero corner radius for Studio navigation and structural controls.** Keep the sidebar, search field, page rows and group headers square so they share the same geometry.
   <!-- 2026-12-20: "0 corner radii. Even in the sidebar." -->
2. **Mark the current Studio page with a left edge and darker text.** Hover darkens the label only. Keep both backgrounds transparent to reduce visual noise. Preserve keyboard focus indicators.
   <!-- 2026-12-20: "just the left edge and the text color should do" -->

## Typography and spacing

3. **Use the shared text-sm token for Studio navigation.** Sections and categories use medium weight. Regular page labels, indentation and guide lines show the hierarchy while keeping the list compact. See [Accordion and section navigation](docs/design-system.md#accordion-and-section-navigation).
   <!-- 2026-12-20: Studio settings for Accordion and Navigation item use sm (12px). "the font is a little too big for my liking." -->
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
8. **Signal scrollable overflow with directional fades.** In Workbench, hide the thumb and fade only edges with clipped content. Grow each fade up to 32px and clear it at the boundary. Keep the thumb available in the [Scroll area specimen](docs/design-system.md#scroll-area). The fades show where more content is available.
   <!-- 2026-12-20: "our gradient fades do signify that things are scrollable." -->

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

## Shared component defaults

17. **Review the shared type scale before adding a size between tokens.** Use [typography tokens](docs/design-system.md#typography) in component recipes. Local midpoints such as `xs-sm` make the scale inconsistent.
    <!-- 2026-12-20: "we should think about if we need to change the base value in typography type scale." -->
18. **Keep resize handles quiet at rest.** Show a solid, subtle divider. Reveal the gradient only during hover and drag. Keep the drag target independent of line thickness so the handle is easy to grab without emphasising every panel boundary.
    <!-- 2026-12-20: "Only on hover and dragging should the gradient appear." -->
19. **Give active inputs precedence over hover.** Hover dims a resting single-line input. Once active, keep its fill steady while the pointer moves or presses so editing never dims the field. Preserve the keyboard focus ring. Keep the [composer](docs/design-system.md#workbench-composer) surface colours unchanged on focus.
    <!-- 2026-12-20: "after which hover doesn't change the color." "For the composer we don't need any color difference on focus." -->
20. **Expose configurable properties in every Studio component editor.** Use the [shared controls](src/app/workbench/component-fields.tsx) and collapsible groups for applicable typography, geometry, colours, behaviour and motion. Include each design setting in its component’s decision export so people can tune and copy changes without requesting extra controls.
    <!-- 2026-12-20: "most of the properties that are tweakable are already added" and "easy for me to tweak and copy decisions" -->

## Layout motion

21. **Animate layout changes by default.** When a sidebar collapses, an accordion opens or content enters and moves nearby elements, transition between the two layouts. This makes the change feel more tasteful and less jarring to the eye. Keep instant changes for deliberate exceptions, including reduced motion. See [sidebar motion](docs/design-system.md#workbench-sidebar) and [Accordion](docs/design-system.md#accordion-and-section-navigation).
   <!-- 2026-12-20: "majority of the time we are going to try to animate it if there is a layout shift" -->

Use the [Workbench sidebar reveal](docs/design-system.md#workbench-sidebar) as the starting point for new layout motion. Move the edge, padding and row backgrounds together over 250ms with `cubic-bezier(0.2, 0.7, 0.2, 1)`. Keep controls at their original size. Clip labels as space changes and fade them over 150ms with ease-out. Reveal incoming content from 6px below and clear a 3px blur over the same 250ms. Keep stationary content sharp. Reverse from the visible position when interrupted. Direct dragging follows the pointer. The sidebar switches instantly for keyboard activation and reduced motion. Adjust the defaults when an interaction needs different timing.
<!-- 2026-12-20: "That is exactly the kind of motion we want to aim for by default." "That also has a blur effect." -->

## Iconography

22. **Keep icons recognisable at the same level of detail as their neighbours.** Compare the smallest identifying features, visual weight and open spaces at the size people see. A detailed drawing can match its neighbours' ink and still look crowded. Check it without labels. Follow the [icon drawing workflow](.agents/skills/draw-workbench-icon/SKILL.md) and see the [Taste comparison](docs/icon-library-plan.md#taste-at-14px).
   <!-- 2026-12-22: "keep something distinguishable yet use the same amount of ink" and "D still reads as a tongue to me. Let's go ahead with D." -->

## Verification

[Studio browser checks](tests/studio-navigation.mjs) cover navigation, sticky actions, first-line alignment, colour search, pinned progress, stack movement, uniform scaling and mixed variants. [Design system tests](tests/design-system.test.mjs) cover shortcut reuse, token families, saved recipes and scoped payloads. Check that scrubbing alone leaves copied decisions unchanged. Check token use, editor coverage, resize states, clipped edges, Input hover precedence and interrupted layout transitions in the same suites. [Composer checks](tests/composer-flow.mjs) compare surface colours before and after focus. Review new uses of shared primitives in the diff.
