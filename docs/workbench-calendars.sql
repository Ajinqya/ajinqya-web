-- Apply after workbench.sql. Calendar credentials stay outside entries, search and exports.
create table public.workbench_calendars (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  environment text not null check (environment in ('production', 'development')),
  email text not null check (length(email) between 3 and 320),
  sealed text not null check (length(sealed) between 40 and 8192),
  primary key (owner_id, environment, email)
);
alter table public.workbench_calendars enable row level security;
revoke all on public.workbench_calendars from public, anon, authenticated;
grant select, insert, update, delete on public.workbench_calendars to authenticated;
create policy owner_only on public.workbench_calendars for all to authenticated
  using ((select public.is_workbench_owner()) and owner_id = (select auth.uid()))
  with check ((select public.is_workbench_owner()) and owner_id = (select auth.uid()));
