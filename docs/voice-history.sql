-- Separate from private Workbench entries. Login and saving are independent.
begin;
create table public.voice_transcripts (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  transcript text not null check (length(btrim(transcript)) between 1 and 100000),
  primary key (user_id, id)
);
create index voice_history_newest on public.voice_transcripts(user_id, created_at desc, id desc);
alter table public.voice_transcripts enable row level security;
alter table public.voice_transcripts force row level security;
revoke all on public.voice_transcripts from public, anon, authenticated;
grant select, delete on public.voice_transcripts to authenticated;
grant insert (transcript) on public.voice_transcripts to authenticated;
create policy voice_read_own on public.voice_transcripts for select to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt()->>'is_anonymous') is distinct from 'true');
create policy voice_write_own on public.voice_transcripts for insert to authenticated
  with check (user_id = (select auth.uid()) and (select auth.jwt()->>'is_anonymous') is distinct from 'true');
create policy voice_delete_own on public.voice_transcripts for delete to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt()->>'is_anonymous') is distinct from 'true');
commit;
