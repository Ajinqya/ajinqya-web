# Design System

## Choosing components

Read the description below each component heading. Open the shared **Usage guidelines** accordion below the specimen for details. Compare its purpose, alternative and example before choosing a variant. **Suggest a change** saves a note locally on this browser for that component. Clear the field to remove it. **Copy guide and note** includes the proposed change for review. Notes never change shared guidance automatically.

Agents can run `npm run guide -- Select` or search with `npm run guide -- shortcut`. Follow the [selection and verification steps](../packages/design/README.md). Studio and the command share [one source](../packages/design/usage.json). Drafts are proposals. After review, update the record and its example, document the reason and run the design system tests. Mark a whole guide Documented only when all its recommendations have been reviewed.

The first private package includes guidance and the React Kbd primitive. Search, Tooltip and Menu still import it through controls.tsx. Standalone CSS fallback dimensions are checked against Studio. The full typed token API and native controls are still pending.

## Reference labels and layout

Use Count inside a label for a superscript quantity, including zero. Keep dates, values and measurements on the baseline. Tag is a compact, non-interactive category label. Both have specimens in Displaying data. Select accepts option counts separately from typeahead text. Its small, medium and large icons measure 10, 12 and 14px.

Masonry lays out direct children in reading order and measures again when the available width or a card changes.

## Focus

Clicking, tapping or dragging a web control keeps focus available without drawing a keyboard ring. This includes controls that move focus into another field or dialog. Typing in a clicked field keeps its active border and shadow. Tab, Shift+Tab and keyboard navigation show focus again. Studio’s explicit Focus previews still show the ring.

## Web motion

The [shared web theme](../src/lib/workbench-foundations.ts) uses interaction timings adapted from [Transitions DS](https://transitions.dev/skill-detail.html?skill=design-system). Link underlines take 120ms to appear and 200ms to settle back. Button presses take up to 80ms and release over the configured duration. Focus rings appear immediately.

Menu and Select use the configured duration to open. Closing takes 60% of that time, capped at 150ms. Setting the duration to zero skips both. Reduced motion skips spatial feedback. Sidebar and Accordion retain their layout timing.

## Distribution

Workbench web and [Voice for Mac](../mac/Voice/README.md) live in this repository so changes to shared foundations can be checked in both products. Voice [exports the shared recipes](../mac/Voice/export.mjs) for its native controls.

### Per-app themes

Workbench supplies the base. Each app owns a theme containing only its explicit overrides. Resolve the theme before deriving component styles and platform exports so every control using the same role receives the same value. Store reviewed overrides with the app. Studio drafts stay local until applied.

For example, Guitar Tuner could set its brand colour, font family and control radius. It would still inherit Workbench spacing and type sizes. Its browser and embedded Mac versions should use the same tuner theme without changing the surrounding Voice window or Workbench.

| Action | Expected result |
| --- | --- |
| Upgrade the shared base | Inherited values follow the upgrade. Explicit overrides stay fixed, even when set to zero or equal to a previous default. |
| Reset one property | Remove its override so the property follows the current base and future updates. |
| Edit another app | Its changes stay scoped to that app, including when both previews are open together. |

During the second-app pilot, verify these cases and compare a saved theme with its reloaded result. This is the intended distribution model. The current Studio saves drafts and does not install themes into other apps.

### Proposed rollout

[Visual roadmap](workbench-roadmap.html) · [Design System changes](changes/design-system.md)

Keep reviewed, version-controlled foundations and component recipes authoritative. Studio previews edits locally. A copied decision becomes a product default only after review, a code change and verification. Preserve saved draft compatibility and existing exports during extraction.

| Phase | Deliverable | Ready to advance when |
| --- | --- | --- |
| 1. Trace KBD | Document the recipe, rendered keys, CSS and call sites in Search, Tooltip and Menu. Capture default and overridden specimens. | Studio and all three uses agree on shared properties and retain their local colour bindings. |
| 2. Extract locally | Pilot a framework-independent tokens package with CSS variables and a typed recipe API. Move KBD into a small React UI package importing those tokens. Keep existing import paths as temporary re-exports. | A clean second React app installs packed artifacts without Workbench routes, account code, path aliases or global shell styles. |
| 3. Exercise updates | Change one KBD value in the shared recipe, rebuild and compare both apps. Try Toast next, including dismissal and timing. | Both consumers pass visual and interaction checks. A previous package version restores the old result. |
| 4. Extend to other platforms | Point the existing [Voice exporter](../mac/Voice/export.mjs) at the same portable recipes. Test the same bundled React control in the browser tuner and the [Mac tuner window](../mac/Voice/TunerWindow.swift). | Native export parity and Mac checks pass. Both tuners still work offline and receive microphone input through their existing paths. |
| 5. Distribute | If a second project needs local source, pilot a [shadcn registry](https://ui.shadcn.com/docs/registry) for compositions that import the shared packages. | Installation and an upgrade preserve a deliberate local edit. Document ownership before choosing a publishing host. |

### Which UI can run where

- **Browser and Mac tuner** share [one web app](../public/tuner/index.html). The [Mac build](../mac/Voice/build.sh) copies the web assets into Voice, which loads them in a local WebKit view. A React control can mount in one part of this page. Bundle React and the control locally, include assets in offline caching and the Mac bundle, and preserve the native audio bridge. CSS alone is sufficient for shared styling.
- **Native Voice screens** use AppKit and SwiftUI. Use exported recipe values with native controls. Embedding a web view is an option for a self-contained React panel. Evaluate keyboard focus, accessibility and the cost of the bridge before choosing it for native interactions.

### How updates travel

- **Inside the repository** workspace consumers import the same implementation. Rebuild affected apps when a shared dependency changes. Regenerate native assets and check the diff as part of the build.
- **Separate repositories** pin versioned packages. On release, propose automated dependency updates with a change summary and previews. Run consumer checks before merging and redeploying. Record breaking changes with a migration and retain a known working version for rollback.
- **Copied compositions** belong to the consuming project. Offer an explicit diff for template updates. Keep fixes that must propagate in the imported package. Avoid silently overwriting local changes.
- **Release gate** compare token outputs, keyboard and screen-reader behaviour, light and isolated dark specimens, narrow layouts and all affected consumer builds. Record the shared version once and note product impact in each affected history.

Package names, release automation and hosting remain open until the second-app pilot. No package or registry has been published.

## Shared web theme

[Workbench and ajinqya.com](../src/lib/product-theme.ts) resolve the same reviewed [direction](../src/lib/design-studio.ts). Update shared values there or in the [component foundations](../src/lib/workbench-foundations.ts). Rebuild both routes and verify the result. Changes to a Studio draft stay in the editor or an explicit workspace preview.

Workbench uses the light mapping. The public homepage takes its canvas, text, links and separators from the active neutral ramp in a dark order. Its reading width, column widths, responsive breakpoint and greeting sequence belong to the page. Type steps, spacing, interaction timing and the font family come from the shared direction. The public page only receives the variables it needs for these foundations. Legacy lab styles remain available outside the two product scopes.

Use the semantic spacing role when the intent matches, such as the gap between items. Use grid steps for fixed internal spacing. An explicit zero survives resolution. [Consumer checks](../tests/design-system.test.mjs) vary the neutral ramp, family, type size, spacing and corner settings and check that the site keeps its dark mapping.

## Workbench runtime

[Graphite light](../src/lib/design-studio.ts) is the single active direction for Workbench on the web, including sign-in and the demo. The workspace and Design System start from the same [colour decisions](../src/lib/studio-colors.ts), [type scale and component recipes](../src/lib/workbench-foundations.ts). Editing a study does not silently change the workspace. Voice uses its own platform export. The public homepage uses the [shared web theme](#shared-web-theme).

- Keep one control for each decision. Foundations and Components share a square-cornered sidebar. Each group expands independently. On narrow screens, open the same navigation above the editor. Changing editors preserves the draft.
- Workspace, entry preview and composer use grey-0, the sidebar uses grey-10 and the segmented track uses grey-20. The [colour vocabulary](color-nomenclature.md) distinguishes shared semantic roles from consumer assignments. Focus uses accent step 60 independently of text. The main action stays neutral and inverted.
- Hover composites over the current fill. Selected tabs and sidebar destinations keep their resting appearance on hover. Press reuses the hover colour. Disabled controls ignore hover and use a shared overlay. Keyboard focus remains independent. See [interaction rules](color-nomenclature.md#interaction-study).
- Contrast warnings are advisory during visual review. Check text at 4.5:1 and focus and active icons at 3:1. A 1.01:1 check catches disappearing lines and fills. These checks do not certify accessibility. Never adjust reviewed colours automatically.
- There is no active theme library, Appearance picker or development inspector. Old theme and foundation keys are neither applied nor erased. Dark specimens are isolated checks, not a second product theme.

### Sounds

Choose an interaction in Sounds. Each play button previews one Ruido cue in Glass, Wood or Synth at the selected emphasis. Apply sound saves that choice for the interaction. Mute interaction and Reset take effect immediately. Reset restores the original choice for that interaction. Changing interactions discards an unapplied preview.

Account and Sounds share the UI sounds switch. Previews work with the switch off. Dictation silences both previews and interaction sounds. The switch and assignments are local to this browser, separate from Studio versions and Voice for Mac. New assignments default to off except for the existing navigation, save and enable cues.

### Studio

The left column groups Foundations and Components. Sections, categories and pages use text-sm (12px). Both headings use medium weight and pages use regular weight. The navigation, preview and properties scroll independently. Hide Properties for a wider preview. Below 1200px, the same controls open in a drawer. Escape closes it and returns focus to Properties.

Search above Foundations finds pages by name, group or related terms, even in collapsed groups. Enter opens the first match. Escape clears the search. [Scroll area](#scroll-area) uses edge fades to signal overflow. Workbench hides the scrollbar even during hover and scrolling.

When a list clips content, fade only the edge with more to scroll. Grow the fade with the hidden distance up to 32px or a quarter of the viewport, whichever is smaller. Clear it at the boundary and recheck after search, disclosure or resizing. Keep fixed controls outside the fade. Leave room for the selected row to stay legible.

Copy decisions stays at the foot of Properties. It defaults to the active component or foundation with Changes only checked. Global covers shared settings such as typography, colours, spacing, corners and control heights. All includes components too. Composer includes its shared padding and radius. Tabs includes both styles.

Changes are relative to the applied Workbench defaults. Copying leaves the baseline intact. If there are no changes, the clipboard stays untouched. Clear Changes only to share the selected settings in full. All with Changes only cleared copies the complete Studio revision and checks.

Icons, Sounds and Writing keep separate data. Icons copies the selected drawing without review notes. Sounds includes the browser settings and current candidate. Writing copies the current example only. Hiding Properties keeps unsaved edits.

Control fit checks use each size’s custom line height for automatic labels. Explicit line choices keep their own leading.

Design System opens in Typography. Move through Colors, Space, Corners, Icons and Components with one draft. Writing keeps its own copy review. Each slider has an editable number.

1. Typography starts at the applied scale. Adjust Base or Ratio to generate sizes. The compact steps use 10px, base minus two, base and base plus one. Larger steps grow from the last compact size by powers of the ratio. Select a step to change its size independently. The 10px xs default is not a lower bound. Individual sizes can go down to 1px in half-pixel steps for experiments. Keep the scale ordered and check legibility at actual size. Relink size makes it follow the scale again. Older saved sizes start fixed. Link all sizes explicitly replaces those exceptions. Phone changes heading sizes between 360 and 960px. The specimen uses container width and the workspace uses viewport width.
2. Edit a text style against short, long or mixed-script copy. Family, weight, leading and slant feed the step font. Other properties, including case, alignment, colour, tracking and wrapping, export as additional variables. Use them where the text style applies. Component labels retain their explicit typography, state colours and alignment. Never apply heading case to an editable field. An installed family falls back to the chosen bundled or system face. Exports contain names, not font files.
3. Colors starts with one light mapping. Add hue takes one solid base colour, for example `#008b82` or `oklch(0.6 0.1 180)`. The name is assigned once and stays stable through edits. Choose a row to edit its OKLCH base or remove it. Replace a ramp in use before removing it. Keep at least one. The ten steps run from 10 to 100, with five tints, the base at 60 and four shades. Only `grey-0` is a fixed white reference, independent of the removable ramps. Earlier saved steps 1 through 10 migrate to 10 through 100.
   The generator keeps hue, reduces chroma towards the extremes and fits the result to sRGB. In Ramps > Global, adjust tints and shades independently. Exponents start at 1. Higher values approach white or black faster. Values near zero bunch the steps near the base. Zero would collapse them. In Per hue, change either curve independently or choose Use global to resume inheritance. There are no manual stops.
4. Assign a ramp to each sentiment. Neutral starts with grey, positive with green, negative with red, accent with blue, brand with purple and inverted with grey. Select a sentiment to map its background, text, border and icon to subtle, normal and strong steps. For example, change Positive to Blue and `text-positive-normal` keeps its step but follows Blue. Several sentiments can use one ramp. The name stays stable when the hue changes.
5. Space starts with a Home sample without borders or fills. Toggle Spacing only to check the same layout with its surfaces restored. Hover or focus a spacing control in Properties to highlight its distance. See [Spacing relationships](#spacing-relationships) before changing the values. Older versions retain their original unit, phone percentage and nested corners until you explicitly switch the draft to Workbench spacing.
6. Corners shows [three nested surfaces](#corner-relationships). Compare the draft with 0px, 4px and 8px on medium controls. Select Outline or Solid to change the button in each example.
7. Icons uses the draft palette. Drawing feedback stays in the icon review tool. Components edits one recipe at a time. Start with Button: compare short, long, Marathi and icon-only labels, replay a size change and check the motion settings. Live composer samples never send or record. Empty disables Send. Press and hover use the same colour. Focus is independent. Disabled prevents editing.

Open an editable component colour field or Typography’s Text colour field to search all semantic colours. The recommended family comes first, even if the current value belongs to another family. Search by name or combine words such as `icon positive`. Arrow keys move through matches, Enter applies a choice and Escape closes the picker. Inverted ink swatches use a dark backing so you can compare their opacity. A choice follows the token when its ramp changes. In Colors, the same picker searches the valid options for each field. Search by hue name, ramp step such as `grey-60`, or emphasis. Each step stays linked to the assigned ramp.

Solid primary actions use `bg-inverted-strong`. The selected option, current navigation item and selected composer tool use `overlay-selected` by default. Choosing a fill replaces that layer. Graphite light uses a solid fill for [segmented tabs](#workbench-tabs). The overlay remains available. A token without a dark mapping uses its light value in the second specimen until that mapping exists.

Colors starts with Graphite light. Grey starts at OKLCH 0.6, 0, 360. Zero chroma keeps it untinted. The mappings below read as subtle, normal, strong. The four coloured sentiments start from Positive’s steps, each on its own ramp. Editing one later leaves the others alone. Earlier versions keep their saved choices and the original defaults for any missing steps.

| Sentiment | Background | Text | Border | Icon |
| --- | --- | --- | --- | --- |
| Neutral | 10, 20, 30 | 60, 80, 100 | 20, 30, 90 | 70, 80, 90 |
| Positive, Negative, Accent, Brand | 10, 20, 60 | 60, 70, 90 | 30, 40, 50 | 60, 70, 90 |
| Inverted | 80, 90, 100 | 50%, 81%, 96% | 15%, 25%, 40% | 50%, 81%, 96% |

Grey-60 text falls below the text contrast check on white. The subtle border and normal surface both use grey-20, so an outline can disappear on the normal surface. Graphite's composer uses a neutral surface to separate it from the outlined tools. Keep these findings visible without changing the chosen values.

Tint greys edits the grey base chroma. Custom uses its own hue. Brand follows the hue of the assigned brand ramp without overwriting the custom angle. Zero strength removes the cast. The two fixed swatches under the wall stay white and black, even if Grey is tinted or removed.

Interactions shows [six state combinations](color-nomenclature.md#interaction-study) on the page base, the selected sentiment’s normal fill and the strong inverted fill. Hover and press use 4% black. Selection uses 6% black. Disabled uses 50% white over the control. The dark preview reverses the overlay colours.

Colors exports the [79 semantic colours](color-nomenclature.md#semantic-inventory) and their source values. Choose Inverted in Sentiments to tune the three backgrounds and nine white opacity levels. Compare the results on all three surfaces. Expand Mix text, icon and border levels to choose emphasis independently.

Solid uses the mapped border. Alpha uses the most transparent sRGB colour that still matches it on white. A zero channel can force full opacity. Contrast ratios use the composited result. A strong background may need different ink, even when both roles work on white. Low contrast flags use the existing text, icon and disappearing-line checks. A visible separator is not necessarily a sufficient interactive boundary. Preview controls do not change mappings or exports.

The [earlier ink study](../src/lib/context-ink.ts) compared fixed ink, alpha and per-surface adjustment. Keep solid backgrounds as a reference. Try translucent separators first and measure them against the real fills. Automatic changes to ink or fill remain experiments.

Studio shows the current draft. Use Copy decisions in Properties to keep a record of changes before leaving.

Font technology: [CSS Fonts Level 4](https://www.w3.org/TR/css-fonts-4/#font-optical-sizing-def) specifies optical sizing for fonts with an optical-size axis. A variable weight range alone does not guarantee that axis. [Chrome’s wrapping examples](https://developer.chrome.com/blog/css-text-wrap-pretty) distinguish balanced lines from paragraph wrapping that avoids isolated final words. In Workbench, prefer high-level CSS controls, keep optical sizing automatic unless comparing a supported face and test wrapping at actual widths. A selected feature is a request to the font and browser, not proof that the outlines changed.

Earlier versions remain in browser storage under `workbench:studio:v1`. Studio no longer shows version management, comparison or file exports. Copy decisions puts the selected settings on the clipboard for review.

Type, fit and colour checks remain visible. A preview does not update Voice, other browsers or product defaults.

Keep the role names, state meanings and component contracts stable across brands. A new product should start with value overrides. Before promoting an exception to a shared rule, record the task, compare the affected components in both themes and review the effect on existing products.

### Icon studies

Use the [icon drawing guidelines](iconography.md) and editable examples when exploring new icons. Crisp with arcs is provisional.

### Workbench type

Choose wrapping independently of size. Use `text-balance` for short, multiline headings and `text-pretty` for explanatory copy. Keep the editor, user line breaks, single-line labels and truncated rows unchanged. Open Compare line breaks in [Writing](product-copy.md). The width button sets a maximum in `ch` for the preview only. The browser chooses the breaks. Normal wrapping is the fallback.

Choose HTML for meaning and text size for visual hierarchy. Start with `text-md` (14px). Step down for density or up for prominence. Shared sizes from `text-xs` through `text-4xl` are 10, 12, 14, 16, 20, 24, 32 and 40px. The workspace page uses 4xl on desktop and 3xl on phones. The 4xl style uses text-neutral-normal, upright letters, original case and no decoration.

The Graphite study supplied the shared typography across themes. Only xl follows the generator at base 15 and ratio 1.25. The other seven sizes stay fixed so changing the ratio preserves the chosen hierarchy. The base is a generator input, separate from the 14px body size. Link all sizes explicitly opts into the generated scale. Existing overrides still win. If a previous size or leading override would cross a new neighbour, keep the earlier values for that scale to avoid losing a valid saved direction.

Each step has a default line height. Keep Auto unless a particular layout needs tighter or more relaxed spacing. Change weight before changing size when adding emphasis at the same level. For example, section headings and entry text share md but use medium and regular respectively. The editable weights are regular, medium and strong. The editable line heights are tight, normal and relaxed.

Regular, medium and strong start at 300, 400 and 470. Tight, normal and relaxed start at 1.15, 1.4 and 1.5. The sidebar title uses md medium with automatic leading and rows use xs regular with tight leading. Size, weight and line-height scales must each increase in order. Previous custom recipes remain in effect until explicitly replaced or reset.

### Spacing relationships

Start with the relationship. Hide borders and fills without changing their dimensions. Can you tell which lines form one thought, which actions go together and where the next section starts? Restore the surfaces to check the result. Use the same content for both views.

**Align the ink.** Start with the grid, then judge the visible edges of letters, icons and shapes at their actual size. Line height, side bearings and empty space in an icon can make equal gaps look uneven. Adjust the content inside its box before moving the shared alignment line or changing a hit area.

**Separate gaps from padding.** Use a 4px base. A 2px half-step works between closely related details, and a gap can be zero when the elements already provide the separation. Inside a box, leave at least 4px of padding from the inner edge to the content on each side. A border does not count towards the inset. Space enforces this minimum for new composer inset edits at both widths. Earlier studies still restore their saved values.

**Keep an avatar and its labels together.** Leave a generous horizontal gap, then centre the visible name and description together against the avatar. The top of the name and bottom of the description, including accents and descenders, should stay inside the avatar’s top and bottom edges. If the pair runs tall, check the gap, leading and type sizes together. When text needs more lines, give it room or change the arrangement rather than clipping it.

For example, with a 14px name, an 11px description and a 2px gap, the two line boxes in a browser sample occupied 39.5px. The visible letters occupied about 31px. Centring the boxes beside a 32px avatar still put the lowest ink about 1px below it. A 40px avatar gave the same pair room. These measurements illustrate the check, not a universal avatar size.

#### Home spacing

These are the current Graphite light values. Leave more room between groups than within them. Judge the result by the visible gaps along the same axis, including space already provided by the text and controls.

| Relationship on Home | Wide | Narrow | How to choose |
| --- | ---: | ---: | --- |
| Date to greeting | 4px | 4px | Read the date as part of the title. |
| Heading bottom padding | 12px | 12px | Keep the heading closer to its first row than to the previous group. |
| Adjacent tools | 8px | 8px | Keep peer actions together. Save draft and Send wrap as a pair. |
| Text to tools | 24px | 24px | Writing and actions are two groups inside the composer. |
| Composer inset | 8px | 8px | Keep the text and controls equally inset on both widths. |
| Before a section | 48px | 24px | Signal a new group without relying on a divider. |
| Minimum page gutter | 40px | 16px | Align list and composer. Centre both once the column reaches 760px. |

At 760px and below, reduce the outer distances first. The sample uses its own width so Phone and side-by-side comparisons work on a wide screen. The gutter guide shows the minimum, not extra space from centring. Guides measure CSS distances. Hide them to judge the ink.

The reviewed 12px heading padding replaces the first 4px trial. Evaluate it together with the new 48px section gap and check wrapping rows on small screens. Keep the borderless setting and guides local to Space. Save only the distances. Add rules when another real layout reveals a relationship this guidance does not cover.

### Corner relationships

Link corners when edges run parallel. Subtract the parent’s padding and border from its radius at each level, stopping at zero. The Graphite light study starts with a 24px frame, 8px padding at each level and no border. The panel becomes 16px and the surface becomes 8px. Adding a 1px border at each level changes them to 15px and 6px. Adjusting one inset affects only its descendants. Edit Panel or Surface directly to test an optical exception. Relink returns that level to the rule.

Controls inside a composer do not follow its perimeter. Graphite light uses square corners for the composer and segmented tabs, and 1px for medium buttons, inputs and selects. Small and large controls stay square. The [tab track](#workbench-tabs) wraps its selection, so it adds the inset going outwards. Reset size restores the product geometry. Saved versions keep explicit overrides, including zero. CSS exports include the resolved radii. Other products keep their own defaults.

### Shared control heights

Use the same size for buttons and segmented tabs that share a row. Tabs share the small (24px) and medium (28px) heights. Other controls also support large (32px). Heights must increase in order. Padding, icons and label styles remain local to each component. Previous per-component heights no longer apply.

Icon-only controls are square. A button uses the full control height for both dimensions. A tab and its selection highlight use the inner height after subtracting both track insets. Center the icon and ignore label padding. If both button icons are configured, the leading icon takes precedence while the label is empty.

### Entry reader

[EntryReader](../src/app/workbench/entry-reader.tsx) opens a saved thought directly on its editable page. The parent supplies Back, editing controls and the floating bar. All floating actions use the same icon-only size as Dictate. In a saved thought, selecting text adds a checkmark to the formatting toolbar for creating one to-do. Reply and Connections reveal separate panels above the bar. Drafts hide both panels.

The reader uses the composer’s input font and block spacing. Both views use square corners and the same inset on all four sides of the `bg-neutral` article against `bg-neutral-subtle`. Centre the text column within the article. Pages are always editable, with Back and a save status in the header. In a preview, Open as page waits for a click to focus the text. The outlined Edit button focuses it immediately. Keep focus in the editor during autosave. Show Retry if the write fails and Restore last version if the note is empty. Keep the quick-add composer independent unless the user chooses Open as page in the composer. Move that capture into a draft with the cursor where the user was writing. [Reader checks](../tests/entry-reader-flow.mjs) compare the same note while writing, previewing, reading and editing.

### Workbench buttons

Use Solid for the main command, Soft for a secondary action, Outline for a visible alternative and Ghost for quiet actions. Change these settings in Components / Button. The sample label, icon placement and simulated state are preview choices, not saved defaults.

Size describes the whole control. Choose the label independently for legibility and visual balance. All variants share these defaults, in pixels:

| Control | Height | Horizontal padding | Gap | Icon | Label |
| --- | ---: | ---: | ---: | ---: | --- |
| sm | 24 | 8 | 4 | 14 | text-xs |
| md | 28 | 8 | 6 | 16 | text-sm |
| lg | 32 | 12 | 8 | 20 | text-md |

Buttons keep their label width beside flexible content. Let neighbouring text wrap or move groups of actions onto another line. When a label alone exceeds the available width, it wraps and the control grows past its minimum height.

Labels use medium weight and tight leading. Buttons follow the [control corners](#corner-relationships), with a 150ms transition and a 97% pressed scale. Outline uses `border-neutral-subtle`. Use sm for compact toolbar commands, md for standard actions and lg for prominent standalone actions such as sign-in.

The prototype responds to repeated presses without triggering loading. Toggle Loading to hold both previews in the busy state. Turning it off restores the prior state; choosing another state exits loading. Pick leading and trailing icons independently, or choose None. With an icon selected, clearing the sample label previews an icon-only button. These choices do not change icons on real actions.

Size, spacing, icons and labels transition together using the button duration. Changes start from the current width without stretching glyphs. Press scales the content and control together without changing layout. Disabled actions use `overlay-disabled`. Loading is opt-in for real actions and preserves the accessible name and dimensions. Reduced motion turns off transitions, scaling and spinner rotation. A keyboard focus ring stays independent of press and hover.

### Workbench tabs

Components / Tabs has two styles. Use Segmented for a compact choice such as a workspace filter, and Line for navigating related panels such as the component library. Panel tabs activate on arrow keys, Home and End. Filters use pressed buttons: arrows move focus, and Enter or Space selects.

[Line tabs](http://127.0.0.1:3000/workbench/demo?section=components&component=tabs&tabStyle=line#design-system) use the canvas and a sliding underline. They share control heights and keyboard behavior with segmented tabs. Size, padding, gaps, type, label colors, indicator color, thickness and motion are independent. Reset affects the style being edited. The line starts at 1px and must contrast at least 3:1 against the surface at rest and during press.

Both tab styles offer small and medium and default to medium. Saved large tabs open at medium using the medium geometry. Line tabs start with labels only, 8px horizontal padding and a 12px tab gap. Medium uses text-sm medium with normal leading. Graphite uses `border-brand-strong` for the indicator. Its light contrast is below the 3:1 target at rest and during press. The Icons panel edits the icons in the line tabs specimen. Both styles offer label, leading, trailing and square icon-only layouts. With no icon, the label remains visible. Each size has its own icon size and icon gap. Extra line gap lifts the whole row of labels and icons without changing the target or underline position. It starts at 2px for small and 4px for medium. Hover highlights only the label and icon. The space above the line stays clear and clickable.

The workspace filter starts at medium with all three icons cleared. Graphite uses zero radius for the track and selection at every size, including the medium switch beside Dictate. This replaces the earlier 1px selection and 4px track. Changing a button radius alone must not round the switch. Explicit corner studies can still link and round controls together.

Corner radius sets the inner tab and selection. At zero, the track stays square. Otherwise, add the actual inset to the inner radius so the curves share a centre. The track has no border. A 4px inner radius gives 6px and 7px outer radii at the default small and medium insets. Only the inner radius and inset are saved.

| Size | Tab height | Inset | Track height | Icon | Label |
| --- | ---: | ---: | ---: | ---: | --- |
| sm | 20 | 2 | 24 | 14 | text-xs medium |
| md | 22 | 3 | 28 | 15 | text-xs medium |
| lg | 24 | 4 | 32 | 16 | text-sm regular |

Graphite light puts a solid `bg-neutral` selection on the `bg-neutral-normal` track. The unselected label at rest measures 3.47:1 against the 4.5:1 text goal. Keep the warning visible while reviewing the label.

In both styles, hover signals another choice. An unselected tab uses the active label and hover layer. A selected tab stays unchanged on hover. Press feedback and keyboard focus remain independent. The Hover preview targets the next option without changing the selection. The selection moves and resizes over 250ms unless motion is reduced. Narrow line tracks scroll horizontally.

The draft includes the chosen size and icon arrangement for the workspace filter. The composer uses medium with icons only. Other segmented controls default to medium with labels. Each workspace option can have a leading or trailing icon using the shared placement setting. Icon-only controls retain accessible names and show their label when no icon is assigned. Color assignments and motion are shared across sizes. The selected example and simulated state remain temporary.

Check both label states and keyboard focus against the composited result. The active underline shares the divider baseline.

### Workbench Color Picker

Open Components → Form → Color Picker to tune the shared searchable picker. Pinned keeps both menus open while you adjust sizing, type, spacing, colours and shadow. Live uses the same popover as the rest of Studio. Switch between Text, Background, Icon and Border to change which family appears first.

The picker’s own property controls keep their default appearance so you can recover from a low-contrast combination. Other Studio pickers use the draft settings. Searches, preview mode, recommendations and sample selections stay out of saved versions and copied decisions.

### Workbench single select

Use Select to choose one value from a list, not to run a command. It controls Design System fields for typography, components and semantic mappings. Radix Select handles focus, arrow keys, typeahead, selection, dismissal and positioning. The workspace example remains a Select study. The composer uses a two-option segmented switch.

The default is a large outline trigger with a subtle border and square menu. Trigger icon gap controls spacing before the chevron, independently of leading icons and menu items. Older saved sizes inherit their existing gap until edited.

Components / Select previews both modes on the composer surface. Rest is interactive. Open keeps both menus visible for tuning. The example value and simulated states are temporary. The draft includes the size, trigger variant, optional workspace icons, menu geometry, motion and semantic assignments. Reset size affects local geometry and type only. All three shared heights affect buttons. Small and medium also affect tabs.

Ghost and outline inherit the composer background. Soft has its own fill. Options use the menu fill or a selection overlay with hover on top. A checkmark identifies the current option independently of color. Validate label contrast after blending and respect reduced motion.

### Profile components

Use the shared [Modal](../src/app/workbench/modal.tsx) for dialogs. It uses a native modal, square corners, a named heading, initial field focus and a busy state that prevents dismissal. [File picker](../src/app/workbench/file-picker.tsx) uses Button to trigger the native picker. The parent owns selection, validation and upload.

[Textarea](../src/app/workbench/input.tsx) shares Input typography, spacing, colours and focus states. Set rows for the initial height. [Avatar](../src/app/workbench/controls.tsx) accepts a photo, label, size and radius and falls back to the starter portrait. Sidebar uses its existing layout values. Profile uses a 64px square.

All four have Studio pages. Textarea and Input share a recipe. Modal and File picker expose the shared button controls. Avatar edits the sidebar avatar dimensions. Add a Studio example when introducing a reusable control.

### Workbench inputs

Use Input for single-line text, including Search, note links and sample labels. Keep multiline capture, rich text, color pickers and uploads separate. Search filters immediately. In Notes, Enter applies the URL, Escape cancels and clearing an existing URL allows removal.

The default is a large outline with square corners, a subtle border and strong text. Small, medium and large use 12/14/16px icons and 6/8/8px horizontal padding and icon gaps. In Components > Input, type in either preview to compare the same value in light and dark. Rest allows live interaction. Hover dims the resting field only. Active restores the resting fill and changes the border and shadow. Moving or pressing the pointer inside a focused field leaves its fill unchanged. Workbench uses `border-brand-strong` for the active border and `icon-neutral-subtle` for icons. Adjust both under Colors. Active shadow follows the border color. Start with 2px spread, 0px blur and 20% opacity. Set opacity to zero to turn it off. Editing any shadow setting previews Active. Keyboard focus adds a separate ring, including when returning with Shift+Tab. Numeric fields in Tune properties follow the same interaction. Read only and disabled use native input behavior.

The draft includes the outline or soft variant, default size, color bindings and transition. Each size has its own text, horizontal padding, radius, icon size and gap. Height is shared with the other controls. Contrast and fit checks run during editing. Sample text, placeholder, leading and trailing icon choices and preview state stay in the playground.

### Workbench tooltips

Keep accessible names on icon controls. Use a tooltip for the compact sidebar, note formatting, attachments and other icon actions. Radix handles hover, keyboard focus, Escape and viewport collisions. In Graphite light the first hover waits 150ms. Moving quickly between triggers skips the delay. The inverted preset has square corners, an 8px offset and a 120ms entrance and instant dismissal.

Compare Inverted and Neutral foreground/background pairs with a minimum text contrast of 4.5:1. The draft includes the pair, typography, padding, radius, offset, delay and transition. Pinned keeps the sample visible while tuning. Live uses the real trigger. Sample text, placement and preview mode are temporary.

### Workbench toasts

Open Components > Toast to compare Error, Success and Neutral in light and dark. Use Error for failed actions, Success for confirmation and Neutral for information without an outcome. Neutral starts without an icon. Error uses a flag and Success uses a circled check.

Toast left padding is 12px without a leading icon and 8px with one. In Size & type, the left padding slider edits the current layout and remembers each value separately. The 15px icon has an 8px gap before the title.

Workbench uses medium text-xs, 4px vertical and trailing padding, square corners and an 8% shadow with 12px blur. The neutral background has a subtle border. The default slide travels 12px over 180ms.

- Pick a leading icon or None for each tone. Bind the icon, text, background and border to semantic colours or use the square colour well for a fixed value in both modes. Shadow colour, opacity, horizontal and vertical offsets, blur and spread are shared.
- Automatic places the toast above the composer or at the top centre when the composer is absent. Six viewport positions have an adjustable edge offset. Choose Slide, Fade, Scale or None. Set easing and entrance and exit times. Reduced motion skips both animations.
- Choose Two lines to preview a message and optional detail. Both wrap to fit. Size & type lets you adjust Detail gap from 0 to 20px without moving the first line or leading icon. The dismiss button stays aligned with the first line and icon, with the same top and right padding even when the description wraps.
- Pinned keeps the message visible while editing. For Auto hide, Preview progress holds both specimens at any point from 0% to 100%. It starts at 50% and stays out of saved and copied decisions. The shared Progress color starts at `bg-neutral-subtle` at 100% opacity for all three tones. Adjust both under Icon & colors. Changing the icon colour has no effect on progress.
- Live uses the workspace timer, 8 seconds for errors, 3 seconds for confirmations and 4 seconds for neutral updates by default. The fill grows from the left until dismissal. Hover and keyboard focus pause the fill and timer together. Reduced motion advances the fill in steps. Replay starts the preview again.
- Timing sets Auto hide or Persistent for each tone. A persistent notice has no countdown and needs manual dismissal. Individual calls can override the tone setting with `notify(message, tone, { persistent: true, detail })`.
- Show 3 toasts switches to Live and plays each tone once with the selected tone last. Replace keeps the newest timed message and preserves outstanding persistent notices. Queue shows each in order. Stack puts the newest visible message nearest the chosen edge, with a configurable gap and limit. Additional messages wait in order and start their timers when displayed.
- Compact is the default. It layers older messages behind the front one. Hover, focus or tap to expand the group. Covered messages wait and expanded groups pause their timers. Visible edge controls how much each card shows. Scale step controls how much smaller each card is. Expanding moves cards vertically first, then scales them uniformly to full size. Both stack styles use Glide duration for repositioning, independently of the entrance and exit. Reduced motion and None disable gliding.
- Versions and Copy decisions retain the recipe. Sample messages, preview state and pending notifications stay local. Use Try in Workbench to test a draft in the workspace.

### Workbench keyboard shortcuts

In Components > KBD, Fill color, Border color and Text color each search the full semantic palette. Choose Transparent to clear a fill or Auto to restore contextual border and text colours.

Components > KBD controls the type, minimum height, padding, border width and radius of the shortcut in Search, tooltips and menu actions. Workbench uses square corners, bg-neutral-subtle fill and a border-neutral-subtle outline. Text color defaults to text-neutral-subtle. Auto chooses the higher contrast of normal and inverted text on filled keys and inherits the local text color on transparent keys. A selected text role applies everywhere. Border color set to Auto uses the sidebar border in Search, the normal border in tooltips and the subtle border elsewhere. The tooltip inherits its label colour. A shortcut label describes an existing binding. It does not register a key handler.

### Workbench sliders

Use a native range input for numeric adjustments. Keep a 32px interaction area independent of the visible track and thumb. The value updates immediately during a drag. Hue controls retain their spectrum. Keyboard focus rings and disabled behavior are independent of hover growth.

The draft includes track height, thumb size, radius, semantic colors, hover growth and transition. Standard fill and thumb must each contrast at least 3:1 against the track and canvas. Preview state, values and the choice between Standard and Hue stay local to the playground.

Graphite light uses a 2px `border-neutral-subtle` track. The fill and 12px square thumb use `bg-brand-strong`. The thumb stays the same size on hover. The transition is 150ms. Keep a number input beside each slider for precise edits.

### Workbench menus

Use Menu for commands and Select for choosing a value. Use it for entry actions in Workbench. Radix handles arrow keys, typeahead, dismissal and focus return for triggered menus. The slash menu uses the same Menu surface and rows in an editor popover. The editor keeps focus to filter commands, move the highlight with arrow keys and apply the selected command with Enter.

Menu inherits Select's popup settings until overridden. Graphite light uses square corners, a 3px inset, `bg-neutral` for the fill and `icon-neutral-normal` for icons. The inset is a local exception to the [4px minimum](#spacing-relationships) between the menu edge and its rows. The rows keep their own content padding. Select retains its 4px inset. The 4px trigger offset, 250ms entrance, `border-neutral-subtle` borders and dividers and `text-neutral-normal` labels still follow Select.

The dark preview uses the paired neutral icon values. The light icon ramp stays independently editable.

Rows start at medium with icons visible. All sizes use regular weight, tight line height and square corners.

| Size | Height | Label | Horizontal padding | Icon | Icon gap |
| --- | ---: | --- | ---: | ---: | ---: |
| sm | 24px | text-xs | 6px | 12px | 6px |
| md | 28px | text-sm | 8px | 14px | 8px |
| lg | 32px | text-md | 8px | 16px | 8px |

The draft includes size, per-size typography and geometry, icon visibility, surface, semantic colors and motion. Reset Menu restores the Graphite overrides without changing Select.

Open keeps both examples visible. Hover, Pressed, Focus and Disabled target the first command. Live shows only the triggers until opened. Sample commands and icon choices stay in the preview. Check labels at 4.5:1 and icons at 3:1 over resting, hovered and pressed surfaces in both modes.

### Workbench composer

Use the composer to capture a thought, attach files or dictate text. Its border, fill and text colors stay constant on focus. Individual controls keep their keyboard focus indicators. Graphite light uses `bg-neutral`, `border-neutral-subtle` and regular `text-sm` with automatic leading. Attach comes first with a plus. Personal and Work are a labelled icon-only segmented group with tooltips. Replies lock the destination. Attach and Dictate use the medium outlined Button recipe.

Send uses the solid inverted button. While unavailable, apply the same disabled overlay as other buttons. Text or an attachment enables Send unless the composer is busy or recording. Keep native disabled behaviour.

Rich text is always available. Selecting text reveals formatting actions near the selection. Toolbar icons use `icon-neutral-normal` at rest and `icon-neutral-strong` when active. Send uses `icon-inverted-strong`. Type `/` at the start of a block or after whitespace to choose a block format. Use `/h1`, `/h2`, `/divider` or `/media` to insert document blocks. Show media only when a file picker is available. Filter by typing, use arrow keys and Enter, or dismiss with Escape. Do not interpret URL slashes as commands.

In [Components / Composer](http://127.0.0.1:3000/workbench/demo?section=components&component=composer#design-system), Properties edits the same wide and narrow padding as Space (8px for both), and the same 0px outer radius as Corners. Earlier versions keep their own values. Editing either padding shows its matching preview. Reset composer leaves other layout and corner decisions alone.

The microphone button becomes the checkmark in place. Cancel follows, then the waveform fills the remaining space up to the elapsed timer and Send. Keep Send visible and unavailable until transcription finishes or is cancelled. Checking the recording inserts text for review and never submits the message. Lock attachments and destination while recording. At 304px or less of available toolbar width, hide those two controls to protect the waveform. Hide draft and editing actions until the row returns to rest.

The workspace and playground share [DictationBar](../src/app/workbench/dictation.tsx). Use [Voice's dot lettering](../mac/Voice/GlassDisplay.swift) and a bottom-aligned meter with a 22px peak. Smooth 24 samples at 40ms intervals and interpolate across the available width. Keep the 1.2s travelling wave during processing. Announce the phase and show text instead of animation with reduced motion. The playground simulates levels. The workspace only sends audio after explicit confirmation.

Run [checkComposer](../tests/composer-flow.mjs) with a disposable Playwright page on the Composer playground to exercise both themes, selection, commands, Voice, Stream and phone layout.

### Scroll area

Use Layout > Scroll area for vertical panels and lists. Wrap the scrolling content with ScrollArea and leave fixed headers, search and footers outside. Give the parent a bounded height. Pass a viewport ref for programmatic scrolling. Keep the thumb hidden throughout Workbench. Only the Scroll area specimen shows it for tuning. Uncheck the preview option to test its hover and scroll reveal with a 150ms fade, 6px travel and 3px blur over 250ms. Reduced motion skips the transition.

- Scrollbar controls thickness, edge inset, opacity, color and hover color. The drag target stays 12px wide.
- Gradient fades controls the top and bottom distances independently. Set either distance to zero to clear that edge, or set strength to zero to disable both.
- Studio navigation, the canvas and Tune properties share the draft fades. The workspace uses the applied direction. Text editing surfaces keep native caret scrolling and horizontal controls keep their own gestures.

### Accordion and section navigation

Displaying data > Accordion previews navigation, editable sample content and a deeper nested group. Pass content as children. AccordionGroup scopes the disclosure settings. Each parent gives its children a distinct group, so exclusive expansion affects siblings only. Sections use level 1. Categories and deeper groups share level 2. Each level has its own text, padding, indent, gap, guide, icon, icon size, position, initial open state, exclusive behavior, duration, easing and blur. Select None to hide the icon. The content example stays local to the preview.

Both heading levels start at text-sm medium. Saved drafts with the retired midpoint still migrate to text-xs. Categories start 24px inside their section with the guide at 12px. Left and right padding each default to 0px and can be tuned independently. Accordion and property groups follow the [sidebar reveal](#workbench-sidebar). The default transition takes 250ms with 3px blur and a 150ms fade. Keyboard activation, reduced motion and browsers without intrinsic height transitions keep native instant disclosure.

Navigation > Navigation item controls the text, padding, indent, guide and active line width of a destination. The Accordion example, section tree and search results share the same button. Existing versions move page overrides here and the category guide to Accordion.

Layout > Section navigation combines Search, Accordion and Navigation item. Drag the right edge of the Studio column or a preview. The panel follows the pointer. Release to update the draft, inspector and other previews together and run the design checks. Escape or a cancelled drag restores the previous width without changing the draft. Keyboard resizing updates the draft immediately. Width starts at 300px with 18px side padding. The recipe accepts 192 to 360px and the live column caps at 30% of Studio. At 960px and below the picker uses the available width and hides the handle. Each component copies and resets its own settings.

Layout > Resize handle starts with a 1px gradient and a 16px drag area. Gradient keeps a solid line at rest and crossfades to the gradient only on hover and drag. The divider uses `border-neutral-subtle` at rest, `border-accent-normal` on hover and `border-accent-strong` while dragging. The dark preview uses its own subtle border and the default accent colors because the editable color ramps apply to light mode. Choose Line, Grip, Dots or Gradient and tune each state under Colors. Preview Hover or Dragging in both themes while the Studio divider continues to respond to the pointer. Choose Live to try the interaction in the samples. Interaction controls the drag area and keyboard step.

Use the handle on either edge. Put ResizeHandle inside a positioned panel and provide its ID, label, width, limits and change handler. Pointer capture keeps a drag active outside the target. Escape cancels a drag. Arrow keys move the edge, Shift with an arrow moves 1px, and Home and End use the width limits. The preview panel widths and edge choice are local examples.

For new component editors, use PropertyGroups or PropertyGroup for collapsible sections. Start with size and type or layout. Group related fields for each part when the component has independent levels. Use TextChoice for typography and MetricFields for numeric ranges. Passing the recipe ranges renders all fields with shared names, units and limits. Use the primary and motion groups to separate timing and hover growth from dimensions. ControlFields handles text, height, padding, radius and icon spacing for Button, Input, Menu and Select. MenuFields provides the surface and motion settings shared by Menu and Select. Register the recipe in studio-decisions.ts and test that only the edited values appear in Changes only.

### Workbench sidebar

Use the sidebar to switch between Home, Thoughts and Taste. Search is a command. Thoughts contains Stream, List and Graph. Collections appear in List. The desktop sidebar fills the viewport. Keep Changelog, Design System and Account in a fixed footer outside the scroll area so overflow fades only apply to the content above them.

In [Components / Sidebar](http://127.0.0.1:3000/workbench/demo?section=components&component=sidebar#design-system), choose a destination in either example. The light and dark examples share the choice and collapse together. Search and New collection are visual references. Account opens a preview menu with actions disabled. Use Try in Workbench to check the draft with real navigation.

- **Live:** Selection follows the current destination. Hover highlights other destinations without moving them. The current row stays unchanged on hover, like a [selected tab](#workbench-tabs). Press still gives feedback and keyboard focus has its own outline. Keep this rule provisional until we test more components.
- **Hover, Pressed and Focus:** Preview one state on Stream. Select Home to see it on an ordinary row, then Stream to see it with selection. The preview state, destination and collapsed flag stay out of saved directions.
- **Compact:** The rail hides labels and collections. Graphite uses a 44px rail with 28px targets and 8px on each side, including the divider. For custom sizes, allow 8px on either side of the larger of the toggle and the row height. Centre smaller controls on the same axis. At 760px and below, the workspace uses an icon strip. The live workspace keeps Thoughts current for an open collection. The playground keeps the vertical examples available on a phone.

Properties starts with the reviewed Graphite light values. Reset sidebar restores this product direction. Other products and saved versions retain their own recipes. Check short labels and the long collection name at actual size.

| Setting | Starting value | What to check |
| --- | ---: | --- |
| Width | 216px | Long collection names truncate. Keep the main destinations legible. |
| Row height | 28px | Compact destinations use this height on both axes. |
| Collection height | 24px | Keep related items together without crowding labels. |
| Row padding | 9px | Align Search and navigation icons. The compact rail centres them instead. |
| Icon gap | 8px | Judge the visible distance from the icon to its label. |
| Row gap | 4px | Keep separate targets while making the group read as a list. |
| Row radius | 0px | Keep the selection square. The toggle uses its own button shape. |
| Gap after Search | 16px | Separate the command from navigation without a divider. |
| Leading icons | 14px | Compare Search, destinations and collections together. |
| Button icons | 14px | Size the plus and account chevrons independently of the row icons. |
| Toggle icon size | 14px | Choose Collapse and Expand separately. Check both with the labels hidden. |
| Avatar size and radius | 28px and 0px | Match the row height. Check that the tile stays the same size during collapse and expansion. |

**Search.** Search is a button that opens the command menu and focuses the real field. Graphite uses the Input treatment with a `bg-neutral` fill and the input recipe’s border and radius. Soft inputs keep their chosen fill. Keep the same surface around the magnifier on the compact rail and phone strip. Hide the label and shortcut there. Row remains a plain alternative. The shared `Kbd` uses `text-neutral-subtle` and `border-neutral-subtle`. The text binding keeps the saved key `count` so earlier choices still work.

**Actions and destinations.** Use [Button](#workbench-buttons) for the medium toggle and small New collection action. Both stay Ghost. Collapsing changes which action is available, so the toggle has no persistent pressed fill. The default `split-panel` and `open-panel` drawings share one closed frame. Removing a status dot must not leave a gap in the outline. Custom icons remain selectable. Destinations keep their navigation semantics and selection overlay. The 28px square targets share a centre line in the compact rail.

**Reveal.** Treat the rail and expanded sidebar as one surface. A pointer toggle moves the edge and horizontal padding together over 250ms using `cubic-bezier(0.2, 0.7, 0.2, 1)`. This is the [default layout motion](../DESIGN.md#layout-motion). Reduce the expanded 12px padding to the compact inset rather than shrinking the controls. Leave vertical spacing unchanged. The row backgrounds resize with the edge. The panel divider shortens to half its height from both ends on collapse and grows back on expansion. Keep its frame and stroke weight unchanged. Keep navigation icons and the avatar centred vertically and move them horizontally to their new centres. Clip labels without stretching or wrapping them and fade them over 150ms. A second toggle reverses from the visible position. Hidden collections cannot take focus. Keyboard activation and reduced motion switch immediately. The phone strip does not expand.

**Collections.** Reveal the heading and rows together. Fade in over 150ms while moving up 6px and clearing a 3px blur over the 250ms rail transition. Keep the navigation above them sharp and vertically stationary. Reverse from the current position if interrupted. Use the same instant keyboard and reduced motion behaviour as the rail.

The [sidebar motion check](../tests/sidebar-motion.mjs) takes an isolated Playwright page at the Sidebar demo, starting expanded at desktop width with motion enabled. Run `await checkSidebarMotion(page)` to sample both directions in the two specimens and the workspace. A resizing avatar, snapping rows or disappearing icons fail the check. Run `await checkAccountRow(page)` to check hover, menu access and keyboard focus.

**Account.** The avatar, name and chevrons form one menu button with one keyboard stop. Hovering or pressing anywhere in the expanded row highlights only the trailing chevrons. This leaves the avatar at full size without an extra background around it. In the compact rail and phone strip, the tile itself gives feedback. Keyboard focus outlines the whole target. The playground opens the menu with account actions disabled.

**Avatar.** Graphite uses a 28px square in both states. The tile moves with the rail but never scales during the reveal. Matching sizes follow row height edits. A smaller custom size applies to both states with equal vertical and horizontal insets. Cap the tile at the row height. A photo takes precedence. Without a usable image, render the [Grid generator’s starter portrait](../src/lib/grid-avatar.ts). Studio uses the same portrait without loading personal images. Size and radius belong to Sidebar. The generator owns portrait colours. Older fill and ink keys remain readable for saved studies.

**Dividers.** Graphite starts with none. Add a divider before a row when spacing alone does not separate groups. Toggle individual rows, including the collection positions in the sample, or separate every collection after the first. Positions follow list order, never private collection names. The phone strip hides dividers.

Typography and Colors in Properties edit the same roles used in the workspace. Reset sidebar clears only this component's overrides. Versions and Copy decisions retain the changed values. Export CSS includes the resolved dimensions, fonts and semantic references.

## Historical Design Lab

The current brand uses Aspekta Variable, Interfere's observed neutral palettes, and
accent #5A47D7. The earlier #18161E floor remains in legacy definitions but no
longer constrains the active neutral theme. These are editable starting values.

## Layers

Physical color foundations live in `src/lib/color-foundations.ts`. Legacy grey,
purple, red, green, and amber have stops 0, 50, 100, 200, 300, 400, 500,
600, 700, 800, 900, 950, 1000. Grey 0 is white, grey 1000 is #18161E, and
purple 600 starts at #5A47D7. Colored ramps keep their hue in dark shades.
Nonlinear lightness and chroma profiles distinguish colored surfaces from solid fills.
The active neutral definition set is separate: 12 solid and 12 alpha stops for
each mode, captured from Interfere's live CSS in `src/lib/interfere-neutrals.ts`.
It includes exact P3 coordinates, opacity, and custom page/shell/modal values.
The wall switches between light/dark and solid/alpha scales. Legacy grey stops
remain available in the raw-definition selector, not as the active neutral wall.
See [the complete before/after values](neutral-palette-adoption.md) and the
retained Radix Colors license at `public/licenses/radix-colors.txt`.
Defaults request body weight 400, title weight 450, and button/label weight 450.
Body tracking is 0em (0%). Aspekta Variable supports 100-900, including exact 450.
Its local WOFF2 and OFL license live in public/fonts/aspekta. Aileron remains
available for older saved directions.
The active working direction adopts these values once. Saved directions retain
their authored values, and subsequent edits to the working direction persist.
Body tracking and weight resolve within the editable preview scope.
Thin (200) and Light (300) remain available as explicit modifiers.
Colors are converted and constrained to sRGB with Color.js rather than custom
conversion formulas. This dependency provides conversion and contrast checks.

Sentiments are separate bindings: neutral -> grey, brand -> purple,
negative -> red, positive -> green, warning -> amber. Semantic roles map
those purposes to backgrounds, text, borders, icons, actions, and focus.
Components consume roles rather than ramp values. The legacy neutral/brand
palette fields in `brand.ts` remain only for compatibility and migration;
version 2 graph definitions own the editable raw color values.

## Playground

The current color vocabulary is documented in [Color nomenclature](color-nomenclature.md)
and Foundations / Nomenclature. Earlier names below are retained as compatibility
aliases. The working direction adopts the new names without changing raw colors.

Foundations / Patterns generates dots, grid, horizontal lines and diagonal lines.
Spacing, thickness, opacity and semantic color bindings are saved in the design
system JSON. Copy CSS exports a `.wb-pattern` recipe; full CSS exports include it
after a pattern has been edited. Pattern colors track themes and token renames.
The page background is plain; creating a pattern does not apply it to the page.

Surfaces & usage compares three neutral fills by emphasis:
`bg-neutral-subtle`, `bg-neutral-normal` and `bg-neutral-strong`.
Cards and menus consume these choices rather than defining new ones. Neutral controls
have independent rest, hover, pressed and selected bindings.
Ordinary sections should not acquire extra surfaces just for decoration.

Existing component variables resolve to the shared fills. Custom bindings and
names remain independently editable in saved designs.
An additive foundation migration leaves authored sizes and colors intact.
The neutral layer now adopts Interfere's values and mode-specific surface/control
bindings. Colored physical ramps and custom token names are retained. This is
not a copy of Interfere's complete component implementation.

The Neutral controls strip at the top of Surfaces & usage explicitly shows
`bg-control`, `bg-control-hover`, and `bg-control-pressed`. Workspace/Open notes
buttons and the Components / Actions / Buttons secondary specimen consume the
same roles. Alpha colors are composited on their actual surface for contrast
previews. The raw color editor preserves alpha while changing OKLCH channels.

The Ramps view edits individual OKLCH stops. Each swatch shows its definition
name and hex equivalent. The inspector accepts raw CSS colors and OKLCH
sliders. Custom definitions remain editable through the definition selector.

The Design System tab has left navigation for colors, typography, spacing,
icons, and radii/layout. Grouped component navigation below foundations includes
Actions / Buttons, Form / Inputs, Displaying data / Typography and Icons,
and Feedback / Alerts. Components also has its own top tab; Website remains a preview.
The inset vertical rails have been removed.

`src/lib/design-system.ts` defines the editable model. A definition owns a raw
value and public name. A semantic color points to definition IDs for light and
dark themes. For example, `grey-1000` holds #18161E and `bg-neutral-strong`
references it in light mode. Renaming either token leaves its bindings intact.
Names are validated against duplicates and reserved compatibility aliases.

Mappings are searchable by usage or token name, grouped by sentiment. Connected
rows show raw value -> definition -> semantic role for both light and dark mode.
Registered component usages and typography recipes are listed with each role.
Light and dark specimen previews use actual paired roles and show text contrast.
Unregistered custom roles are identified as such; the usage list is curated,
not a static-analysis dependency graph.

Mapping edits are staged until Apply mapping. Recommended pair stages a
role-specific pair; it does not silently replace an authored choice. Apply
family remaps purpose bindings while leaving unrelated purposes alone.
Raw edits apply immediately. Save stores a reusable direction in this browser.
Custom definitions and color semantics can be added.

Dark mode is not a reversed ramp. Surfaces, text, boundaries, inverse contexts,
and solid actions have separate recommended pairs. Sentiment surfaces use
50 / 950, text and icons use 700 / 200, and boundaries use 200 / 700. Solid
actions prefer 600 in light mode and 400 in dark mode, with contrast-aware
fallback stops and on-action text selected from grey endpoints. Existing
independent mode bindings survive legacy graph migration. Appearance adoption
then explicitly replaces registered neutral bindings in the active direction.
Saved preset records are not changed; applying one creates an active direction
with the current appearance policy. Arbitrary user edits can still
reduce contrast; previews flag text below 4.5:1 rather than blocking exploration.

Colors can be adaptive (independent mode references) or static (the light
reference in both modes). Static white and black definitions do not invert.
Solid brand and destructive action recipes use static white text and fixed
fills, including explicit hover/pressed colors. Fill stops are selected for
at least 4.5:1 against white, instead of making their labels black in dark mode.
Neutral buttons remain adaptive. Mode behavior is editable in Mappings.

Save stores a direction in this browser. JSON export includes the editable
model, and CSS export emits definitions, semantic references, typography
recipes, and compatibility aliases. Legacy fields remain for preset migration;
the editable model takes precedence once present.

The new starter uses storage key v3. Older directions remain in v2 storage,
but are not loaded automatically because their palette structure differs.
Browser edits do not publish or change repository defaults.

Unmodified v3 starter colors and weights migrate to the revised brand values.
Custom stops, renamed tokens, independent theme bindings, overridden roles,
notes, and saved directions are retained. The graph version is now 2;
the browser storage key stays v3.

## Atoms

Foundations are colors, typography, icons, and layout. Shared `Text`, `Icon`,
`Stack`, and `Container` atoms live in `src/components/ui` alongside `Button`
and `Input`.
The Components tab demonstrates the same atoms used in product surfaces.

Typography has exactly two recipe roles: `title` and `text`. Each has xs, sm,
md, lg, xl, and 2xl sizes. Each recipe references separate family, size, weight,
line-height, letter-spacing, and preferred semantic color definitions.
Family values can be edited independently for titles and text. Font family
strings only select available fonts; they do not download or upload font files.
The Typography workbench has title/text specimens, a selected-recipe inspector,
and a raw-definition view with custom definitions. Each size is generated as
base multiplied by ratio to the scale exponent (md is exponent zero).
Mobile (<640px), tablet (640-1023px), and desktop (>=1024px) have independent
base and ratio settings. Apply scale updates all generated size definitions;
individual raw sizes and mobile/tablet overrides remain editable afterward.
Existing directions are not rescaled until Apply scale is used.

The Text atom chooses discrete responsive tiers, never continuous viewport
font scaling. Public pages follow viewport width. Lab specimens follow their
preview container, so a mobile preview on desktop actually uses mobile sizes.
Control-label sizes remain stable. CSS exports include the responsive rules,
and JSON exports retain generator settings and generated tier values.

Weight modifiers (light, regular, semibold, bold) and leading modifiers (tight,
normal, relaxed) are shared definitions exposed as Text props. The specimen
modifier selectors are temporary previews; the recipe inspector persists
definition bindings. The default modifier values use the hosted Aileron weights.
Renaming recipes and definitions preserves their responsive and modifier aliases.
The Text atom consumes these recipes. Its older variants remain compatibility
shortcuts, not additional design-system roles. Explicit tone props override
a recipe's preferred color when a composition requires it.

Text tones map to `text.primary`, `text.secondary`, `text.accent`, and
`text.on-action` through semantic CSS variables. Font weights are shared values,
not independent choices inside individual components. Existing styles also use
these weight tokens; future components should compose the atoms directly.

The icons are Ajinkya's Tweak SVG assets, vendored at a recorded Git commit.
The shared Icon atom uses alpha masks to inherit `currentColor`, preserves the
original artwork, and provides token-based sizes and accessible label handling.
Only required assets are included. There are no runtime GitHub requests.

Spacing has named semantic tokens from `spacing-2xs` through `spacing-3xl`,
backed by editable numeric definitions. Its generator applies a base unit to
the initial scale. Layout and radius bindings are separately editable.
Stack, Container, Button, and Input consume shared variables. The public page
receives the starter model, while lab edits stay scoped to the workbench.
Page compositions still own their responsive grid arrangements.

Navbar is a shared flat, full-width header for the homepage and lab. It uses
normal surface/foreground roles, a weak bottom border, and the fixed brand
action pair. The inverse capsule and curved shoulders have been removed.
Navigation wraps into a second row on narrow screens. Inverse tokens remain
available for genuinely inverted contexts, not for normal navigation.
The lab's bottom toolbar contains only theme and device preview controls.

The current visual direction uses no shadows. The lab has a quiet 32px grid,
a slightly subdued outer canvas, and faint borders and section rules around
the central content. Spacing density still controls the grid interval.

## Naming Direction

Reviewed references:

- [Tailwind theme namespaces](https://tailwindcss.com/docs/theme)
- [Tailwind typography](https://tailwindcss.com/docs/font-size)
- [Tailwind color scales](https://tailwindcss.com/docs/colors)
- [Tailwind spacing](https://tailwindcss.com/docs/padding)
- [Tailwind responsive layout](https://tailwindcss.com/docs/responsive-design)
- [shadcn semantic pairs](https://ui.shadcn.com/docs/theming)

These reference conventions inform the implementation above. User-defined
title/text recipes take precedence over earlier naming proposals below.
Current Tailwind documentation describes v4; this repository uses v3.
Do not introduce `@theme` syntax without a separate, reviewed upgrade.

Keep three layers: foundation values, semantic roles, and component recipes.
Components consume roles; roles reference foundations. Avoid independent values
for each specimen or page.

### Color

Use physical numeric ramps for definitions, such as `grey-50` and `purple-600`.
Tailwind uses 50 through 950; our 0 and 1000 are intentional endpoint extensions.
Stable IDs preserve saved references even when public names change. Numeric steps describe
order, not a guarantee of equal contrast or perceptual distance.

Preserve shadcn pairs such as `background` / `foreground`, `primary` /
`primary-foreground`, and `popover` / `popover-foreground` at the component
boundary. Our inverse roles are a custom extension. Keep typography tones as
aliases to semantic color roles rather than independent color values.
Do not assume shadcn's `accent` means the brand hue: it is an interactive surface
role. Brand color belongs in the foundation ramp and is assigned by role.

### Typography

Recommended foundation names are `type.xs`, `type.sm`, `type.base`, `type.lg`,
`type.xl`, and `type.2xl` upward. Each step includes size and line height; font
family and weight remain independently editable. Text recipes such as caption,
body, label, heading, and display bind to these steps.

Use an editable base size and ratio to generate the scale. Device adjustments
should use explicit breakpoint or container tiers, not continuous viewport font
scaling. Keep control labels stable; change editorial heading recipes only
where the available space requires it. This generation rule is our choice,
not a prescription from Tailwind or shadcn.

### Spacing And Layout

Use `space.unit` with a 4px starting value and numbered multiples such as
`space.1`, `space.2`, `space.4`, and `space.8`. Map padding, gaps, and margins
through that shared scale rather than keeping Tailwind and custom spacing
disconnected. A density setting should update this source once.

Use purpose-based layout roles such as `layout.page-gutter`,
`layout.content-max`, `layout.prose-max`, and `layout.section-gap`.
Start with mobile layout and add wider-screen arrangements as needed.
Use container queries for reusable compositions when their parent width,
rather than the whole screen, determines the appropriate layout.

Shared type and spacing mappings are now implemented, with stable-ID preset
bindings and tests for rename safety, references, migration, and exports.

## Align UI Reference

[Align UI's color foundations](https://www.alignui.com/docs/v1.2/foundation/color)
show raw palette tokens mapped to theme-aware background, text, and stroke
roles. Its [documentation organization](https://www.alignui.com/docs/v1.2/introduction)
separates foundations and component families. This inspired the navigation
and explicit mappings, without adding Align UI dependencies or copying its
component library. Our two title/text roles are a project-specific choice.

## Next

- TODO: Import and validate presets, including a migration workflow.
- TODO: Add font uploads and remote font loading.
- TODO: Add a reviewed apply-to-site workflow and portable font manifests.
- TODO: Expand specimens with component states and accessibility checks.
- TODO: Add token-backed component recipes and page templates beyond the current atoms.
