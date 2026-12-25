# Changelog

## Projects

This is the Workbench-wide log. Use the project histories for changes someone would notice in one product. Earlier entries below remain the historical record.

[Workbench web](changes/workbench.md) · [Design System](changes/design-system.md) · [Voice for Mac](changes/voice.md) · [Guitar tuner](changes/tuner.md) · [ajinqya.com](changes/site.md)

## 2026-12-25

- [Workbench](changes/workbench.md#2026-12-25) suggests a [time for one to-do](workbench.md#daily-planning) across connected calendars.
- [Workbench](changes/workbench.md#2026-12-25) now restores [Google Calendar connections](workbench.md#google-calendar) across sessions and renews access on the server.

## 2026-12-23

- [Workbench search](changes/workbench.md#2026-12-23) sends [relevant matches](workbench.md#search-and-openai) when you ask a question. Follow-ups search again within the same privacy settings.

## 2026-12-22

- Added [Today](workbench.md#today), [Google Calendar](workbench.md#google-calendar) and [OpenAI search](workbench.md#search-and-openai) to [Workbench web](changes/workbench.md#2026-12-23). Added [Luna suggestions and weekly reflections](workbench.md#luna-on-home). Sharing with Codex still excludes to-dos and Taste.

- Added one-click [Chrome capture](workbench.md#chrome-capture) with inline notes for X, Pinterest and YouTube in the Personal Stream of [Workbench](changes/workbench.md#2026-12-22).

- [Keyboard focus](design-system.md#focus) stays visible during keyboard navigation. Clicks and taps no longer leave a focus ring in [Studio](changes/design-system.md#2026-12-22), Workbench, ajinqya.com or the web tuner.

- Moved design checks to the end of a [Studio sidebar drag](changes/design-system.md#2026-12-22). The shared resize handle still updates note columns while dragging.

- Added [draw-workbench-icon](../.agents/skills/draw-workbench-icon/SKILL.md) for new and revised icons. The [Design System](changes/design-system.md), [Workbench](changes/workbench.md) and [tuner](changes/tuner.md) share the [reviewed drawings](icon-library-plan.md#family-review).

- Restored distinct [illustrations](workbench.md#changelog) across all five project histories and the [New in Workbench card](changes/workbench.md#2026-12-22). The changelog tests flag missing and reused drawings.

- Added [30-day recovery](workbench.md#archive-retention) for deleted [Workbench entries](changes/workbench.md).

## 2026-12-21

- The [Workbench editor](changes/workbench.md) now uses the shared [Menu](changes/design-system.md) for slash commands.

- Added [post previews](workbench.md#post-previews), caption matching and a phone layout for [Workbench](changes/workbench.md).

- Browser tabs now identify the active [Workbench preview](changes/workbench.md), Changelog and Illustration lab.

- Shared web motion now covers [Workbench controls](changes/design-system.md) and [homepage links](changes/site.md).
- Connected [Workbench web](changes/workbench.md) and [ajinqya.com](changes/site.md) to the same [reviewed design foundations](changes/design-system.md).

- Kept the [Workbench sidebar](design-system.md#workbench-sidebar) footer outside the scroll fade and prevented hidden feature previews from creating overflow. See the [Workbench update](changes/workbench.md#2026-12-21).

- Added [illustrated feature previews](changes/workbench.md#2026-12-21) to the Workbench sidebar and every project history. Kept titles and descriptions together and centred each illustration in a near-square box the width of the description. Increased the space between entries and added hover motion that respects reduced motion. Both use the brand accent and the same [project notes](workbench.md#changelog).

- Added local passage comparisons and a private scheduled [morning review](workbench.md#morning-review) for [Workbench](changes/workbench.md).

## 2026-12-20

- Added a [Changelog](changes/workbench.md) and a New in Workbench sidebar card. Filled in earlier milestones from the shared history. See [how to add an update](workbench.md#changelog).

- Added a [Color Picker editor](design-system.md#workbench-color-picker) with live light and dark previews.

- Added shared scroll areas and separate pointer and keyboard input states to [Workbench](changes/workbench.md) and the [Design System](changes/design-system.md).

- Documented [motion for layout changes](../DESIGN.md#layout-motion) and updated the Studio navigation hierarchy. Added browser checks for Accordion motion and reduced motion.
- Set Workbench text-xs, sm, md and lg to 10, 12, 14 and 16px. Made the sidebar reveal, including the blur, the default reference for layout motion. Preserved older compact scales and migrated saved midpoint choices to the shared token. See the [Design System log](changes/design-system.md).
- Added checks for Studio navigation and shortcut reuse.

- Consolidated the [79 colour tokens and interaction states](changes/design-system.md#2026-12-20) in Workbench and Studio.
- Extended the [shared colour picker](design-system.md#studio) to KBD, Typography and the Colors editor.
- Corrected [colour bindings](changes/design-system.md#2026-12-20) across Workbench and Studio and added checks for component defaults.

- [Toast](design-system.md#workbench-toasts) left padding follows the presence of a leading icon in Workbench and Studio.
- Added searchable component colours with recommendations for each field and a pinned progress slider in [Toast](design-system.md#workbench-toasts).
- Made Compact the default [Toast](design-system.md#workbench-toasts) behaviour. Added two-line messages, manual dismissal and a countdown fill shared by Studio and Workbench.
- Applied the approved [Toast defaults](design-system.md#workbench-toasts) and added Neutral, smooth stack movement and a compact stack to the workspace and Studio.
- Added the eight [approved design rules](../DESIGN.md) and checks for Studio navigation and shortcut reuse.

### Workflow updates

- Require a visible [learn-taste review before every push](../AGENTS.md#before-every-push), including when there are no new corrections. Added eight [approved design rules](changes/design-system.md#2026-12-20) for Workbench and Studio.

- Added reminders when a request would benefit from a separate Codex thread. Recorded how [per-app themes](design-system.md#per-app-themes) inherit shared defaults.
- Added [branch and review instructions](../AGENTS.md#starting-a-thread-in-ajinqya-web), a [parallel work guide](parallel-work.md) and separate project histories.
- Mapped the [shared UI rollout](design-system.md#distribution) from the current recipes to a second consumer.

### Product updates

- Kept [Voice for Mac](../mac/Voice/README.md) and the tuner alongside Workbench. Recorded the [plan for installing the design system](design-system.md#distribution) in other projects.

- Added Create avatar to the Workbench account menu. Edit Grid features or load a recipe. Only Use avatar replaces the profile picture with a 256px PNG. Export the recipe to edit it after a reload.

- Added search above Foundations, a square floating scrollbar in the Design System sidebar and a larger Copy decisions button.

- Made [Copy decisions](design-system.md#studio) default to changes in the current editor. Choose Global for shared settings or All for the entire draft. Kept the copy controls at the bottom of the phone drawer on short pages.

- Added a collapsible [Properties panel](design-system.md#studio) across Design System. The heading reads “Tune properties” in every editor. Copy decisions stays visible as the controls scroll. Extended the column dividers and separated sidebar categories with smaller nested labels and more space.

- Made Design System page labels smaller and spaced them farther apart. The selected edge follows the text line while the full row stays clickable.

- Anchored the Design System sidebar to the left and centred editors in the remaining space. Hover darkens the label. Selection also darkens the left edge.

- Grouped [Design System](design-system.md#workbench-runtime) navigation into Foundations and Components. The sidebar and mobile picker share the same collapsible groups and existing editor links.

- Moved Design System sections to the left, with a picker on narrow screens. Added [Toast](design-system.md#workbench-toasts) and [KBD](design-system.md#workbench-keyboard-shortcuts) to Components. Search, tooltips and menu actions share shortcut styling.

- Tried a 40% inverse overlay on disabled [Send](design-system.md#workbench-composer) while preserving the arrow. Added a direct link to the [line tabs playground](http://127.0.0.1:3000/workbench/demo?section=components&component=tabs&tabStyle=line#design-system).
- Kept [Graphite tabs](design-system.md#workbench-tabs) square across sizes and restored full contrast to the [Composer](design-system.md#workbench-composer) Send arrow. Dictate now becomes the checkmark beside Cancel, a flexible waveform, elapsed time and Send.
- Made [Composer](design-system.md#workbench-composer) square with 8px padding. Added a plus action, an icon-only destination switch, rich text on selection, slash commands and a shared Voice bar. The playground keeps edits local and simulates dictation.
- Added [account photos](workbench.md#home-and-captures) with private storage and locally generated Boring Avatars. Kept the 28px tile and account hover behaviour.
- Applied the [Graphite composer](design-system.md#workbench-composer) typography and surfaces. Linked padding and radius edits to Space and Corners, shared the formatting toolbar, refined three 16px icons and added Voice-style listening and processing previews.
- Animated [Collections](design-system.md#workbench-sidebar) as a single group. It fades in, sharpens and moves upwards as the sidebar opens.
- Added [Sounds](design-system.md#sounds) to Design System. Preview 11 Ruido cues across three themes and three emphasis levels. Assign, mute or reset each interaction independently.

- Animated horizontal padding with the [sidebar](design-system.md#workbench-sidebar) edge. The collapsed Graphite rail is now 44px wide instead of 64px, with 8px around the 28px targets on each side.
- Kept the Graphite avatar at 28px throughout the [sidebar](design-system.md#workbench-sidebar) reveal. The entire account row opens the menu, with pointer feedback on the chevrons when expanded and on the avatar when compact.
- Kept the sidebar toggle transparent and animated just the divider inside its outline. Compact Search keeps its input surface.
- Closed the gap in the [compact sidebar](design-system.md#workbench-sidebar) icon. The sidebar now reveals labels as the edge moves, keeps the navigation icons visible and supports reversing mid-transition. Keyboard toggles and reduced motion skip the animation.
- Added optional [Ruido](https://ruido.ana.sh) sounds for Workbench navigation and successful entry saves. Turn them on from Account. They stay quiet during dictation.

- [Voice](../mac/Voice/README.md#widget) opens the recording widget on the first audio packet without a connection message or mic name over the animation. Frame > Size lets you hide the timer and action buttons independently. Input errors and confirmation controls remain visible.

- Protected [entry saves and recovery](workbench.md#home-and-captures) across interrupted requests, competing tabs and repeated reloads. Workbench and Voice account history page from the last row read.
- Checked [Studio](design-system.md#studio) control fit against custom line heights and serialised version saves across tabs where Web Locks are available.
- Kept failed [Voice copies](../mac/Voice/README.md#paste-and-cleanup) available for retry or discard. A full audio buffer needs confirmation even before the timer fires. Smart cleanup now checks additional numeric details.

- Removed the macOS shadow and grey rim around the [Voice widget](../mac/Voice/README.md#widget). Recording, processing and prompts use the same outline. A thickness of 0 pt leaves the outer edge clear.

- Fixed slider drags moving the [Voice settings window](../mac/Voice/Voice.swift). Drag the title bar to move settings. The recording widget still moves by its waveform.

- Fixed four [Workbench](workbench.md#home-and-captures) cases. Clearing text clears its recovery copy. Replying across workspaces asks before moving unsent content. Library recognises links behind formatted text. Ask flags changed selections before submission.

- Clarified [who decides what](../AGENTS.md#who-decides-what). Ajinkya owns product intent and decisions. Codex owns implementation and verification. Paused the Rattle comparison and retained the [behaviour checks](verification.md).

- Added independent start and stop shortcuts and a [Voice microphone picker](../mac/Voice/README.md#microphone). An optional backup handles a closed lid or an unavailable input at startup. The widget identifies the active mic and holds interrupted dictations for confirmation instead of changing inputs mid-take.

- Added Silk, Ferro and Arc to the [Voice widget](../mac/Voice/README.md#widget). Their Metal shaders respond to pitch and volume. The outline can now follow the waveform or use a custom colour per theme. Widget settings support precise numeric entry alongside the adjustment sliders.

- Added [intent and verification](verification.md) guidance and exhaustive checks for linked corner geometry, with separate checks for overrides and relinking.

- Applied the reviewed [Graphite sidebar](design-system.md#workbench-sidebar). The toggle and plus use shared buttons. Added an open-panel drawing for the collapsed state, square navigation targets and equal spacing around a 16px avatar.
- Linked the [Sidebar](design-system.md#workbench-sidebar) shortcut colour to Kbd. Added an input appearance and independent gap for Search, icon sizes, separate collapse and expand icons, an initials Avatar and configurable dividers.
- Kept selected sidebar rows unchanged on hover, matching tabs. Recorded the [provisional rule](color-nomenclature.md#interaction-study) for further testing.
- Replaced the static [Sidebar study](design-system.md#workbench-sidebar) with the workspace navigation. Added linked light and dark examples, compact mode, single-row state previews, seven layout controls and CSS export. Existing geometry is unchanged.
- Kept Library current when an open collection is hidden in the compact rail or phone navigation.
- Applied Graphite light's 150ms [tooltip delay](design-system.md#workbench-tooltips), 12px brand [slider thumb](design-system.md#workbench-sliders) and [menu colours and inset](design-system.md#workbench-menus). The 3px inset applies only to Menu. Select and the shared recipes are unchanged.
- Applied the reviewed Graphite light [tab fills](design-system.md#workbench-tabs) and [corners](design-system.md#corner-relationships). Component resets follow the product values. The shared recipes and saved directions remain available.
- Removed selected hover from segmented and line tabs, including their previews and contrast checks. Kept unselected hover, press feedback and keyboard focus.

## 2026-12-19

- Added [Corners](design-system.md#corner-relationships) after Space. Compare three linked surfaces, independent overrides, medium controls and the composer without changing the applied defaults.
- Expanded colour choices by role. An explicit selection fill now replaces the default overlay in segmented tabs, selects, navigation and composer tools. Previews and contrast checks follow the choice.
- Fixed [rounded segmented tabs](design-system.md#workbench-tabs) to derive the track radius from the inner radius and actual inset. Square defaults and line tabs are unchanged.
- Applied the reviewed [Home spacing](design-system.md#home-spacing) to Graphite light. Documented optical alignment, avatar grouping and the 4px box inset minimum. Removed the empty composer spacer and kept submission actions together when tools wrap.
- Tested [spacing relationships](design-system.md#spacing-relationships) on Home. The date now sits 2px above the greeting and headings have 4px of bottom padding. Space can hide borders and fills, highlight each gap and tune narrow and wide layouts separately. Earlier spacing versions still load.
- Made [Graphite light](design-system.md#workbench-runtime) the single Workbench web default. Sign-in, Home, Stream, Library, the composer and Design System share the reviewed type, palette and overlays. Removed the theme picker and preset controls without deleting saved browser data. Design System now uses shared line tabs and one stable content width. Updated icon review and entry actions to use shared controls.

- Added the [Graphite light draft](design-system.md#studio) with the visually reviewed palette, hover and selection values. Colour warnings remain visible without blocking draft saves, CSS exports or temporary previews. Applied theme checks and defaults are unchanged.

- Added grey tinting, fixed black and white swatches and a six-state interaction comparison to [Colors](design-system.md#studio). A grey ramp can follow Brand or keep its own hue. Overlay settings travel with the draft and exports without changing component defaults.
- Recorded the [interaction study](color-nomenclature.md#interaction-study) for hover, selected and disabled without a separate pressed colour. Distinguished static colours from inverted roles. Component behaviour is unchanged.

- Updated [Colors](design-system.md#studio) with the supplied Neutral and Positive mappings. Negative, Warning, Accent and Brand start with Positive’s steps on their own ramps. Saved versions, inverted colours and product themes are unchanged.

- Updated the [Colors comparison](design-system.md#studio) to show subtle, normal and strong together on each surface. The provisional light study uses step 80 for non-neutral inverted fills and 50% white for subtle inverted text and icons. Four text pairings are flagged for contrast. No product theme changed.

- Added [inverted surfaces](color-nomenclature.md#inversion-in-colors) to Colors. Each sentiment has a solid fill. Text, icon and border share adjustable white opacity scales with per-sentiment overrides. The preview shows three text levels together and checks contrast after blending. Existing command colours and dark mode are unchanged.

- Made [Voice live words](../mac/Voice/README.md#live-words) appear sooner by trying the installed dictation model first. The previous speech model remains a fallback. Review and the final transcript are unchanged.

- Kept Vocabulary editable while [Voice](../mac/Voice/README.md#paste-and-cleanup) records and transcribes. Voice now inserts into its own focused editor without sending a paste shortcut. Added window tests for focus, replacement, insertion and moving the caret.

- Labelled the [Colors](design-system.md#studio) editor as light theme. Compare text, icon and border emphasis independently on white and three named backgrounds without editing the token assignments.

- Updated [Colors](design-system.md#studio) with single-base hue creation, removal with reassignment, steps 10 through 100 and a fixed white grey-0. Compare solid and alpha borders on an attachment across surfaces. Earlier versions keep their mappings. Tint and shade curves can go below 0.7 and individual type sizes below 11px without changing shared defaults.

- Made the Voice recording panel unable to take keyboard focus. Double-tap Option toggles dictation and holding Option records until release. Shorter live caption queues reduce lag and 16 kHz mono uploads reduce the amount of audio sent after stopping.

- Added global tint and shade curves to [Colors](design-system.md#studio). Each hue can override either side independently or follow the shared value. Earlier versions keep their existing colours.

- Put the [Voice](../mac/Voice/README.md) shortcut editor and paste settings at the top of Dictation. Hold to talk now supports Control, Option and Off. Automatic paste supports terminal panes and web editors without a readable caret, while checking focus and keeping the clipboard fallback.

- Simplified [Colors](design-system.md#studio) to six generated ten-step ramps, sentiment assignments and a three-level token matrix. The light study exports its own JSON and CSS. Existing dark settings, shared defaults and earlier versions are unchanged.

- Adopted the [shared typography defaults](design-system.md#workbench-type) from the Graphite study across Workbench themes. The eight sizes are 11, 14, 16, 18, 20, 24, 32 and 40px. Relaxed leading is 1.5. Only xl follows the generator. Existing custom sizes and leading take precedence.

- Split [Studio](design-system.md#studio) into Typography, Colors and Space, followed by Icons and Components. One draft carries linked type sizes, style exceptions, custom OKLCH ramps, primitive aliases, responsive spacing and nested corners. Added a number field beside each Workbench slider, Button stress cases and Copy decisions. Existing applied settings remain under Themes.

- Added [Studio](design-system.md#studio) to Workbench Design System. Compare Ink and Linen on the composer, trace colour bindings, tune ramps, type and shared control sizes, then try the result in Workbench. Versions and their rationale stay in the current browser. JSON and CSS exports include both modes. Shared defaults and Voice are unchanged.

- Added [Ask Workbench](workbench.md#ask-workbench) on Home. Ask a question with optional, reviewed Personal entries and read the answer in place. The owner-only route uses Groq independently of the local Codex connector.

- Added [local Codex sharing](workbench.md#personal-codex-context) for reviewed Personal collection text. One code gives read-only access for an hour. Replacing or stopping a share revokes future reads. The demo only previews eligible entries.

## 2026-12-18

- Added a [guitar tuner](../mac/Voice/README.md#guitar-tuner) to the Mac trial and a standalone mobile web version at /tuner. Both analyse the microphone on the device. Added an opt-in [account history](../mac/Voice/README.md#account-history) client and a separate Supabase migration for per-user transcript storage. Recorded the approved positioning and core promise.

- Connected the [Voice sliders](../mac/Voice/README.md#from-voice-to-workbench) to the Workbench slider recipe. Widget presets now include separate edge padding and gaps, token-bound strokes, physical pixel offsets and three new signal shapes. Shared web defaults are unchanged.

- Added a [state preview](../mac/Voice/README.md#state-preview) to the Mac trial. Replay the end of a sample recording, compare insertion with an editable draft, try a vocabulary suggestion and inspect recovery paths. Each of the seven states has its own local design note.

- Drafted a [Voice for Mac launch brief](voice-launch.md) with a first audience, design states and a test for changes in meaning during dictation. The personal build is unchanged.

- Expanded the [Voice widget editor](../mac/Voice/README.md#widget) with separate word and timer typography, glass and frame controls, six waveform shapes and four word layouts. Saved styles keep their existing colours and timing.

- Added an opt-in [speaking review](../mac/Voice/README.md#speaking-review) to Workbench Voice for Mac. Compare two takes in memory, replay quiet gaps and inspect pitch, mic level and estimated pace. Review stays on the Mac. The [first experiment](speaking-review.md) checks whether the intended message comes through.

- Added [live words](../mac/Voice/README.md#live-words) to Workbench Voice. An installed English speech model drives a glass-covered pixel display. Only the final Groq transcript reaches the clipboard, input field and optional history. The preview and floating widget now share one speed control, defaulting to ¼×.

- Added a [Widget editor](../mac/Voice/README.md#widget) to Workbench Voice. It previews the actual panel with synthetic input, separate entry and exit curves, three waveform shapes, theme-specific OKLCH gradients and named presets. JSON export keeps visual experiments separate from the shared defaults.

- [Workbench Voice](../mac/Voice/README.md) now starts recording after microphone approval without a second shortcut. Cancelling or releasing a hold while the prompt is open prevents a late start.

- Added one guarded focus check for [Workbench Voice](../mac/Voice/README.md) when a web editor has not exposed its cursor yet. Recording starts without waiting for the check.

- Updated [Workbench Voice](../mac/Voice/README.md) with a waveform icon, elapsed timer, centre-out reveal and a processing wave. Extended local recording to ten minutes, added repeated-start cleanup and requested editor accessibility support for apps such as Claude.

- Gave [Workbench Voice](../mac/Voice/README.md) a bundled waveform icon and kept it in the Dock when settings close. Moved line tabs below the title and joined the selected underline to the divider.

- [Workbench Voice](../mac/Voice/README.md) now replaces text selected before dictation. If the field or selection changes, Voice keeps the transcript on the clipboard without pasting.

- Connected [approved Workbench copy](product-copy.md#learn-from-edits) to the personal product copy skill. Approvals in Writing and chat share one file. Browser drafts stay local.

- Updated [Workbench Voice](../mac/Voice/README.md) to paste at the original cursor in editors that do not support direct text writes. Added local filler removal and a time-limited Groq edit for rough dictation. Clipboard, automatic paste and optional history use the same text.

- Applied 44 [reviewed copy changes](product-copy.md) across Workbench and Voice for Mac. Empty states and errors now reflect what’s available, what was saved and what to do next. Recorded the examples and their rationale for future writing.

- Made [Workbench Voice](../mac/Voice/README.md) copy successful transcripts automatically and paste at the original cursor when possible. Removed the transcript window, moved permission guidance to Dictation and reduced the recording controls to a 4 pt gap. The thinner waveform now moves smoothly and peaks at 22 pt.

- Restored the [Workbench Voice](../mac/Voice/README.md) overlay to Graphite colours and shared square buttons. Control + Space starts hands-free dictation, tapping Control stops it, and holding Control works without switching modes. Escape cancels recording or transcription. Copy after insertion now lives in the main window.

- Separated [Workbench Voice](../mac/Voice/README.md) settings and history into a Dock window. The shortcut shows only the live waveform, cancel and stop controls while recording. Start and stop cues default to Pop and Bottle, with 14 sounds or silence for each.

- Added [Writing](product-copy.md) to the Design System, a wrapping comparison in Typography and a next step when search finds no matches.

- Added a local path editor in Design System > Icons. Apply saves the selected drawing and records the before and after paths with a reason. See [editing and review](icon-library-plan.md#edit-a-drawing).

- Added a configurable shortcut, tap or hold recording and a selectable start sound to [Workbench Voice](../mac/Voice/README.md). Voice now defaults to guarded insertion with a ten-second Copy option. Upload still asks first by default.

- Updated [Workbench Voice](../mac/Voice/README.md) with a floating microphone waveform, shared Workbench typography, icons and controls in Settings, and opt-in, searchable local transcript history. Recordings stay out of history.

- Made the Voice panel draggable by its header and kept the action buttons on screen as recording and review states change. Click Voice in the menu bar to reset its position.

- Added a local [Workbench Voice Mac trial](../mac/Voice/README.md) for short dictation. Compare review before upload and guarded insertion using Workbench colours and control sizes. No Apple membership or production deployment is needed for the trial.

- Replaced Hugeicons with 65 custom Workbench outlines. Added per-icon feedback, size and theme comparison, and JSON export in Design System > Icons. See the [library plan](icon-library-plan.md).

- Distinguish account checks, clip uploads and Groq failures in dictation errors. Log only failure codes, upstream status and elapsed time.

## 2026-12-17

- Replaced browser speech recognition with owner-only Groq dictation. Record, cancel, retry or review the transcript before sending it from the composer.

- Simplified the 14px tag and added a [Batch 04 comparison](icon-organization-details.svg) of folder plus positions and paper corners at four sizes.

- Pinned the composer across Workbench, added dismissible notifications and kept interim dictation text when recognition ends without a final result. Aligned the outlined tools, workspace selector and filled Send button at the shared medium size.

- Made Stream a conversation with grouped messages and quoted replies. Replaced the separate Note mode with inline formatting and draft saving. Simplified Library to one list with a filter.

- Reorganized Workbench around Home, Stream and Library. Added search over the current view, entry collections and a capture-first Home using the shared controls. Replaced voice recordings with editable browser dictation.

## 2026-12-16

- Verified the applied Menu settings against the built-in defaults, documented the three sizes and added a regression test for the preset. Moved the roadmap to consistency across Workbench.

- Adopted the saved square Tooltip and Slider presets. Added an action Menu playground and theme shortcuts for making a copy or exporting CSS and JSON.

- Adopted the saved Input sizes in Search and the inline note link editor. Added Tooltip and Slider playgrounds, shared icon hints and a native range control for component settings, typography and theme editing.

- Added the [Batch 04 file and organization study](icon-organization.svg) with eight drawings at four sizes. Recorded the proposed folds, folder states and stack spacing in the [icon library plan](icon-library-plan.md#batch-04).

- Added a single-line Input playground with paired light and dark previews, editable size and type, icons, colors, motion and interaction states. Applied Input settings now style Theme name and Button's sample label. Line tabs now default to small with 2px of extra line gap.

- Added the [Batch 03 common action study](icon-actions.svg) and documented the object names, size adjustments and open choices in the [icon library plan](icon-library-plan.md#batch-03).

- Adopted the applied line-tab presets. Added per-tab icons, placement and per-size controls for icon sizing, icon gap and extra space above the underline.

## 2026-12-15

- Added the [Batch 02 navigation study](icon-navigation.svg) with fourteen drawings at four sizes and recorded the proposed construction rules in the [icon library plan](icon-library-plan.md#batch-02).

- Adopted Select for Design System fields and separated trigger chevron spacing from the other icon gaps. Added editable line tabs to component navigation and fixed indicator positioning on spacing changes.

- Recorded the preferred symbol proportions and an actual-size comparison method for close icon decisions.

- Added Components / Select with paired interactive previews, saved decisions and contrast checks. Applied it to the composer destination. Recorded the [Workbench plan](roadmap.md#workbench-plan).

- Made icon-only buttons and individual tab segments square, including their loading and selected states.

- Unified button and tab track heights at 24, 28 and 32px. Both editors tune the same height per size. Existing component settings keep their spacing, icons and type.

- Adopted the tuned tab sizes and small workspace filter with leading icons. Selection now uses bg-neutral-strong with hover and press overlays. Saved references migrate without changing the strong color binding.

- Recorded the eight-batch icon library plan and started the ten essential symbols with two drawings per symbol for review.

- Added independent small and large tab settings alongside existing medium edits. The workspace filter supports per-option icons and label, leading, trailing and icon-only layouts. Added text-strong as a neutral color independent of font weight.

- Added a manual Loading switch to the Button preview. Added editable segmented Tabs with shared selection motion, contrast checks, keyboard support and live light and dark examples using the workspace filter.

- Refined the 18px icon studies with a centered capture plus, a larger search lens, wider swatches and more space between the settings tracks.

- Removed simulated loading from the Button prototype and added independent leading and trailing icon pickers. Shared Workbench buttons now transition between sizes and content changes with reduced-motion support.

- Documented the Crisp with arcs icon study, sidebar sizing preferences and pixel alignment checks. Added editable 18px reference drawings, including a doorless house. The application icons are unchanged.

- Adopted the tuned 28, 32 and 44px Button presets with square corners, a subtle outline and 99% press scale. Applied the shared component to sign-in, composer commands, View all and Design System resets.

- Added Button to Workbench Design System with editable sizes, typography, semantic assignments and motion. Solid actions use neutral inverted colors. The playground compares both modes and checks contrast, including interaction states.

- Set Workbench `text-xs` to 11px and lowered its editor minimum to match. Explicit size overrides remain in place.

- Adopted the locally tuned type scale, sidebar styles and neutral curve as Workbench defaults. New theme libraries include editable Brown. Shared neutral fills now start at bg-neutral, followed by subtle, normal and strong. Hover and press use composited opacity layers. Older browser assignments migrate on read.

- Added Composer to Design System with independent input and control typography, shared role assignments, Capture and Note state previews, and contrast checks across themes.

- Replaced Workbench's named typography recipes with an editable text scale, weight and line-height modifiers. Sidebar title and rows use these choices directly. Existing browser overrides stay active until replaced.

## 2026-12-14

- Replaced the generic surface editor with sidebar decisions that use shared roles directly. Added light and dark state previews, composited contrast checks, role usage, and a grouped color wall with neutral ramp control. Removed the redundant side toggle from the draggable inspector.

- Made Workbench typography, primitive colors, mode bindings and compatible surface assignments editable. Apply checks all saved themes in both modes; Appearance remains a picker.

- Restored live typography, semantic color and sidebar icon references beside Themes. The development popover can be dragged and resized.

- Simplified Design System to named themes. Appearance only selects a theme, the development inspector is read-only, and previous browser settings are retained.

- Moved Design Lab into Workbench. Design System and Settings share a color engine, saved directions include appearance, and the development inspector previews changes without saving. The former public lab now redirects to Workbench.

- Workbench entries now open in a read-only preview. Editing is explicit, so reading a saved entry leaves the composer untouched.

- Adopted Compact for Workbench, fixed the full-height sidebar and introduced eleven original navigation icons.

- Added the Workbench home, workspace filters, bottom composer, rich notes, drafts and private attachment support. Existing installations need the Workbench media migration.

- Gave the homepage stories a shared introduction and interest labels. Inactive tags widen slightly on hover; the active tag controls playback.

- Added a hand-drawn PR-4E with six playable strings, and a story selector with in-tag timing, manual pause and temporary pauses during interaction.

- Added the interactive DualSense to the homepage gaming story, with a drawing fallback and a dedicated preview at `/?story=ps5`.

- Defined continuous thumbstick contours in Hidden line and removed the whole-controller click response from that view.

## 2026-12-13

- Made controller seams follow visible part boundaries, with fractional stroke coverage for fine lines at different viewing angles.

- Switched Hidden line in the illustration lab to the supplied DualSense mesh with depth-tested contours, full horizontal rotation and adjustable part separation.

- Added a standalone DualSense illustration lab with six rendering styles, saved composition controls and replayable GSAP motion.

- Redrew the Nikon, replaced the hero progress strip with an interactive story tag, and added full-width Corners and adjustable separator lines.

- Added saved Corners composition controls, optional frames, uppercase sequence tags and rolling action labels. Refined the book, camera and guitar drawings.

- Added Corners and Stack hero compositions, returned actions to neutral and moved Pixel motion behind the Type greeting.

- Added an optional Pixel greeting, equal hero actions with orange or neutral accents, a fading illustration grid and separate book and PS5 stories without morphing.

- Added a quieter Type intro, framed and diagonal layouts, fixed action slots and keyboard-aligned object projections. Updated the homepage headline defaults.

- Made Matrix open cell by cell with a sentence-case shimmer. Added a ruled diagonal hero, story-specific copy and actions, index access, timed story steps and dimensional line studies.

- Added Field, Matrix and Inventory intro studies with optional browser time. Added illustration tags, a shared guitar and camera transition, and an interactive lat pulldown.

- Added a replayable square intro with local greeting, timing and easing controls for new and returning browsers. Paired full-screen hero titles with the illustrations, including a single-cutaway guitar.

- Replaced the count with rotating greetings and a square reveal. Added personal hero drafts, negative tracking, illustrated stories and a browser-local first or repeat visit action.

- Swapped the dial for a square opening wipe with plain numerals. Added interactive interface and cursor studies with local illustration placement, copy and action choices.

- Added browser-local hero copy and type controls, left alignment, clipped outline actions and square index bullets.

- Switched the homepage to grayscale, plain first-name identification and technical line drawings of instruments and keyboard switches.

- Added a skippable opening animation, interactive line drawing, clipped action and numbered homepage index. Draft writing and a type collection sit alongside projects and latest updates.

## 2026-12-12

- Restored the standard capital I, retaining the curled lowercase l. Tried a conversational homepage opening with a playable Signal Field before projects, writing and personal updates.

- Refined the homepage into a compact personal index, with a halftone signature, paired activity rows, project illustrations and writing.

- Added a local Discord listener (`npm run discord:watch`) for the configured user's PS5 games. The homepage reads the last observation from ignored local storage, not from a hosted service.

- Replaced the embedded Spotify player with a compact track link showing album artwork, title and artist.

- Updated the homepage bio and social links, featured Clueso Design and the brand article, and embedded the latest Spotify track.

- Removed the top navigation from the homepage and its Lab preview. Contact remains in the footer.

- Added a local Spotify authorization command and a cached last-track feed. PS5 activity is manually curated in home-update.ts. Both rows stay hidden without data.

- Added a dated homepage update with an optional last track. The homepage and Lab preview share a dark neutral palette and 15px, weight 350 body type.

- Removed the portrait from the homepage and its Design Lab preview.

- Built one homepage for the public route and the Lab Website preview. Linked Signal Field and Color in context to the working experiments, added three draft notes and reused the signal renderer.

- Moved Context settings to a reusable floating controls panel that stays accessible while scrolling. Desktop users can switch sides without changing the comparison.

- Added a three-way Context comparison: original ink, harmonised ink and an optimised fill with tunable contrast and ink polarity. The experiment leaves shared tokens unchanged.

- Added a Context experiment in Foundations. Compare fixed, alpha and locally adjusted ink on the same reading sample. Unmapped fills are marked Trial. Contrast bands, divider adjustments and disabled styling are local to the experiment.

- Repaired retired neutral labels in previously migrated Lab drafts and saved directions. Preserved custom overrides independently. Replaced nested preview toggles with one divided bar using the shared selection, hover, press and focus colors.

- Consolidated neutral background choices into subtle, normal and strong. Component names are usage examples, not additional default colors. Kept explicit interaction states independent.

- Replaced elevation and page-specific color names with emphasis and purpose in the Lab. Migrated shipped names in saved directions without changing their colors or custom names.

- Unified solid neutral surfaces on the editable grey ramp. Kept text and dividers relative to their background, separated pressed and selected tabs, and added surface and state comparisons to Surfaces & usage. Saved custom mappings stay intact.

- Switched the shared UI icon component to Hugeicons Free pending original drawings. Consolidated the brand ramp around Periwinkle at purple-500, with darker steps for solid actions. Removed extra accent presets and the multicolor signal gradient.

- Standardized UI icons on Lucide and retained the searchable icon gallery. Retired family comparison, upload and trial loading from the Lab. Overused Grotesk keeps its typesetting and OpenType controls.

- Added 12 stylistic sets and five character variants to Color Study, plus a two-family Compare view. The optional local trial route reads Regular and Medium WOFF2 files from an extracted Displaay download configured via LAB_TRIAL_DIR in .env.local. Production does not serve these files.

- Adopted Overused Grotesk for titles, body, controls and study previews. The site and Lab default to a curled lowercase l (ss02) and serif capital I (ss11) to distinguish I, l and 1.

- Bundled Overused Grotesk Variable with its OFL license. System fonts now checks for original Matter, Helvetica Now Text and Neue Haas Grotesk Text separately from Matter SQ Trial.

- Added Matter SQ Trial Regular to the local-only system font check. Bundled Latin variable Hanken Grotesk and Schibsted Grotesk with their OFL licenses for comparison.

- Added editable Studio button layers, live and held interaction states, and a local Inter variable font with its OFL license. Button settings persist in the study; preview state is temporary.

- Added Studio to Color Study: a halftone signal generator with PNG export, paired themes, and flat or dimensional buttons. The finish stays local to the study.

- Added Electric, Periwinkle and Orchid to Color Study. Electric starts new studies without changing saved colors or the public site.

- Added a monochrome baseline and four purple studies with separate light and dark OKLCH controls. These experiments stay in the Lab.

- Fixed live tracking on study headlines and paragraphs. New studies start with violet. System fonts checks eight shortlisted families on request, without uploading fonts.

- Added single-theme reading studies with two essays, custom copy, three compositions and a shared typeface. The font picker previews on hover. Typesetting settings persist with the local direction.

- Added brand-tinted OKLCH neutrals and independent type specimens to the Lab. Added 18 Latin regular faces from Fontsource with adjacent OFL licenses. User-attached fonts stay in the active tab.

- Linked interactions across Color Study samples. Added OKLCH neutral lightness, fixed versus matched divider contrast and selectable text measurements.

- Added a sandbox color study with independent light and dark examples, contextual text and dividers, and browser-local study settings. Production tokens remain unchanged.

- Recorded the Day 1 prototype, launch boundaries, proposed migration, Design Lab audit and UI skill inventory.

Notable changes to Workbench will be documented here.

This project does not have released versions yet.

## 2026-10-17

### Added

- Added an Aileron/Aspekta comparison with shared weight, size and specimen controls and live application to font roles. Aileron's missing native 500 face is explicitly identified.
- Added keyboard-accessible segmented and underline tabs with editable part/state semantic bindings and explicit mode references.

### Changed

- Restored Aileron as the default, with body 400 and requested title/label weight 500 (Aileron resolves that request to its available 400 face).
- Unified imported solid neutral definitions under a mode-independent grey-number scale without changing raw values or stable IDs; separated alpha overlays and retained legacy definitions.
- Documented the distinction between layout roles, interaction roles and component recipes. Added persistent neutral selection independently of floating surface roles.

### Verification

- ESLint, 25 design-system tests and production build passed. Checked font switching, keyboard tabs, desktop dark mode and mobile layout in the local preview.

## Format

Use reverse chronological order within each section.

Group changes under:

- `Added` for new docs, features, content types, or capabilities.
- `Changed` for updates to existing direction, structure, or behavior.
- `Fixed` for corrections.
- `Removed` for intentional removals.

When releases begin, use version headings:

```text
## [0.1.0] - YYYY-MM-DD

### Added

- Added a shared Supaste-inspired top-edge navbar with curved shoulders, responsive navigation, and token-driven inverse colors for the homepage and Design Lab.
- Added shared Text, Icon, Stack, and Container atoms and a Foundations specimen view.
- Integrated Ajinkya's Tweak icon assets in the lab and homepage using a shared color-inheriting icon component.
- Loaded Aileron Thin and Light weights and added independent dark semantic color editing.
- Added the editable OKLCH Color Wall, named neutral and brand ramps, per-stop contrast readings, and shared starter brand mappings.
- Added locally hosted Aileron fonts and a black/white starter with accent #5A47D7.
- Added design system foundation documentation and Color.js for color conversion, gamut mapping, and contrast.
- ...
```

Until then, keep current work under `Unreleased`.

## Unreleased

### Added

- Switched the working direction to locally hosted Aspekta Variable, with its OFL license and exact 450 weight support.
- Removed the Design Lab page grid and added a saved, theme-aware Patterns foundation with CSS export.
- Added a consistent public color vocabulary and in-app nomenclature guide, retaining compatibility aliases and existing color values.

- Updated the working typography direction to body 400, titles and labels 450, and zero body tracking; documented Aileron's static-weight fallback.
- Fixed preview tracking and label-weight bindings, scoped body inheritance, and label Text recipes; allowed single-unit weight adjustments.

- Adopted Interfere's observed light/dark neutral solid and alpha scales with raw values, surface/control bindings, provenance, and the retained Radix license.
- Added an explicit neutral-control state strip and static/adaptive semantic color behavior in Mappings.
- Added static white/black definitions, fixed white labels for solid actions, and contrast-tested default/hover/pressed fills.
- Added alpha-preserving OKLCH edits and composited contrast calculations, plus tests for the new palette, migration, static bindings, and action states.
- Added a Surfaces & usage foundation page with a working contextual specimen, editable light/dark contracts, and keyboard-dismissable raised disclosure.
- Added a typography specimen workbench, recipe inspector, custom definitions, independent device-tier base/ratio generation, and shared weight/leading modifiers.
- Added responsive Text recipes driven by viewport or preview-container width, with portable CSS and JSON exports.
- Added tests for additive foundation migration, surface aliases, responsive scale generation, invalid settings, serialization, and rename safety.
- Added five physical OKLCH ramps (grey, purple, red, green, amber), independent sentiment-family bindings, connected visual token mappings, usage search, staged edits, and light/dark contrast previews.
- Added grouped component sidebar navigation and token-driven sentiment alert specimens.
- Added Ajinkya's supplied halftone portrait to the homepage.
- Added tests for physical ramps, sentiment reassignment, explicit theme pairs, contrast, and migration of authored definitions.
- Added an editable raw-value, definition, and semantic token model with stable-ID references, rename validation, independent light/dark color bindings, title/text recipes, and shared spacing mappings.
- Added foundation navigation, searchable Tweak icons, base-and-ratio type generation, spacing generation, and a separate Components specimen tab.
- Added focused tests for preset migration, renaming, palette propagation, type composition, and CSS references.
- Documented a Tailwind and shadcn-informed naming direction for foundation scales, semantic pairs, typography recipes, spacing, and layout, without migrating existing presets.
- Added a Design Lab route for live token editing, preview specimens, browser-saved presets, rationale notes, and JSON/CSS export.
- Added the first editorial homepage surface with a living practice index, current-focus notes, responsive navigation, and a compact contact footer.
- Added project-local interface-polish and OKLCH color-system skills to guide ongoing design-system work.
- Added Sprint 1 platform foundation with Next.js App Router, TypeScript, Tailwind, shadcn/ui conventions, next-themes, absolute imports, and basic linting.
- Added minimal running-state homepage.
- Added semantic light and dark design tokens for future design system work.
- Added `docs/context.md` for current project context.
- Added the Workbench design manifesto for Sprint 1 design direction.
- Added engineering principles for future implementation work.
- Added clearer roadmap exit criteria.
- Added changelog format guidance.

### Changed

- Replaced the inverse capsule navbar with a normal flat, full-width, theme-aware header shared by the homepage and lab.
- Activated the new neutral appearance once per working direction while retaining saved source presets, colored ramps, custom names, and typography.
- Introduced page, shell, surface, raised, sunken, and control vocabulary while preserving saved references and custom names; neutral buttons now use semantic hover and pressed fills.
- Collapsed mobile foundation navigation and scale settings to leave more room for specimens, and made device-preview sizing immediate for inspection.
- Separated physical color definitions from semantic purpose names, with graph-version migration that retains custom values, names, and independent mode bindings.
- Replaced automatic ramp reversal with usage-specific recommended light/dark mappings and contrast-aware action defaults.
- Removed inset vertical content rails and replaced the floating token editor with foundation-specific editing in the Design System tab.
- Made inverse surface/text roles swap with the theme, removed shadows, and refined the Design Lab with a finer grid and faint structural content borders.
- Anchored the darkest neutral at #18161E, made typography weights token-driven, and migrated unchanged saved starter values while preserving custom edits.

- Reworked the semantic color tokens in OKLCH and refined light and dark themes around a warm editorial palette.
- Updated site metadata from the internal Workbench placeholder to Ajinkya’s public identity and archive description.
- Strengthened Workbench's foundation docs so the repository reads as a long-term product system, not a website scaffold.
- Captured Workbench context, including `ajinqya.com` as the first product and the long-term ecosystem direction.
- Added product, design, content, engineering, and collaboration philosophy to the foundation docs.
- Established the repository as the documentation-first foundation for Workbench.
- Added product documentation for vision, roadmap, design principles, content model, architecture, and changelog.
- Added collaborator guidance in `AGENTS.md`.

### Fixed

- Allowed renamed tokens to reclaim their own public aliases without allowing self-referencing consumer aliases.
- Made the navbar surface, text, shoulders, and primary action follow active theme tokens instead of always-dark inverse colors.
- Prevented hydration mismatches when the Design Lab loads saved browser directions and themes.
- Switched the public homepage to text with the greeting intact. Added `/workbench` capture, searchable notes, local development preview and Google sign-in with an owner-only database policy.

