-- Optional. Run after workbench-media.sql, as the database owner.
begin;
create table public.thought_suggestions (
  a uuid references public.entries on delete cascade,
  b uuid references public.entries on delete cascade,
  ra integer not null,
  rb integer not null,
  words text[] not null,
  primary key (a,b),
  check (a < b)
);
alter table public.thought_suggestions enable row level security;
revoke all on public.thought_suggestions from public, anon, authenticated;
grant select on public.thought_suggestions to authenticated;
create policy owner_read on public.thought_suggestions for select to authenticated
  using ((select public.is_workbench_owner())
    and exists (select from public.entries where id = a and revision = ra)
    and exists (select from public.entries where id = b and revision = rb));

create function public.refresh_thought_suggestions() returns void
language sql security invoker set search_path = '' as $$
  delete from public.thought_suggestions;
  insert into public.thought_suggestions (a,b,ra,rb,words)
  with tokens as (
    select distinct id, revision, word
    from public.entries
    cross join lateral regexp_split_to_table(lower(left(body, 12000)), '[^[:alnum:]]+') word
    where coalesce(meta->>'work','false') = 'false'
      and coalesce(meta->>'draft','false') = 'false'
      and length(word) between 5 and 32
      and word not in ('https','about','there','these','those','their','should','would','could',
                       'think','really','something','which','where','while','other','after','before')
  ), rare as (
    select word from tokens group by word having count(*) between 2 and 10
  )
  select x.id,y.id,x.revision,y.revision,(array_agg(x.word order by x.word))[1:4]
  from tokens x join rare using (word) join tokens y using (word)
  where x.id < y.id
  group by x.id,y.id,x.revision,y.revision having count(*) >= 2
  order by count(*) desc, x.id, y.id limit 500;
$$;
revoke execute on function public.refresh_thought_suggestions() from public, anon, authenticated;
commit;

-- Optional after enabling Supabase Cron. 22:30 UTC is 04:00 India time.
-- select cron.schedule('workbench-thoughts','30 22 * * *','select public.refresh_thought_suggestions()');
