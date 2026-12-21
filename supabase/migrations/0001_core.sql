-- =====================================================================
-- 0001_core.sql  Team Workspace: core schema + Row Level Security
-- Run once in Supabase Dashboard -> SQL Editor -> New query -> Run.
-- =====================================================================

-- ---------- helpers ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end; $$;

-- ---------- profiles ----------
create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text,
  full_name       text not null default '',
  avatar_url      text,
  club_position   text,
  joined_on       date not null default current_date,
  role            text not null default 'member' check (role in ('admin','member')),
  github_username text,
  timezone        text not null default 'UTC',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- is_admin(): SECURITY DEFINER so it can read profiles without RLS recursion
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- auto-create a profile when someone signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name',
             new.raw_user_meta_data->>'name',
             split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.raw_user_meta_data->>'avatar_url',
             new.raw_user_meta_data->>'picture')
  )
  on conflict (id) do nothing;
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- backfill profiles for anyone who already signed in before this migration
insert into public.profiles (id, email, full_name, avatar_url)
select u.id,
       u.email,
       coalesce(u.raw_user_meta_data->>'full_name',
                u.raw_user_meta_data->>'name',
                split_part(coalesce(u.email, ''), '@', 1)),
       coalesce(u.raw_user_meta_data->>'avatar_url',
                u.raw_user_meta_data->>'picture')
from auth.users u
on conflict (id) do nothing;

-- members may edit their own name/avatar/github/timezone, but not
-- role, position, join date or email. SQL editor (auth.uid() is null) is allowed.
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or public.is_admin() then
    return new;
  end if;
  if new.role          is distinct from old.role
  or new.club_position is distinct from old.club_position
  or new.joined_on     is distinct from old.joined_on
  or new.email         is distinct from old.email
  or new.id            is distinct from old.id then
    raise exception 'Only admins can change role, club position, join date or email';
  end if;
  return new;
end; $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

alter table public.profiles enable row level security;

create policy "profiles: signed-in users can read all"
  on public.profiles for select to authenticated using (true);

create policy "profiles: update self or admin"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());
-- no insert policy (the trigger inserts); no delete policy (remove users in Auth dashboard)

-- ---------- tasks ----------
create table public.tasks (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  priority    text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  due_date    date,
  archived    boolean not null default false,
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index tasks_due_date_idx on public.tasks (due_date);

create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

alter table public.tasks enable row level security;

create policy "tasks: signed-in users can read"
  on public.tasks for select to authenticated using (true);
create policy "tasks: admins insert"
  on public.tasks for insert to authenticated with check (public.is_admin());
create policy "tasks: admins update"
  on public.tasks for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "tasks: admins delete"
  on public.tasks for delete to authenticated using (public.is_admin());

-- ---------- task assignees (per-person progress) ----------
create table public.task_assignees (
  task_id    uuid not null references public.tasks(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  progress   int  not null default 0 check (progress between 0 and 100),
  status     text not null default 'todo' check (status in ('todo','in_progress','blocked','done')),
  note       text not null default '',
  updated_at timestamptz not null default now(),
  primary key (task_id, user_id)
);
create index task_assignees_user_idx on public.task_assignees (user_id);

create or replace function public.is_task_assignee(t uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.task_assignees
    where task_id = t and user_id = (select auth.uid())
  );
$$;

-- keep status and progress consistent; members can't move a row to another task/person
create or replace function public.guard_assignee_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and not public.is_admin() then
    if new.task_id is distinct from old.task_id
    or new.user_id is distinct from old.user_id then
      raise exception 'Members can only update progress, status and note';
    end if;
  end if;
  if new.status = 'done' and old.status is distinct from 'done' then
    new.progress := 100;
  elsif new.progress = 100 and new.status in ('todo','in_progress') then
    new.status := 'done';
  elsif new.progress > 0 and new.progress < 100 and new.status = 'todo' then
    new.status := 'in_progress';
  end if;
  new.updated_at := now();
  return new;
end; $$;

create trigger task_assignees_guard before update on public.task_assignees
  for each row execute function public.guard_assignee_update();

alter table public.task_assignees enable row level security;

create policy "assignees: signed-in users can read"
  on public.task_assignees for select to authenticated using (true);
create policy "assignees: admins assign"
  on public.task_assignees for insert to authenticated with check (public.is_admin());
create policy "assignees: self or admin update"
  on public.task_assignees for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());
create policy "assignees: admins unassign"
  on public.task_assignees for delete to authenticated using (public.is_admin());

-- ---------- activity log (powers productivity stats) ----------
create table public.task_updates (
  id         bigint generated always as identity primary key,
  task_id    uuid not null references public.tasks(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,  -- whose progress
  actor_id   uuid references public.profiles(id) on delete set null,          -- who changed it
  progress   int,
  status     text,
  note       text,
  created_at timestamptz not null default now()
);
create index task_updates_user_time_idx on public.task_updates (user_id, created_at desc);
create index task_updates_task_time_idx on public.task_updates (task_id, created_at desc);
create index task_updates_time_idx      on public.task_updates (created_at desc);

create or replace function public.log_assignee_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT'
  or new.progress is distinct from old.progress
  or new.status   is distinct from old.status
  or new.note     is distinct from old.note then
    insert into public.task_updates (task_id, user_id, actor_id, progress, status, note)
    values (new.task_id, new.user_id, (select auth.uid()), new.progress, new.status, new.note);
  end if;
  return new;
end; $$;

create trigger task_assignees_log after insert or update on public.task_assignees
  for each row execute function public.log_assignee_change();

alter table public.task_updates enable row level security;
create policy "updates: signed-in users can read"
  on public.task_updates for select to authenticated using (true);
-- no write policies: only the trigger writes here

-- ---------- task links (Meet / Docs / Sheets / Drive / GitHub ...) ----------
create table public.task_links (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks(id) on delete cascade,
  kind       text not null default 'other'
             check (kind in ('meet','doc','sheet','slides','drive','github','other')),
  url        text not null check (url ~* '^https://'),
  label      text not null default '',
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index task_links_task_idx on public.task_links (task_id);

alter table public.task_links enable row level security;
create policy "links: signed-in users can read"
  on public.task_links for select to authenticated using (true);
create policy "links: admins or assignees add"
  on public.task_links for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (public.is_admin() or public.is_task_assignee(task_id))
  );
create policy "links: creator or admin delete"
  on public.task_links for delete to authenticated
  using (created_by = (select auth.uid()) or public.is_admin());

-- ---------- task overview view (overall % per task) ----------
create view public.task_overview with (security_invoker = true) as
select
  t.*,
  coalesce(round(avg(a.progress))::int, 0)               as overall_progress,
  count(a.user_id)::int                                  as assignee_count,
  (count(*) filter (where a.status = 'done'))::int       as done_count,
  (count(*) filter (where a.status = 'blocked'))::int    as blocked_count
from public.tasks t
left join public.task_assignees a on a.task_id = t.id
group by t.id;

-- ---------- daily check-ins ("My day") ----------
create table public.daily_checkins (
  user_id       uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  day           date not null,
  plan          text not null default '',
  done          text not null default '',
  blockers      text not null default '',
  focus_minutes int  not null default 0 check (focus_minutes between 0 and 1440),
  mood          smallint check (mood between 1 and 5),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (user_id, day)
);

create trigger daily_checkins_updated_at before update on public.daily_checkins
  for each row execute function public.set_updated_at();

alter table public.daily_checkins enable row level security;
create policy "checkins: own or admin read"
  on public.daily_checkins for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy "checkins: own insert"
  on public.daily_checkins for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "checkins: own update"
  on public.daily_checkins for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "checkins: own delete"
  on public.daily_checkins for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------- pages (private notes with sharing) ----------
create table public.pages (
  id         uuid primary key default gen_random_uuid(),
  title      text not null default 'Untitled' check (char_length(title) <= 200),
  content    text not null default '',
  owner_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  visibility text not null default 'private' check (visibility in ('private','team')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index pages_owner_idx on public.pages (owner_id);

create table public.page_shares (
  page_id    uuid not null references public.pages(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  can_edit   boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (page_id, user_id)
);
create index page_shares_user_idx on public.page_shares (user_id);

create trigger pages_updated_at before update on public.pages
  for each row execute function public.set_updated_at();

create or replace function public.is_page_owner(p uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pages where id = p and owner_id = (select auth.uid()));
$$;

create or replace function public.can_view_page(p uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin()
      or exists (select 1 from public.pages
                 where id = p and (owner_id = (select auth.uid()) or visibility = 'team'))
      or exists (select 1 from public.page_shares
                 where page_id = p and user_id = (select auth.uid()));
$$;

create or replace function public.can_edit_page(p uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin()
      or public.is_page_owner(p)
      or exists (select 1 from public.page_shares
                 where page_id = p and user_id = (select auth.uid()) and can_edit);
$$;

-- editors who aren't the owner (or an admin) can't change owner or visibility
create or replace function public.guard_page_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or public.is_admin() or old.owner_id = (select auth.uid()) then
    return new;
  end if;
  if new.owner_id is distinct from old.owner_id
  or new.visibility is distinct from old.visibility then
    raise exception 'Only the owner or an admin can change sharing settings';
  end if;
  return new;
end; $$;

create trigger pages_guard before update on public.pages
  for each row execute function public.guard_page_update();

alter table public.pages enable row level security;
create policy "pages: read if allowed"
  on public.pages for select to authenticated using (public.can_view_page(id));
create policy "pages: create as self"
  on public.pages for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "pages: edit if allowed"
  on public.pages for update to authenticated
  using (public.can_edit_page(id)) with check (public.can_edit_page(id));
create policy "pages: owner or admin delete"
  on public.pages for delete to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin());

alter table public.page_shares enable row level security;
create policy "shares: see own shares, or owner/admin sees all for page"
  on public.page_shares for select to authenticated
  using (user_id = (select auth.uid()) or public.is_page_owner(page_id) or public.is_admin());
create policy "shares: owner or admin add"
  on public.page_shares for insert to authenticated
  with check (public.is_page_owner(page_id) or public.is_admin());
create policy "shares: owner or admin change"
  on public.page_shares for update to authenticated
  using (public.is_page_owner(page_id) or public.is_admin())
  with check (public.is_page_owner(page_id) or public.is_admin());
create policy "shares: owner or admin remove"
  on public.page_shares for delete to authenticated
  using (public.is_page_owner(page_id) or public.is_admin());

-- ---------- privileges (RLS above decides which rows) ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on all tables in schema public from anon;
