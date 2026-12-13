# Private Workbench

Development without credentials stores entries in this browser on this origin only. No login, encryption, backup or automatic migration. Use test content. Production disables that fallback. Never store credentials or identity documents here.

## Connect

1. Create a dedicated Supabase project. Run [workbench.sql](workbench.sql) once in the SQL editor. The placeholder UUID grants nobody access.
2. Enable only [Google sign-in](https://supabase.com/docs/guides/auth/social-login/auth-google). Put the OAuth secret in Supabase only. Register the Supabase callback with Google. Allow exact redirects for http://localhost:3000/workbench and later https://ajinqya.com/workbench in Supabase.
3. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local and restart development. Never use a service key. Sign in once with your personal Google account. Access should be denied.
4. In Supabase Authentication, verify your exact email and Google identity. Copy that user's UUID. Rerun only the function definition from the SQL file, using CREATE OR REPLACE FUNCTION and replacing the zero UUID with your own. Disable new signups. Reload.
5. Save and retrieve a test note in a second browser. Verify a signed-out browser and a different account cannot read or write rows. Check sign-out. Notes refresh on reload; concurrent edits require manual reconciliation.
6. Set the same two public variables on Vercel before building. Register the exact preview callback in Supabase and test before changing Framer DNS. Review dependency advisories and existing lab routes before launch. The public activity integrations have separate configuration.

## Scope

Inbox and Notes share entries. Moving an entry changes its kind, not its ID. Search filters the loaded entries on this device. Saving is explicit. No public publishing path reads this data.
