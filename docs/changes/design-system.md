# Design System

[All projects](../changelog.md#projects) · [Component guide](../design-system.md)

## 2026-12-23

### Added

- **Usage guidelines** Read the purpose under each component name, compare alternatives below its preview, record a suggestion in this browser and copy it for review. Agents can [read the same guidance](../design-system.md#choosing-components) from the private package, which also includes the React Kbd control. <!-- preview: usage-guide -->

## 2026-12-22

### Fixed

- **Keyboard focus** Click or drag a control without leaving a blue outline. Use Tab or the arrow keys to see where keyboard focus is. <!-- preview: keyboard-focus -->
- **Smoother sidebar resizing** The [Studio sidebar](../design-system.md#accordion-and-section-navigation) follows the pointer as you drag. Release to update the width in Properties or press Escape to keep the previous width. <!-- preview: resize -->

### Changed

- **A closer fit at small sizes** Compare all 72 drawings in Icons. Search for Taste, Graph or Grip to edit their parts. Small controls now use the [simpler drawings](../icon-library-plan.md#family-review) where available. <!-- preview: icon-family -->
- **Count and Tag** Preview raised counts and category labels in Displaying data. [Taste](workbench.md) uses both. Select icons now use 10, 12 and 14px and the tuner accepts 10px. <!-- preview: tag -->

## 2026-12-21

### Changed

- **Menu in the editor** The [Workbench slash menu](workbench.md) uses the shared Menu styles and keeps focus in the text while you filter commands. <!-- preview: slash -->
- **Quicker feedback on controls** Buttons press to 97% by default. Tabs and popups take 250ms to move into place. Menus and selects close in at most 150ms. Focus rings and tooltip dismissal are immediate. See [web motion](../design-system.md#web-motion). <!-- preview: press -->
- **Two sizes for tabs** Both tab styles now offer small and medium. Medium is the default. Workspace tabs start without icons. Medium line tabs use a 12px gap between tabs, a 4px extra line gap and the strong brand underline. <!-- preview: tabs -->
  - Line tabs highlight only the label and any icon on hover. The gap above the underline stays clear and clickable.
- **A new default avatar** The sidebar and its Studio preview use the avatar generator’s starter portrait by default. <!-- preview: avatar-grid -->

### Added

- **One theme for Workbench and ajinqya.com** Added a [shared web theme](../design-system.md#shared-web-theme) and propagation checks for Workbench and ajinqya.com. Grid steps remain available when a spacing role changes. <!-- preview: shared-theme -->

## 2026-12-20

### Added

- **Find a colour by name** Search the palette from a component, KBD or Typography. Each field suggests relevant colours first. Pin the Color Picker to compare light and dark previews. <!-- preview: swatches -->
  - Tune the [Color Picker](../design-system.md#workbench-color-picker) under Components → Form. Pin the menu to compare themes or use Live to test the popover.
  - Search the full semantic palette in [KBD](../design-system.md#workbench-keyboard-shortcuts) and Typography. Colors uses the same picker to search hues, ramp steps and preview levels.
  - Search all component colour tokens inline. Each field recommends its own family first.
- **Find your way around Studio** Search finds pages inside collapsed groups. Drag the sidebar to set its width and adjust how each level opens and closes. <!-- preview: navigation -->
  - Added Navigation item and Resize handle. Dragging the Studio column or a Section navigation preview updates the same width and copied settings. Existing page settings migrate to Navigation item.
  - Added independent disclosure icons, behavior and motion controls to both Accordion levels. The sidebar reveal supplies the default 250ms motion and 3px blur.
  - Added Accordion under Displaying data and Section navigation under Layout. Tune each heading level and the page rows independently. Studio reflects the draft and copies the selected component’s changes.
  - Applied text-sm medium to both Accordion levels with 4px vertical padding, a 24px category indent and a 12px guide inset. Category labels have independent left and right padding, both set to 0px. Accordion and property groups transition on open and close. Added an optional category guide and prevented rapid clicks from selecting navigation labels.
  - Widened Studio navigation from 176px to 263px with 18px side padding and an 8px page indent. The Accordion preview uses the same page rows as search results and the navigation tree. StudioLayout accepts a sidebarWidth in pixels. Section headings, categories and pages use the shared 10px size.
  - Find a foundation or component by name or related terms, including pages inside collapsed groups.
- **Pause a toast at any point** Drag the progress slider to inspect a notification before it disappears. Compare all three tones, try a second line and see how messages stack. <!-- preview: pause -->
  - Tune Toast left padding separately for messages with a leading icon (8px) and without one (12px).
  - Scrub pinned Toast progress in light and dark. All three tones share `bg-neutral-subtle`. Tune the colour and opacity without restarting the preview.
  - Preview all three Toast tones together. Compare one or two lines and adjust the detail gap, compact scaling and persistence. The dismiss button stays on the first line.
  - Added per-tone icons and colours, adjustable shadow, placement, motion and multiple-message previews to [Toast](../design-system.md#workbench-toasts). Compare Neutral, Success and Error. Tune the stack glide and the visible edge of compact cards.

### Changed

- **A smaller colour palette** Reduced the picker from 160 to [79 colours](../color-nomenclature.md#semantic-inventory). Inverted replaces Warning. Focus follows accent 60 and disabled controls share an overlay. <!-- preview: palette -->
  - Mapped `border-neutral-strong` to grey 90 so the selected tab underline stays visible at rest and while pressed.
  - Separated icon colours from labels, including dark Menu previews. Corrected the default slider, line indicators and focus bindings. Studio keeps explicit colour overrides.
- **Preview changes before copying them** Try different shortcuts, resize handles and control sizes in Studio. Copy just the changes in the current editor or include the full draft. <!-- preview: compare -->
  - Set Section navigation to 300px and page labels to text-sm regular. Resize handle starts with a 1px gradient. Compare line, grip, dots and gradient styles with separate rest, hover and drag colors in both themes.
  - All component editors generate numeric controls from their ranges. Button, Input, Menu and Select share text, height, spacing and icon fields. Menu and Select share surface and motion fields.
  - Tune KBD fill, border and text colors across standalone keys, Search, menus and tooltips in both themes. Keys default to square corners, a subtle neutral fill, a subtle border and text-subtle for the label. Choose Auto to adapt the text to the fill.
  - Preview Toast and KBD while editing their properties. Copy only changed settings for the active editor, shared settings or the full draft.
- **Clearer feedback while you edit** Scroll fades follow the content as a list changes. Moving the pointer over an active field leaves its background steady. <!-- preview: input -->
  - Limited Input hover feedback to resting fields and set Active shadow opacity to 20%. Composer keeps its resting colors during editing.
  - Added Scroll area under Layout. Workbench uses 32px fades at both edges and keeps the thumb in the component preview only. Input now uses a strong brand border when active, subtle neutral icons and an adjustable shadow with spread, blur and opacity.
  - Scroll area fades clipped edges as the list changes. The resize divider stays solid until hover or drag.
- **Shared defaults for type and motion** The compact type scale now runs from 10 to 16px. The design guide explains how apps inherit shared choices and where they can keep their own. <!-- preview: type -->
  - Revised [Studio navigation and scrolling](../../DESIGN.md) and recorded shared rules for type tokens, layout motion, resize handles, editing states and property coverage. The searchable colour picker also uses Scroll area.
  - Set the compact type scale to 10, 12, 14 and 16px. The larger steps are unchanged.
  - Recorded [rules 9–16](../../DESIGN.md#message-layout) for first-line alignment, colour search, motion, preview controls and decision exports. Extended browser checks for stack proportions, sticky actions and preview-only edits.
  - Defined the [per-app theme model](../design-system.md#per-app-themes), including how local choices survive upgrades and how to restore inheritance.
  - Recorded [eight design rules](../../DESIGN.md) and extended checks for square navigation, overlay scrolling and shared shortcut hints.

## 2026-12-19

### Changed

- **A steadier layout between editors** Studio uses line tabs and keeps the same content width as you switch editors. <!-- preview: layout -->
  - Changed Design System to use shared line tabs and a consistent editor width.

## 2026-12-16

### Added

- **Try four more controls in Studio** Explore Input, Tooltip, Slider and Menu. Compare input sizes and states in light and dark. <!-- preview: sliders -->
  - Added Input, Tooltip, Slider and Menu playgrounds. Compare input sizes and states in light and dark.

## 2026-12-14

### Added

- **Check sidebar contrast in both themes** Compare light and dark previews, check contrast and see the shared colours together. <!-- preview: contrast -->
  - Added light and dark sidebar previews, contrast checks and a colour wall for reviewing shared roles.
