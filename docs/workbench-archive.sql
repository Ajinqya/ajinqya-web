-- Run once after workbench-media.sql.
create extension if not exists pg_cron;

create table public.workbench_archive (
  id uuid primary key,
  deleted_at timestamptz not null default now(),
  snapshot jsonb not null
);
create index workbench_archive_expiry on public.workbench_archive (deleted_at);
alter table public.workbench_archive enable row level security;
revoke all on public.workbench_archive from public, anon, authenticated;
grant select on public.workbench_archive to authenticated;
create policy read_owner_archive on public.workbench_archive for select to authenticated
  using ((select public.is_workbench_owner()) and deleted_at > now() - interval '720 hours');

-- Old clients must not bypass retention. Only the owner-checked move can delete.
revoke delete on public.entries from authenticated;
create function public.archive_workbench_entries(targets jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare moved integer;
begin
  if public.is_workbench_owner() is not true then raise exception 'Forbidden'; end if;
  with removed as (
    delete from public.entries e using jsonb_to_recordset(targets) as t(id uuid, revision integer)
    where e.id = t.id and e.revision = t.revision returning e.*
  )
  insert into public.workbench_archive(id, snapshot)
    select r.id, to_jsonb(r) from removed r;
  get diagnostics moved = row_count;
  if moved is distinct from jsonb_array_length(targets) then raise exception 'Selection changed'; end if;
  return moved;
end;
$$;
revoke all on function public.archive_workbench_entries(jsonb) from public, anon;
grant execute on function public.archive_workbench_entries(jsonb) to authenticated;

create function public.restore_workbench_entry(target uuid, deleted timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare payload jsonb; restored public.entries;
begin
  if public.is_workbench_owner() is not true then raise exception 'Forbidden'; end if;
  delete from public.workbench_archive
    where id = target and deleted_at = deleted and deleted_at > clock_timestamp() - interval '720 hours'
    returning snapshot into payload;
  if not found then raise exception 'Entry unavailable'; end if;
  restored := jsonb_populate_record(null::public.entries, payload);
  restored.revision := restored.revision + 2;
  insert into public.entries select restored.*;
  return to_jsonb(restored);
end;
$$;
revoke all on function public.restore_workbench_entry(uuid,timestamptz) from public, anon;
grant execute on function public.restore_workbench_entry(uuid,timestamptz) to authenticated;

-- Only random object keys survive a purge. Failed Storage requests are retried.
create table public.workbench_expired_files(path text primary key);
alter table public.workbench_expired_files enable row level security;
revoke all on public.workbench_expired_files from public, anon, authenticated;
grant select, delete on public.workbench_expired_files to authenticated;
create policy owner_cleanup on public.workbench_expired_files for all to authenticated
  using ((select public.is_workbench_owner())) with check (false);

create function public.expire_workbench_archive() returns void
language plpgsql security invoker set search_path = '' as $$
begin
  with expired as (
    delete from public.workbench_archive where deleted_at <= now() - interval '720 hours'
    returning snapshot
  )
  insert into public.workbench_expired_files(path)
    select f->>'path' from expired, lateral jsonb_array_elements(
      case when jsonb_typeof(snapshot #> '{meta,files}') = 'array' then snapshot #> '{meta,files}' else '[]' end
    ) f where f->>'path' ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    on conflict do nothing;
  -- A shared file stays live. Its last reference will enqueue it again.
  delete from public.workbench_expired_files f
    where exists (select from public.entries e
      where e.meta->'files' @> jsonb_build_array(jsonb_build_object('path', f.path)))
    or exists (select from public.workbench_archive a
      where a.snapshot #> '{meta,files}' @> jsonb_build_array(jsonb_build_object('path', f.path)));
end;
$$;
revoke all on function public.expire_workbench_archive() from public, anon, authenticated;
select cron.schedule('workbench-expiry','* * * * *','select public.expire_workbench_archive()');
