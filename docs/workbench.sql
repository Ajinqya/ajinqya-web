-- Run in a new Supabase project. No access until the owner UUID is set.
begin;
create function public.is_workbench_owner() returns boolean
language sql stable security invoker set search_path = ''
as $$
  select auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid
    and auth.jwt()->'app_metadata'->>'provider' = 'google';
$$;
revoke execute on function public.is_workbench_owner() from public, anon;
grant execute on function public.is_workbench_owner() to authenticated;

create table public.entries (
  id uuid primary key,
  body text not null check (length(trim(body)) > 0),
  kind text not null check (kind in ('inbox', 'note')),
  updated timestamptz not null,
  revision integer not null default 1
);
alter table public.entries enable row level security;
revoke all on public.entries from anon, authenticated;
grant select, insert, update, delete on public.entries to authenticated;
create policy owner_only on public.entries for all to authenticated
  using ((select public.is_workbench_owner()))
  with check ((select public.is_workbench_owner()));
commit;
