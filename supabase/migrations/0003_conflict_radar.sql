create table public.repos (
  id         uuid primary key default gen_random_uuid(),
  owner      text not null,
  name       text not null,
  added_by   uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (owner, name)
);
alter table public.repos enable row level security;
create policy "repos: signed-in read" on public.repos for select to authenticated using (true);
create policy "repos: admin insert"   on public.repos for insert to authenticated with check (public.is_admin());
create policy "repos: admin delete"   on public.repos for delete to authenticated using (public.is_admin());
grant select, insert, delete on public.repos to authenticated;
revoke all on public.repos from anon;
