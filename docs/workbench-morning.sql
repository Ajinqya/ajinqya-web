-- Run once as the database owner, after workbench-media.sql.
begin;
create extension if not exists pg_cron;
create table public.workbench_morning (
  entry_id uuid primary key references public.entries(id) on delete cascade,
  revision integer not null,
  reason text not null,
  reviewed_at timestamptz not null default now()
);
alter table public.workbench_morning enable row level security;
revoke all on public.workbench_morning from public, anon, authenticated;
grant select on public.workbench_morning to authenticated;
create policy owner_morning on public.workbench_morning for select to authenticated
using ((select public.is_workbench_owner()) and exists (
  select from public.entries e where e.id=entry_id and e.revision=workbench_morning.revision
  and coalesce(e.meta->>'work','false')='false'
));

create function public.refresh_workbench_morning() returns void
language sql security invoker set search_path = '' as $$
  delete from public.workbench_morning;
  insert into public.workbench_morning(entry_id, revision, reason)
  select id,revision,reason from (
    select id,revision,updated,case
      when meta->>'attention'='true' then 'Flagged'
      when meta->>'draft'='true' then 'Draft'
      when meta->>'queued'='true' then 'Queued'
      when body ~* '(^|[.!?][[:space:]]+|[[:cntrl:]])(remember to |remind me |i need to |i want to |todo:|follow up |launch |finish |build |schedule |cancel |reply to )'
      then 'Possible follow-up'
    end as reason
    from public.entries where coalesce(meta->>'work','false')='false'
      and coalesce(meta->>'reviewed','false')='false'
  ) candidates where reason is not null
  order by case reason when 'Flagged' then 1 when 'Draft' then 2 when 'Queued' then 3 else 4 end, updated desc, id
  limit 8;
$$;
revoke execute on function public.refresh_workbench_morning() from public, anon, authenticated;
select public.refresh_workbench_morning();
-- Supabase Cron uses UTC. 22:30 UTC is 04:00 the next day in India.
select cron.schedule('workbench-morning','30 22 * * *','select public.refresh_workbench_morning()');
commit;
