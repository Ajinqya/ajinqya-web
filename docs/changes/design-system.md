# Design System

[All projects](../changelog.md#projects) · [Component guide](../design-system.md)

## 2026-12-20

- Limited Input hover feedback to resting fields and set Active shadow opacity to 20%. Composer keeps its resting colors during editing.

- Added Scroll area under Layout. Workbench uses 32px fades at both edges and keeps the thumb in the component preview only. Input now uses a strong brand border when active, subtle neutral icons and an adjustable shadow with spread, blur and opacity.

- Scroll area fades clipped edges as the list changes. The resize divider stays solid until hover or drag.

- Set Section navigation to 300px and page labels to text-sm regular. Resize handle starts with a 1px gradient. Compare line, grip, dots and gradient styles with separate rest, hover and drag colors in both themes.
- Added Navigation item and Resize handle. Dragging the Studio column or a Section navigation preview updates the same width and copied settings. Existing page settings migrate to Navigation item.
- Added independent disclosure icons, behavior and motion controls to both Accordion levels. The sidebar reveal supplies the default 250ms motion and 3px blur.
- Set the compact type scale to 10, 12, 14 and 16px. The larger steps are unchanged.
- Added Accordion under Displaying data and Section navigation under Layout. Tune each heading level and the page rows independently. Studio reflects the draft and copies the selected component’s changes.
- All component editors generate numeric controls from their ranges. Button, Input, Menu and Select share text, height, spacing and icon fields. Menu and Select share surface and motion fields.
- Applied text-sm medium to both Accordion levels with 4px vertical padding, a 24px category indent and a 12px guide inset. Category labels have independent left and right padding, both set to 0px. Accordion and property groups transition on open and close. Added an optional category guide and prevented rapid clicks from selecting navigation labels.
- Widened Studio navigation from 176px to 263px with 18px side padding and an 8px page indent. The Accordion preview uses the same page rows as search results and the navigation tree. StudioLayout accepts a sidebarWidth in pixels. Section headings, categories and pages use the shared 10px size.

- Tune KBD fill, border and text colors across standalone keys, Search, menus and tooltips in both themes. Keys default to square corners, a subtle neutral fill, a subtle border and text-subtle for the label. Choose Auto to adapt the text to the fill.

- Defined the [per-app theme model](../design-system.md#per-app-themes), including how local choices survive upgrades and how to restore inheritance.
- Recorded [eight design rules](../../DESIGN.md) and extended checks for square navigation, overlay scrolling and shared shortcut hints.

- Find a foundation or component by name or related terms, including pages inside collapsed groups.
- Preview Toast and KBD while editing their properties. Copy only changed settings for the active editor, shared settings or the full draft.
