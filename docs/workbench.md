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

## Home and captures

Run [workbench-media.sql](workbench-media.sql) once after the owner function and entries table exist. This adds a metadata column and an owner-only private file bucket (20 MB per file). Check that no broader storage policies apply. Existing entries default to Personal. Clueso and Personal are organizing filters in one account, not separate security boundaries. Do not upload employer data without authorization.

Home shows Today (flagged entries), Continue (recent unflagged entries outside the queue) and Up next (queued entries). The same composer stays pinned below Home, Stream and Library. Brief confirmations and errors appear above it without shifting the content. Library shows recently updated entries with a single filter for drafts, links, files (including images), attention or queue. Search opens over any view with Cmd/Ctrl+K and searches text, filenames and collection names across both workspaces.

Stream is a conversation with yourself. Sent messages appear oldest first, grouped by local day and by pauses of five minutes or more. Changing workspace or replying starts a new group. Replies store the original entry ID, not a copy of its text. A quote jumps back to the original when available.

In Stream, Enter sends a quick message and Shift+Enter adds a line. Formatting and editing keep Enter for paragraphs. Cmd/Ctrl+Enter submits in either mode. Save draft keeps unfinished messages in Library until sent.

Create a collection with its first saved entry. Membership lives on each entry, so an entry can have several collections and empty collections disappear. On phones and in the collapsed sidebar, open collections from the Library menu. No additional table is needed.

Queue and attention are independent flags. Unsaved text recovery uses session storage in the current tab, not cloud storage, and excludes pending attachments. Reload to fetch changes from other devices.

Dictation needs a server-only GROQ_API_KEY on Vercel or in .env.local. Redeploy or restart after setting it. The microphone captures up to two minutes in memory. Done sends the clip through /api/transcribe, which checks is_workbench_owner before forwarding audio to Groq Whisper Large V3. Workbench does not persist the audio. A failed request can be retried until discarded or the page closes. Review the text before saving. Existing audio attachments remain playable.

The development-only /workbench/demo route uses fictional activity and temporary files. It has no live mail, Discord, Linear or AI integration.

## Design System

Design System (/workbench#design-system) owns theme creation, editing, duplication of presets, rationale and JSON or resolved CSS export. Only implemented appearance controls are shown. The former /design-lab redirects here. Older foundation experiments are no longer navigable.

Settings (/workbench#appearance) only selects a theme. A new theme starts from the active one. Editing previews changes in Design System; saving an active theme updates its consumers.

Typography, Semantics and Components share one staged change set. Apply saves the overrides on this browser origin under `workbench:foundations:v2`. Discard restores the last applied values. Changes affect the signed-in workspace and demo, not public pages. Icons remains a reference. Drag the development inspector by its header, resize from edges or corners, or double-click the header to reset it.

Start in Components to compare sidebar states in both modes and change which shared roles it uses. In Semantics, Roles shows consumers and mode bindings. Primitives groups colors by family. Select a swatch to edit a solid stop or inspect an opacity step. Reset stop returns an edited color to the generated ramp.

Typography edits the shared sizes, weights and line heights. Select a size to set its default line height. In Components, choose Sidebar or Composer to change only that component. Auto follows the size's line height. Use shared scale replaces previous overrides when applied. Composer previews use sample text, never a draft.

Themes and the active ID live in workbench:themes on this browser origin. Until the first save or selection, Workbench reads previous preferences and directions with appearance data from workbench:appearance and workbench-design-lab-v3. Those records remain intact. Brand resolves from the stored foundation if available. Themes do not sync through Supabase.

## Scope

One entry can grow from a quick thought into a formatted note without changing its ID. Existing inbox and note kinds are retained for storage compatibility. Search filters the loaded entries on this device. Saving is explicit. No public publishing path reads this data.
