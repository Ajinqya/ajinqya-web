create table public.taste_previews (
  entry_id uuid primary key references public.entries(id) on delete cascade,
  url text not null check (length(url) <= 4096),
  title text not null check (length(title) <= 240),
  image text check (length(image) <= 4096),
  fetched_at timestamptz not null default now()
);
alter table public.taste_previews enable row level security;
revoke all on public.taste_previews from public, anon, authenticated;
grant select, insert, update on public.taste_previews to authenticated;
create policy owner_only on public.taste_previews for all to authenticated
  using ((select public.is_workbench_owner()))
  with check ((select public.is_workbench_owner()));
