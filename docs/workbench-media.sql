-- Run once in the existing Workbench Supabase project.
begin;
alter table public.entries add column if not exists meta jsonb not null default '{}'::jsonb;
insert into storage.buckets (id,name,public,file_size_limit)
values ('workbench-files','workbench-files',false,20971520);
create policy workbench_read on storage.objects for select to authenticated
using (bucket_id = 'workbench-files' and (select public.is_workbench_owner()));
create policy workbench_upload on storage.objects for insert to authenticated
with check (bucket_id = 'workbench-files' and (select public.is_workbench_owner()));
create policy workbench_delete on storage.objects for delete to authenticated
using (bucket_id = 'workbench-files' and (select public.is_workbench_owner()));
commit;
