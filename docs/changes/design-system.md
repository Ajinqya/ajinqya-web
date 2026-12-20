# Design System

[All projects](../changelog.md#projects) · [Component guide](../design-system.md)

## 2026-12-20

- Search the full semantic palette in [KBD](../design-system.md#workbench-keyboard-shortcuts) and Typography. Colors uses the same picker to search hues, ramp steps and preview levels.

- Recorded [rules 9–16](../../DESIGN.md#message-layout) for first-line alignment, colour search, motion, preview controls and decision exports. Extended browser checks for stack proportions, sticky actions and preview-only edits.
- Tune Toast left padding separately for messages with a leading icon (8px) and without one (12px).
- Search all component colour tokens inline. Each field recommends its own family first.
- Scrub pinned Toast progress in light and dark. All three tones share `bg-neutral-subtle`. Tune the colour and opacity without restarting the preview.
- Preview all three Toast tones together. Compare one or two lines and adjust the detail gap, compact scaling and persistence. The dismiss button stays on the first line.
- Added per-tone icons and colours, adjustable shadow, placement, motion and multiple-message previews to [Toast](../design-system.md#workbench-toasts). Compare Neutral, Success and Error. Tune the stack glide and the visible edge of compact cards.
- Tune KBD fill, border and text colors across standalone keys, Search, menus and tooltips in both themes. Keys default to square corners, a subtle neutral fill, a subtle border and text-subtle for the label. Choose Auto to adapt the text to the fill.

- Defined the [per-app theme model](../design-system.md#per-app-themes), including how local choices survive upgrades and how to restore inheritance.
- Recorded [eight design rules](../../DESIGN.md) and extended checks for square navigation, overlay scrolling and shared shortcut hints.

- Find a foundation or component by name or related terms, including pages inside collapsed groups.
- Preview Toast and KBD while editing their properties. Copy only changed settings for the active editor, shared settings or the full draft.
