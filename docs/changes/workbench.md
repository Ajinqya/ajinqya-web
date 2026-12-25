# Workbench web

[All projects](../changelog.md#projects) · [Workspace guide](../workbench.md)

## 2026-12-25

### Added

- **Find time for a to-do** Today suggests a time that works across your calendars. Choose Schedule to review it or Maybe later to try another to-do. <!-- preview: daily-plan -->

### Changed

- **Keep your calendars connected** Connect your personal and work accounts once. Open Schedule on any signed-in device to find time across both calendars and choose where to add the event. <!-- preview: calendars -->

## 2026-12-23

### Added

- **Plan today** Turn part of a thought into a to-do, find time on your calendar and reflect when you finish. Home also brings back a visual from Taste. <!-- preview: today -->
- **Ask in one step** Use Cmd/Ctrl+K to ask a question. Workbench finds relevant matches for each follow-up and keeps the sources with each answer. Pending to-do counts stay on this device. <!-- preview: conversation -->
- **Keep replies together** Open Thoughts as a stream, list or graph. Answer a daily question from Luna to keep the question and your reply with the original thought. Use Give feedback in search to save an idea for Workbench. <!-- preview: threads -->

## 2026-12-22

### Added

- **Save to Stream from Chrome** Hover over an X post, Pin or YouTube video and click Save to keep it in your Personal Stream. Type or dictate a thought inline or tag it #taste to review later. No Workbench tab needs to stay open. See [Chrome setup](../workbench.md#chrome-capture). <!-- preview: chrome-capture -->
- **Save a link and write why** Taste finds the title and cover when the page shares them. You can save straight away and change the title later. <!-- preview: taste-preview -->

### Fixed

- **Recognise each update by its illustration** The picture in New in Workbench now matches the feature. Open it to find the same drawing in the changelog. <!-- preview: illustrations -->

### Changed

- **Simpler icons in Workbench** Taste keeps the tongue and a single curve for the mouth. Graph, the block grip and sound previews now use the same strokes as the sidebar. <!-- preview: sidebar-icons -->
- **Share to Taste from iPhone** Choose Save to Workbench, add what you like about the link and save it to Taste or send it to your Personal Stream. <!-- preview: taste-share -->

- **Write in Profile** Edit Taste, Writing and Speaking with the note editor or Markdown. Find Taste by its tongue icon in the sidebar. <!-- preview: profile-editor -->
- **Browse Taste** Scan a masonry grid, filter by note status and sort by date or title. Read or write why you saved a reference inline. Open the thumbnail for a larger view, Edit and Delete. See the [shared labels](design-system.md). <!-- preview: masonry -->

### Added

- **Keep your favourite references in Taste** Collect images, videos, typefaces, songs, films and articles. Import a folder, add why you like each reference and find the ones you want to revisit. Your Taste Markdown stays in Profile. <!-- preview: taste -->

- **Recover deleted entries** Confirm before deleting one entry or a selection. Open Archive to restore notes, drafts and memories with their attachments for 30 days. <!-- preview: archive -->

- **Navigate a note** Hover over a tick on the left to preview one section at a time. The preview glides between ticks as you move the pointer. Click the tick or its preview to jump to that heading. <!-- preview: outline -->

### Changed

- **Read long titles** Shortened note titles stop at a word boundary when possible. Hover to see the full title in the page or preview. <!-- preview: title -->

## 2026-12-21

### Added

- **Find your way back** The outlined Back button names the return destination. The note title and save status are easier to read. <!-- preview: back -->

- **Tune note typography** In local development, open Writing layout to adjust the font size and line height of H1, H2 and paragraphs independently. <!-- preview: leading -->

- **Arrange a note** Align resized images left, center or right. Click or right-click a grip to duplicate, move or delete a block. Use Turn into to switch between headings, paragraphs, lists, quotes and code. Gradient guides show where dragged blocks will land. <!-- preview: blocks -->

- **Open a note as a page** Click anywhere in a note on its page to edit it. Changes save automatically. Type `/` for formatting commands in the Workbench menu. Choose Open as page in the composer to keep writing a draft with its formatting and attachments. <!-- preview: page -->
- **Write longer documents** Insert headings, dividers and media with the slash menu. Stack text and media inside columns, move blocks between them and drag the dividers to resize. New pages fill the writing area and grow as you type. The editable header title follows the first H1 until you rename it. Dictate, Delete and Send stay at the bottom of the page. Drag a paragraph between bullets to add a list item. In local development, adjust the page and text widths separately in Writing layout. Switch workspaces with Cmd or Ctrl + Shift + L. <!-- preview: columns -->

- **Refine your profile** Review suggestions from Personal notes and keep editable Markdown pages for taste, writing and speaking. <!-- preview: profile -->
- **Try the new controls** Open Textarea, File picker, Modal and Avatar in Design System. <!-- preview: controls -->
- **Remember why you saved it** Open Profile from your account to collect links, images, videos and thoughts in Memory. Add what caught your eye now or come back later. <!-- preview: memory -->

- **See what you saved** Stream shows public previews for Instagram, X, YouTube and Pinterest. Tap a related thought below a post to open it. <!-- preview: post -->

- **Share a link from your iPhone** Use Save to Workbench in the share sheet, add a thought and tap Send. <!-- preview: link-share -->
- **Find related thoughts** Open Graph to explore suggestions, follow replies and link notes. Home shows related passages and a morning review of unfinished Personal entries. <!-- preview: graph -->
- **Clean up Stream** Delete one entry or select several and confirm together. <!-- preview: cleanup -->

### Fixed

- The writer follows the caret smoothly and keeps list grips clear of markers. Blocks glide into place and images stay at their original size during a drag. <!-- preview: caret -->

- The block menu opens beside the grip with the Workbench background, border and text colors. <!-- preview: block-menu -->

- Undo restores an image, its size, alignment and caption after deletion, even after autosave in the same editing session. <!-- preview: undo -->

- **Read the whole button** Long notes leave room for Review. Buttons keep their labels visible in narrow layouts. <!-- preview: button -->

- **Share one Reel** Workbench recognizes a Reel shared with a caption, repeated link or extra URL encoding. <!-- preview: reel -->

- **Account stays in view** Changelog, Design System and Account stay at the bottom of the sidebar. On shorter screens you can scroll through collections and feature previews without losing those controls. <!-- preview: account -->

### Changed

- **Write on your phone** Tap the page name to switch views. The composer has larger controls and follows the keyboard. Return adds a line and Send saves your message. Links use the brand colour. <!-- preview: keyboard -->

- **Capture without picking a workspace** Workbench sorts new entries into Personal or Clueso on your device. Edit an entry to correct a guess. Replies follow the original entry. <!-- preview: sort -->

- **Find an open preview** The browser tab shows the name of the Design System page you’re viewing, such as Tabs or Color Picker. Changelog has its own title too. <!-- preview: tab-title -->

- **Browse new features one at a time** Use the arrows in New in Workbench to flip through illustrated previews. Choose a preview to read the full update. Every entry now has its own illustration and more space around it. Hover over a drawing to see a detail move. <!-- preview: carousel -->
- **A new default avatar** The sidebar and its Studio preview use the avatar generator’s starter portrait by default. <!-- preview: portrait -->
- **Shared spacing and motion** Workspace messages and dialogs follow the shared surface radius. Workspace and Studio spacing and motion use the same foundation values as the public site. <!-- preview: spacing -->

## 2026-12-20

### Added

- **A changelog for every project** Open an update from New in Workbench in the sidebar, or browse the full Changelog by project and change type. Dismiss the card and it’ll return with the next feature. <!-- preview: sheets -->
- **Make your own avatar** Choose a photo in Account or build a Grid avatar from scratch. You can try a few looks before changing your picture. <!-- preview: avatar -->
- **A sound when you save** Turn on UI sounds in Account to hear when you save an entry or move between views. <!-- preview: sound -->

### Fixed

- **Cleared messages stay cleared** Delete the text in the composer and its recovery copy goes away too. If a reply would move unsent text or files to another workspace, Workbench asks first. <!-- preview: erase -->

### Changed

- **Notifications take up less room** Messages stack above the composer. A fill shows how long each one will stay, and anything that needs your attention can stay until you dismiss it. <!-- preview: toasts -->
  - Toasts use 8px of left padding with a leading icon and 12px without one.
  - Toasts stack compactly by default. Timed messages fill from the left with `bg-neutral-subtle` until they disappear. Persistent messages wait for dismissal. Adding detail keeps the icon and dismiss button aligned with the first line.
  - Made Toast more compact with a smaller icon, square corners and a lighter shadow. A flag marks errors and a circled check marks confirmations.
- **Small cues for scrolling and keyboard shortcuts** A fading edge tells you when there’s more to scroll through. Shortcuts look the same in Search, tooltips and menus. <!-- preview: keys -->
  - Shared [Scroll area](../design-system.md#scroll-area) across the workspace, lists, menus and Studio. 32px fades indicate overflow while scrollbars stay hidden. Single-line fields keep a steady fill while active. The composer keeps its resting border and fill when focused. Keyboard navigation retains a focus ring.
  - Search, tooltips and menu actions display shortcuts using the shared KBD component. See [Design System](design-system.md).

## 2026-12-19

### Added

- **Ask a question about your notes** Open Ask Workbench on Home. Pick the Personal entries you want to include and review them before sending your question. <!-- preview: ask -->
- **Share a collection with Codex for an hour** Choose which Personal notes to share with local Codex. It can read the text you’ve reviewed for one hour. <!-- preview: share -->

### Changed

- **Graphite light across Workbench** Home, Stream, Library and Design System now open with the same colours and type. <!-- preview: theme -->

## 2026-12-18

### Changed

- **See where dictation stopped** If a recording fails, the message tells you whether the problem was checking your account, uploading the clip or transcribing it. <!-- preview: alert -->

## 2026-12-17

### Added

- **Three ways to find your notes** Start on Home, read the conversation in Stream or browse your collections in Library. Search works across all three. <!-- preview: library -->
- **Reply without losing your place** The composer stays in reach as you scroll. Quote an earlier message, format selected text or save a draft in Library and finish it later. <!-- preview: reply -->
  - Added quoted replies in Stream and inline formatting in the composer. Save unfinished messages as drafts in Library.
  - The composer stays in reach as you scroll.
- **Speak your next message** Record a message and review the transcript before sending. If transcription fails, you can try again. <!-- preview: dictate -->
