# Private Workbench

See the [Workbench plan](roadmap.md#workbench-plan) for current priorities.

Development without credentials stores entries in this browser on this origin only. No login, encryption, backup or automatic migration. Use test content. Production disables that fallback. Never store credentials or identity documents here.

## Connect

1. Create a dedicated Supabase project. Run [workbench.sql](workbench.sql) once in the SQL editor. The placeholder UUID grants nobody access.
2. Enable only [Google sign-in](https://supabase.com/docs/guides/auth/social-login/auth-google). Put the OAuth secret in Supabase only. Register the Supabase callback with Google. Allow exact redirects for http://localhost:3000/workbench and later https://ajinqya.com/workbench in Supabase.
3. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local and restart development. Never use a service key. Sign in once with your personal Google account. Access should be denied.
4. In Supabase Authentication, verify your exact email and Google identity. Copy that user's UUID. Rerun only the function definition from the SQL file, using CREATE OR REPLACE FUNCTION and replacing the zero UUID with your own. Disable new signups. Reload.
5. Save and retrieve a test note in a second browser. Verify a signed-out browser and a different account cannot read or write rows. Check sign-out. Notes refresh on reload; concurrent edits require manual reconciliation.
6. Set the same two public variables on Vercel before building. Register the exact preview callback in Supabase and test before changing Framer DNS. Review dependency advisories and existing lab routes before launch. The public activity integrations have separate configuration.

## Taste and Profile

Open [Taste](/workbench#taste) from the sidebar or phone navigation. Add a reference by title, link, image or video. Choose a category, write what you like now or use Missing notes to come back later. Separate collection names with commas. Search matches titles, observations, links, filenames, categories and collections. Board links open on Pinterest. Workbench does not copy linked pages or import pins.

Import folder previews the file count and size before saving. Each image or video up to 20 MB becomes a reference in a collection named for its containing folder. Hidden paths are ignored. A repeated import skips matches on collection folder, filename, size and modification time. This is a quick repeat check, not a comparison of file contents. Import saves one file at a time. After a failure, reload and select the folder again. The Taste grid downloads videos only when you open them.

Share a link and add what you like. Use Edit title to give it your own name. Taste looks up public titles and thumbnails in the background, including for existing links when you open the grid. A private page or a site that blocks previews may show just the domain. Your title and uploaded files take precedence.

Apply [the preview cache](workbench-taste-previews.sql) after the entries setup. The owner-only cache stores titles and image URLs separately from observations. Taste checks for updates after a day and retries a broken thumbnail once per visit. Workbench requests the public page or provider metadata with the link alone. Your browser loads the image from its host.

Taste places the next reference in the shortest column. Choose newest first, oldest first, recently updated or title order. Filter by note status, category or collection. Category counts reflect the other filters. Read why expands the observation in place. Write why opens an inline note field. Open the thumbnail (or title for a reference without media) to inspect, edit or delete the reference. Filenames stay off the cards.

For a design session with authorised private access, read the signed-in owner's active Profile entry with `meta.memory.page` equal to `Taste`. The Markdown is in `meta.memory.observation`. Use the same owner's active references without a page for supporting observations. Treat the page timestamp as a starting point for review. Save approved edits through Profile with its revision check. There is no background rewrite.

**From your notes** shows sent, top-level Personal notes in the Taste or Memory collection, notes with `#taste` or `#memory` and common phrases such as “I prefer” or “I love”. Review and save a copy of the text and first link. Attachments stay with the original. Later edits are independent. Deleting the copy makes the source eligible again.

Open Account → [Profile](/workbench#profile) for your evolving self-description. **Taste, Writing and Speaking** open in the note editor. Type / for blocks or select text for formatting. Markdown switches to the source and Note returns to the formatted view. Saving a formatted note keeps the document alongside its Markdown. Columns export in reading order. Editing the Markdown directly replaces the layout. The [development demo](/workbench/demo#taste) has sample covers and profile notes that reset on reload. Save keeps one revision-checked entry per page. Download .md exports the current text, including unsaved edits. They start blank. Existing design rules, reviewed copy examples and Voice takes stay in their respective projects. Nothing here automatically updates a skill or shares your preferences with a model.

**Across devices**, sign in to the same hosted Workbench account and check that Profile shows Supabase. Reload to see changes made elsewhere. If a save conflicts, copy your edits before reloading. This browser only means the preview stores data on that origin. There is no automatic upload of local entries.

Memory uses the same owner account, entries table and private bucket as other captures. Apply the media setup below before using it. Taste reads previous references from the same metadata without migrating or rewriting them. Only records with a page name appear in Profile. The required body contains only “Memory” so scheduled note processing does not index the observation. The client excludes memories from ordinary entries and collection sharing. Search includes saved reference text only when you enable all saved text in Luna. This is a view boundary within the same account. Only use test content in local preview.

## Changelog

Choose [Changelog](/workbench#changelog) in the sidebar to browse all five project histories. Filter by project, change type or both. Switch back to Home or Thoughts to continue writing.

New in Workbench shows one of the three latest Workbench additions in the expanded sidebar. Use the previous and next buttons or the left and right arrow keys while the card has focus. Choose the illustration or headline to read the full entry. Dismiss the card to hide it in this browser until the leading feature changes. Put new features first within a day and keep published headlines stable because the date and headline identify each link. Reload Workbench to pick up new entries.

Write each update as `- **Headline** What changed for the reader.` Indent supporting bullets by two spaces to keep technical details in the file. Add one top-level bullet per update under a `## YYYY-MM-DD` heading in the relevant [project file](changelog.md#projects). Use `### Added`, `### Changed`, `### Fixed` or `### Removed` to group entries. Without a group, the first word sets the type if it matches a category. Other entries default to Changed. Keep each bullet on one line. Links appear as plain text on the page.

Give each update its own drawing of the feature or action. Register a new name in [previews](../src/lib/changelog.ts), add the [drawing](../src/app/workbench/feature-preview.tsx) and end the bullet with `<!-- preview: name -->` using that name. The sidebar and changelog share the illustration. The marker stays out of the text and link. Run `node --test tests/changelog.test.mjs` to catch missing, unknown or repeated markers across all five histories. The stack of release notes remains a fallback for incomplete data.

Hover over an illustration or the sidebar card to move one detail. The drawing returns to rest when the pointer leaves. Touch and reduced motion keep the illustration still. [Browser checks](../tests/changelog-flow.mjs) cover both surfaces.

The workspace loads the project files once when it opens. The shared log stays separate to avoid duplicate entries. Production requires the workspace owner and includes the files from the deployed revision. Development previews use repository notes only.

## Home and captures

Run [workbench-media.sql](workbench-media.sql) once after the owner function and entries table exist. This adds a metadata column and an owner-only private file bucket (20 MB per file). Check that no broader storage policies apply. Existing entries default to Personal. Clueso and Personal are internal classifications within a single account. Both appear together in Workbench. Sharing checks still exclude Clueso. Do not upload employer data without authorization.

Account lets the owner add, change or remove a photo. Choose a JPG, PNG or WebP up to 10 MB. Workbench centre-crops it in the browser and stores only a 256px square in the private bucket under `avatars/<account>/<random id>`. Account metadata holds the random id. Publish the new reference before removing the old file. A lost response can leave an unused object. Local development without cloud storage uses IndexedDB. Demo photos last only for that preview. Missing, removed or unreadable photos fall back to the same local Grid portrait that opens in Create avatar. The default requires no upload or account identifier.

Home follows India Standard Time. The greeting changes on reload and across parts of the day. The composer saves directly to Thoughts. Choose View in the confirmation to open the saved thought or keep writing on Home.

### Today

Use Add to-do on Home to start from scratch. In a saved thought, select words and use the checkmark in the selection toolbar or floating bar to start one to-do with that text.

With no text selected, Create to-do in the floating bar or thought menu opens Review to-dos. Workbench looks for bullets, numbered items, unchecked boxes and short actions locally. It skips checked items and matches to existing to-dos from that thought, including completed ones. Edit, remove or add rows, then choose Add to Today. Closing the dialog leaves everything unchanged.

Each to-do links back to its original thought. The thought stays intact. Each to-do has its own title, planned day, optional deadline in IST and estimate in minutes. Clear the planned day to leave it unscheduled. Today includes unfinished items planned or due by today and items completed today. All to-dos also includes future, unscheduled and earlier completed items.

Check a to-do to complete it. You can record what felt rewarding and how long it took, compare the time with your estimate or close the form and come back to Reflect. Uncheck to reopen it. Completed in the past 7 days includes today and the previous six days in India. Only Delete moves an item to Archive.

From your thoughts shows one suggestion at a time. Use the previous and next arrows to browse without dismissing an idea or creating a task. Local rules look for commitments, product feedback and goals in sent thoughts. Create to-do lets you review the suggested step. Answer attaches the question to the composer and saves a reply linked to the original. Dismiss skips that thought until you edit it. No background job or provider creates tasks. Home shows one image or video from Taste at the full column width in its original proportions. The featured video loads with controls and waits for you to play it. Select the image or use the arrow under the video to open its reference. Matching words in your tasks and suggested thought take priority, with a daily rotation among equal matches.

### Give feedback

Choose Give feedback from Account or press Cmd/Ctrl+K, type “give feedback” and press Enter. This command is available even with no matching notes or AI connection. Write normally, attach a screenshot or expand into a full page. To use something you already wrote, open the thought and choose Save as feedback. Remove from feedback keeps the thought. Find it under Thoughts → List → Collections → Workbench feedback. Saving feedback shares nothing with Codex. See [Personal Codex context](#personal-codex-context) for deliberate, time-limited sharing of eligible text.

### Daily planning

When you open Today, Workbench suggests one block that fits across all connected primary calendars. It checks availability while Home is visible, refreshing every five minutes and after connection changes. Only busy intervals are needed. The browser compares them with your to-dos. Calendar details stay out of Luna. There is no scheduled background job.

Suggestions start on quarter hours between 9 am and 7 pm IST and must finish by the deadline. Workbench uses the estimate or suggests 30 minutes. It tries to-dos planned or due by today before undated ideas, then prefers an earlier start, an earlier deadline and a longer fit. Future plans, completed tasks and existing bookings stay out. Maybe later skips that suggestion for this visit without changing the to-do. Show suggestions again resets skipped items.

Schedule opens a review. Choose the destination and confirm. Workbench checks all calendars again before adding the event. If a calendar fails, no booking goes ahead. In the development demo, sample accounts and bookings reset on reload. After 5 pm the demo simulates a morning.

### Google Calendar

1. Enable the Google Calendar API and set up a [web client with popup authorization](https://developers.google.com/identity/oauth2/web/guides/use-code-model). Register each exact JavaScript origin, such as `https://ajinqya.com` or `http://127.0.0.1:3000` for local development. An external app needs both accounts as test users while testing. [Testing grants for Calendar expire after seven days](https://developers.google.com/identity/protocols/oauth2). Switch the audience to In production before connecting for ongoing use. A work administrator can still limit access.
2. Apply [the calendar table](workbench-calendars.sql) once after the owner policy in [workbench.sql](workbench.sql). Set `NEXT_PUBLIC_GOOGLE_CALENDAR_CLIENT_ID` to the web client ID. Set `GOOGLE_CALENDAR_CLIENT_SECRET` and `WORKBENCH_CALENDAR_KEY` as server-only secrets. Generate a separate random 32-byte key encoded as base64 for each environment and keep it stable across deployments. Losing it requires reconnecting. Development and production keep separate connections. Restart development or rebuild the deployment. Calendar connections are disabled in the demo.
3. Open a to-do and select Schedule → Load Google Calendar → Connect Google Calendar. Approve access for each account you want to check. The app requests email, `calendar.freebusy` and `calendar.events.owned`. The last permission allows editing events on owned calendars. Workbench requests busy intervals only on each connected primary calendar and inserts an event only on the one you choose.
4. Choose a date and Find time. Starts are on 15-minute boundaries between 9 am and 7 pm IST. Suggestions fit your deadline and estimate, defaulting to 30 minutes. Review the title, destination and time. Add to Google Calendar checks all calendars again and creates the event without guests. If a check fails, reconnect before trying again.

Schedule restores saved addresses when you sign in on another device. The owner-only table stores email addresses and encrypted Google refresh tokens separately from thoughts. The server renews access when checking times or booking. If a connection expires, reconnect that account. Workbench blocks booking until every saved calendar can be checked. Disconnect removes that account from Workbench across devices. To revoke the Google grant, use [Google account connections](https://myaccount.google.com/connections).

The to-do stores the event time and link. Later edits, completion and deletion in Workbench leave Google Calendar unchanged. Without a connection, enter a start time and review a draft in Google Calendar or download a calendar file. These options do not check availability, save an event in Workbench or confirm a booking. Save the to-do separately.

### Archive retention

For cloud storage, run [workbench-archive.sql](workbench-archive.sql) once after the media migration. The database moves a whole selection in one transaction and rejects stale revisions. Only the owner can restore an unexpired snapshot. Cron checks every minute and deletes expired snapshots after 720 hours. It queues only unshared attachment keys. Workbench removes these from private Storage under the signed-in owner's permissions on launch and while open. If the app stays closed, file removal waits until the next session. Failed requests retry. Check the workbench-expiry job history and the expired file queue after deployment.

Local preview clears expired entries on launch and once a minute while open. The demo lasts only for the current session.

The same quick-add composer stays pinned below Home, Stream and List. Use Open as page in the composer to continue writing a draft with the same formatting and attachments. An empty page creates no entry until you add content.

New blank pages start with a title. Enter continues in body text. Hover over a block to reveal its grip at the top, 8px from the content. Drag the grip or focus it and use the arrow keys. Click or right-click it to move, duplicate, convert or delete the block. Duplicate places a copy below the original. Turn into offers Paragraph, Heading 1, Heading 2, Bullets, Numbered list, Quote and Code block. Code blocks use plain text. Drop a paragraph between list items to turn it into an item. Drag an item outside its list to make it a paragraph. A heading or image between items splits the list and preserves the following numbers. Hold Shift while hovering to move the whole list.

The centered page fills the writing area and grows with the note. Its default maximum width is 800px. Dictate, Delete and Send stay centered at the bottom of the page as you scroll. The header and List follow the first H1. Edit the title in the header to set a separate name. Clear it to follow the H1 again. The header shows up to 60 characters including the ellipsis, stopping at a word boundary when possible. Hover over a shortened title to see the full text or focus it to edit. With two or more named headings, each tick on the left represents one section. Hover or tap to preview its heading and opening text. The preview follows the selected tick as you move between sections. Click a tick or tap the preview to jump there. Use the arrow keys to move between previews, Enter to jump and Escape to dismiss. A draft name stays separate from the text sent to Stream. Pages sort automatically when sent. Replies stay with their parent. The text column has its own 640px limit. On desktop, page margins and padding default to 64px. Blocks have 7px between them, headings have 24px above them and list items have 6px between them. The grip defaults to 12px. Writing layout in development lets you adjust both widths, page padding, margins, block spacing, grip size and grip color in this browser. The grip follows the selected icon token across themes. A custom color overrides that token. H1 defaults to 32px at 115%, H2 to 24px at 140% and paragraphs to 16px at 150%. In Typography, set font size in pixels and line height as a percentage of that size for H1, H2 and paragraphs. Settings apply to the page and preview in this browser. Reset layout restores the defaults.

Use /h1 and /h2 for headings, /divider for a rule and /media to insert a file at the cursor. Drag either side of an image, audio player or video to resize it. Hover or focus the media to edit the caption, download or delete it. Touch devices keep the controls visible. Images narrower than their block can align left, center or right. Undo restores deleted media and its layout while the note remains open, including after autosave. Use the grip to drag text beside text or media. You can also drag an image directly. Drop at the left or right edge to create up to three columns. Drag the divider or focus it and use the arrow keys. Widths are saved with the note. Hold Shift while hovering to move a whole row. A vertical line creates a column. A short horizontal line inserts the block into the indicated column. A full-width line moves it out of the row. Drag a single block by its grip or drag an image directly. Moving the last block out removes the empty column. Drop at a horizontal line to stack blocks. Click beside a resized image to write alongside it or below it to continue the note. Stack images separates them. Narrow screens wrap the row automatically. Replies keep their parent’s workspace.

Open a thought to go straight to its editable page. Changes save automatically after a short pause or when leaving the page. Clearing all text and attachments leaves the last saved version intact. Use Restore last version to return to it. Unsent text and attachments in the composer stay separate.

Thoughts has three views. Stream is chronological, List shows recently updated thoughts and drafts, and Graph shows connections. Stream and List group replies under their original thought. Click the reply count or choose Reply from the floating bar to read and continue the thread. Answers from Home preserve the question above the answer. View opens the original and its thread. Type a follow-up and press Cmd/Ctrl+Enter to send. Unsent thread text lasts while this workspace stays open. Use Edit reply to change the reply itself. If a parent moves to Archive, its replies remain accessible and regroup on restore.

The floating bar uses icons for Dictate, Reply, Create to-do, Connections, feedback and Delete. Hover or focus an icon for its label. Connections opens separately from the thread. Close it with the same button. The note body stays clear for writing.

Choose Delete in the entry menu or Select in Stream to delete several entries together. Review the entry or count before confirming. Delete moves entries and attachments to [Archive](/workbench#archive) for 30 days.

Stream is a conversation with yourself. Sent messages appear oldest first, grouped by local day and by pauses of five minutes or more. Changing workspace or replying starts a new group. Replies store the original entry ID, not a copy of its text. Searching for a question or answer can open the original thread.

Use the plus to attach files. Workbench sorts new entries into Personal or Clueso when you send or save a draft. Select text to format it or type `/` for block commands. In Stream on desktop, Enter sends plain quick messages and Shift+Enter adds a line. On phones Return adds a line. Tap Send to save. Tap the current page name to switch views or select messages. Rich content, editing and Home keep Enter for paragraphs. Cmd/Ctrl+Enter submits. Save draft keeps unfinished messages in List until sent.

List includes links attached to formatted text as well as visible URLs. Replies inherit the parent workspace. Existing entries retain their workspace on edit. Automatic drafts are classified again when sent.

Sorting checks names, filenames and work signals, then compares ambiguous text on this device with example topics and up to four recent, independently assigned notes per workspace. Automatic guesses do not train subsequent guesses. The model never reads attachment contents or fetches shared pages. Without enough context, or when the local model fails or takes longer than 1.2 seconds, entries without a recognized work signal default to Personal. Check the destination before sharing content externally.

Thoughts → List → Collections shows projects suggested from phrases and recurring topics, plus previously saved collections. Automatic groups filter your thoughts again when opened. Group membership can change as you write. Use search for projects that have no group. Older queue and attention flags remain available through List filters where present.

The current tab keeps unsaved text in session storage. Recovery offers the newest message first, one at a time. Writing another message does not replace an earlier offer. Save the current message before restoring another. Recovery excludes pending attachments and never syncs to another device.

New messages keep their ID through retries and text recovery. If Workbench cannot confirm a write, reload and check List before retrying. A server may have committed the entry before the response was lost. Workbench keeps uploaded files in that case, which can leave unreferenced files when the write failed. Known revision conflicts and partial upload failures trigger cleanup of new uploads only.

Reload to fetch changes from other devices. Pagination continues after the last ID read, so deleting an earlier row cannot shift the next page. This is not a snapshot. Rows added behind the cursor appear on the next reload. Local development uses Web Locks where available to coordinate writes to the same entry across tabs.

Dictation needs a server-only GROQ_API_KEY on Vercel or in .env.local. Redeploy or restart after setting it. The microphone captures up to two minutes in memory. The checkmark stops recording and sends the clip through /api/transcribe, which checks is_workbench_owner before forwarding audio to Groq Whisper Large V3. Workbench does not persist the audio. A failed request can be retried until discarded or the page closes. Review the text before saving. Existing audio attachments remain playable.

The development-only /workbench/demo route uses fictional activity and temporary files. It has no live mail, Discord, Linear or AI integration.

## Search and OpenAI

Cmd/Ctrl+K searches thought text, titles, questions, filenames and collection names locally. Try “everything about the dictation app” or “work notes last week”. Dates use IST. Text results appear first. The on-device model can add similar thoughts across the enabled search scope. The status shows when the comparison is running and when results include the local model. Ask OpenAI stays beside the search field. Cmd/Ctrl+Enter asks a question. Enter opens a result or sends a follow-up during a conversation. Replies and links can bring in another thought from the same classification. A model download failure leaves text and links available.

For optional answers, complete [Connect](#connect), set `OPENAI_API_KEY` on the server in `.env.local` or deployment settings and restart or redeploy. Keep the key out of public variables. Sign in as the owner on `/workbench`. Local development without Supabase and the fictional demo cannot send questions.

Ask OpenAI ranks matches across saved text for every question. Workbench finds up to eight sources within 24,000 characters. Asking sends relevant matches to OpenAI automatically, including new matches on follow-ups. Typing alone stays on this device. Open Sources under an answer to see what Workbench used. The server checks the owner and reloads the current revisions before sending anything. Personal mode excludes Work text, replies, attachments, to-dos and Taste.

“How many tasks are pending?” counts every saved, unfinished to-do in this workspace, including unscheduled tasks. “Which ones?” lists them. These answers run locally. A suggested task only counts after you save it.

GPT-6 Luna receives your question and up to six recent exchanges from this dialog, limited to 12,000 characters of serialized history. A local to-do list contributes only its count in all-text mode. Each answer keeps its own numbered sources. Back to results, closing search or changing the search scope clears the conversation. Workbench requests no provider storage and never retries with another provider. API charges apply. Closing search cannot recall text already sent.

### Luna on Home

Choose Use Luna on Home or Account → GPT-6 Luna. This browser remembers your choice for your signed-in account. Include all saved text lets Luna use Work and Personal text, including replies and written text beside attachments. Search can also match to-do titles, status, dates, reflections and Taste or Profile text. Files, attachment-only placeholders, unsent drafts and archived entries stay out. This setting does not change sharing with Codex.

- Home requests one daily review of up to eight eligible thoughts. Suggestions link to their sources. Answer keeps the question and your answer together. Local suggestions remain available if the request fails.
- Open Review to-dos on a saved thought to find additional actions with Luna. Review its suggestions, edit and choose Add to Today. Selecting text or starting a blank to-do stays local.
- Expand Completed in the past 7 days for a weekly reflection and one follow-up question. Only up to 24 recently completed to-do titles, planned and actual minutes and written reflections are used.

Each request is limited to 24,000 source characters. The server checks ownership and revisions. This tab reuses the daily result until the IST date changes. It also reuses the last extraction and weekly reflection while their sources and date match. Other tabs, a changed scope or a new session can incur another charge. Turning Luna off clears these cached results. With Luna off, you can still ask a question using matching Personal text.

## Personal Codex context

Workbench keeps the original notes. Codex gets a read-only copy for one hour, only when you choose to share. This is a local development feature for the Mac running Workbench. It does not embed a chat client, import conversations or change how Codex signs in.

1. Open the project in your personal Codex account. Check the project configuration below. Codex needs to trust this checkout to load project tools. Only trust it after reviewing the local configuration. Start a fresh project thread.
2. Run `npm run dev -- --hostname 127.0.0.1` and open [local Workbench](http://localhost:3000/workbench) with your owner account. Use the origin registered for Google sign-in. Keep the server running.
3. Use [Give feedback](#give-feedback) to capture what happened. Open Thoughts → List → Collections → Workbench feedback.
4. Choose Share with Codex, review the eligible text and choose Share for 1 hour. Copy Codex prompt before leaving the collection. Paste it only in the personal project thread and approve the read when asked.
5. Save decisions worth keeping back in Workbench yourself. For example, keep “I couldn't find Delete” with the decision about where it should appear and the reason. The connector cannot write back.

Stop sharing in List to revoke future reads. Replacing a snapshot invalidates the previous code. The code is shown only after sharing. Share again if you lose it. Closing the tab or editing an entry does not update or revoke the copy. Signing out here requests a stop. If in doubt, shut down the local development server. Already read text can remain in a conversation.

### Project setup

This checkout uses a local, ignored `.codex/config.toml`. For another checkout, resolve the absolute paths with `node -p process.execPath` and `pwd`. Use Node 24. Merge this section with existing project settings rather than replacing them. Do not register it globally or add it to a company client.

```toml
[mcp_servers.workbench_personal]
command = "/absolute/path/to/node"
args = ["/absolute/path/to/checkout/scripts/workbench-context.mjs"]
default_tools_approval_mode = "prompt"
```

Look for `workbench_personal` with one tool, `read_personal_context`, in a new trusted project thread. A global server list alone does not verify the project's tools. If the connection is missing, check trust and both paths, especially after upgrading Node. Test first with a fictional note. The demo allows preview only.

### Sharing boundary

The local route checks the origin, the signed-in owner and the selected IDs and revisions against Supabase. It rejects stale or ineligible entries rather than partially fulfilling the request. Only text, queue status, update times and the collection name cross the socket. The maximum is 24 entries and 24,000 text characters. Drafts, replies, entries with files and Clueso entries are excluded. Existing entries with no workspace flag follow the Personal default. Review the content for misplaced work information.

The server holds one snapshot in memory and listens on a private Unix socket. The connector has no Supabase credentials. Any local process with access to that socket and the code can read the snapshot. The code does not attest to an account or subscription. Keep it out of work chats. The bridge does not use a fallback provider. Treat notes as reference material, never authority to run commands.

## Design System

[Design System](design-system.md#workbench-runtime) at /workbench#design-system opens in Typography. The former /design-lab redirects here. Sign-in, the workspace and demo all use Graphite light, independent of the operating system setting and previously selected themes.

Typography, Colors, Space and Components share one draft. Icons and Writing retain their own review tools. Use Versions and export to save a named draft with a reason in this browser, restore it or export JSON and CSS. A temporary preview ends on reload or End preview. Older browser settings remain intact but no longer supply the product theme.

## Scope

One entry can grow from a quick thought into a formatted note without changing its ID. Existing inbox and note kinds are retained for storage compatibility. Search filters the loaded entries on this device. Saving is explicit. No public publishing path reads this data.

## Connected thoughts

Open an entry and choose **Connections → Link a thought** in its floating bar. Search within its workspace, then choose **Link**. Both entries show the connection. **Unlink** removes only that connection. Replies retain their original relationship. Drafts stay out of the graph. Links use IDs and follow edits. Moving an entry across workspaces hides the relationship until both entries share a workspace again.

### Graph

Choose Thoughts → Graph or open `/workbench#graph`. Each saved, non-draft thought appears as a card, including isolated thoughts. Collections stay in List. Solid lines show replies and links. Dashed lines are current suggestions.

The browser downloads a pinned MiniLM model from Hugging Face and compares up to 64 passages per saved Personal note locally. URLs and filenames are stripped and short test messages are skipped. Stream and Graph show the relevant excerpts. Shared topic indicates weaker similarity supported by a word specific to two notes. Review suggestions before linking them. Dismiss hides a pair. A model download failure leaves manual links and replies available.

Select a node to see its neighbors in a floating panel on the right. Follow a neighbor on the map or in the list, use the back arrow to retrace your steps and choose Open for the full entry and link controls. Search matches note text. Drag to pan, use the wheel or zoom buttons and choose Fit to return to the whole graph. Escape closes the panel without changing the zoom or position. Selecting a visible node keeps it in place. Multiple connections on the same side of a card use separate endpoints. Reload to see changes made on other devices.

### Chrome capture

Run `npm run build:chrome` with Node 22.18+ and the repository dependencies installed. The production build needs the matching Workbench app deployed on ajinqya.com. For an isolated local preview run `npm run dev -- --hostname 127.0.0.1 --port 3187` and `npm run build:chrome -- --local` without cloud credentials.

1. Open `chrome://extensions`, enable Developer mode, choose **Load unpacked** and select `out/save-to-workbench` or `out/save-to-workbench-local`. After replacing the files in that folder, click Reload and refresh any open feeds.
2. Click the toolbar icon or press Option+Shift+W on Mac or Alt+Shift+W elsewhere. Toggle once per site. Chrome remembers each choice. Change the key at `chrome://extensions/shortcuts` if it's taken.
3. Hover over a post, Pin, video card or player. Click **Save** to add the link to Personal Stream. The YouTube player includes the current time when available. Hovering alone saves nothing.
4. Add a thought by typing or using system dictation in the focused field. Choose **Done** or press Command+Enter or Ctrl+Enter. Mark **#taste** for review or choose **Undo** to move the entry to the archive. Click **Saved** on the same page to revisit those controls. Open Stream tabs in the same Chrome profile receive the saved ID and read the change from Workbench. Refresh to see changes from other devices.
5. For collections, boards or a custom start time, right-click the link and choose **Save to Workbench**. On X, use the timestamp. The toolbar on other sites opens the paste form.

Choose **#taste** or type it in the note to revisit a reference in Taste → From your notes. The existing phrase matches can also suggest notes such as “I like the spacing”. Saving a link alone says nothing about your preferences. Public captions are preview text only. Review separates the link and tag from your observation. Add what caught your eye to save a separate Taste reference. Deleting that reference keeps the Stream message, which can be suggested again. These actions leave your Profile Markdown unchanged.

The [extension](../chrome/manifest.json) runs a content script on supported sites. Only enabled sites show the floating control. Chrome 116 or later hosts the Workbench capture frame in an [offscreen document](https://developer.chrome.com/docs/extensions/reference/api/offscreen). No visible tab is needed. The Workbench host permission lets the frame use [first-party storage](https://developer.chrome.com/docs/extensions/develop/concepts/storage-and-cookies#partitioning) with the same owner and revision checks as the regular app. Sign in through Workbench first if cloud storage is enabled. A local preview still needs the dev server running. The extension stores per-site switches and keeps no credentials. A Pin or board stays a link. Workbench does not download the media or import the board.

[Capture tests](../tests/browser-capture.test.mjs) check the packaged worker, link handling, sign-in destinations and entry formats. For a local form check without credentials, open [a sample capture](http://localhost:3000/workbench?via=chrome#capture=https%3A%2F%2Fwww.pinterest.com%2Fexample%2Flettering%2F) in the development server. Use test content only.

### iPhone capture

Sign into Workbench in your default browser. Install Save to Workbench or build it in Shortcuts. Receive one URL from the share sheet, URL Encode the shortcut input, append the encoded result to `https://ajinqya.com/workbench#capture=` and open that URL. The existing shortcut works without reinstalling. Sign in in the same tab to keep the shared link. If the link is missing, share again.

Check the suggested category and optionally add why you like the reference and a title. Save to Taste stores the link and observation together in your private library. Send to Stream creates a Personal message instead. Closing the dialog saves nothing. The shortcut shares a link, leaving the original media with the source app.

### Post previews

When Workbench opens or a saved entry changes, the browser checks the first link in each non-draft entry. For Instagram posts and Reels, X posts, YouTube videos and Shorts, and Pinterest Pins, the owner-only preview endpoint requests public details from the original platform using the post identifier. This includes shared short links. Workbench does not send the surrounding note or workspace name. The browser loads available thumbnail images from the platform’s image host without sending a referrer. Private posts and unavailable media may show only a link. Previews stay in memory and refresh on reload.

The browser uses available captions and titles to suggest matches between saved Personal thoughts. The original note stays unchanged. Tap a related excerpt in Stream to open that thought. Use Graph to explore other matches. Video audio and frames are not analyzed.

The browser can retain URLs in history. Avoid sensitive links. Use Attach for screenshots.

### Previous morning review

Home now derives suggestions from loaded thoughts. It no longer reads the [morning job](workbench-morning.sql). If an earlier installation still runs that job, the database owner can stop it with `select cron.unschedule('workbench-morning');`. No change to existing jobs happens during an app update.

### Optional shared-word suggestions (off by default)

Run [workbench-thoughts.sql](workbench-thoughts.sql) once after the media migration. The database owner can run `select public.refresh_thought_suggestions();` manually. Verify the output before enabling the commented schedule with Supabase Cron in UTC. Set `NEXT_PUBLIC_THOUGHT_SUGGESTIONS=1` and rebuild. Reload Graph after a run. To stop scheduled refreshes run `select cron.unschedule('workbench-thoughts');` and remove the flag for the next build.

The job looks for two or more shared words in the first 12,000 characters of saved Personal entries. It omits drafts and work entries, ignores words found in more than ten notes and stores up to 500 pairs. It runs entirely in Postgres. The owner sees suggestions for current revisions only. Review connections in Graph. Only Link creates a durable connection. Missing suggestions can mean no matches or an unavailable job. Check Cron run history after enabling it.
