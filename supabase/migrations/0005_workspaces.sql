-- =====================================================================
-- 0005_workspaces.sql  Team Workspace v2: workspaces, spaces, tables,
-- personal workspaces, notifications, preferences. Everything in one go.
-- Run once in Supabase Dashboard -> SQL Editor -> New query -> Run.
-- All or nothing (begin/commit). The live site keeps working afterwards:
-- existing data moves into a "home" workspace and triggers fill workspace_id.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Core tables
-- ---------------------------------------------------------------------
create table public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique
              check (slug ~ '^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$' and char_length(slug) between 3 and 40
                     and slug not in ('new','admin','api','auth','login','settings','join','dev','w','workspaces','inbox','my-day','dashboard','tasks','pages','members','radar','search','static','favicon','_next')),
  name        text not null check (char_length(name) between 2 and 50),
  description text not null default '' check (char_length(description) <= 160),
  icon        text not null default '' check (char_length(icon) <= 16),
  icon_url    text,
  cover_url   text,
  color       text not null default '#0f766e' check (color ~ '^#[0-9a-fA-F]{6}$'),
  category    text not null default 'other',
  website     text check (website is null or website ~* '^https://'),
  kind        text not null default 'team' check (kind in ('team','personal')),
  visibility  text not null default 'invite' check (visibility in ('invite','link')),
  members_can_create_tasks  boolean not null default false,  -- owner must allow it
  members_can_create_spaces boolean not null default true,
  viewers_can_comment       boolean not null default false,
  who_can_invite text not null default 'admins' check (who_can_invite in ('admins','members')),
  auto_join   boolean not null default false,
  is_home     boolean not null default false,
  archived_at timestamptz,
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index workspaces_one_home on public.workspaces (is_home) where is_home;
create trigger workspaces_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  role         text not null default 'member' check (role in ('owner','admin','member','viewer')),
  joined_at    timestamptz not null default now(),
  last_seen_at timestamptz,
  primary key (workspace_id, user_id)
);
create unique index workspace_one_owner on public.workspace_members (workspace_id) where role = 'owner';
create index workspace_members_user_idx on public.workspace_members (user_id);

create table public.workspace_invites (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  code         text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  email        text check (email is null or char_length(email) <= 254),
  role         text not null default 'member' check (role in ('admin','member','viewer')),
  created_by   uuid default auth.uid() references public.profiles(id) on delete set null,
  expires_at   timestamptz,
  max_uses     int check (max_uses is null or max_uses > 0),
  uses         int not null default 0,
  revoked_at   timestamptz,
  created_at   timestamptz not null default now()
);
create index workspace_invites_ws_idx on public.workspace_invites (workspace_id);

create table public.labels (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 40),
  color        text not null default '#64748b' check (color ~ '^#[0-9a-fA-F]{6}$')
);
create unique index labels_ws_name on public.labels (workspace_id, lower(name));

create table public.user_preferences (
  user_id        uuid primary key references public.profiles(id) on delete cascade,
  theme          text not null default 'system' check (theme in ('light','dark','system')),
  accent         text not null default 'emerald' check (accent in ('emerald','indigo','blue','violet','rose','orange','graphite')),
  density        text not null default 'comfortable' check (density in ('comfortable','compact')),
  font_scale     text not null default 'default' check (font_scale in ('small','default','large')),
  reduce_motion  text not null default 'system' check (reduce_motion in ('system','on','off')),
  celebrations   boolean not null default true,
  sidebar_collapsed boolean not null default false,
  week_starts_on smallint not null default 1 check (week_starts_on in (0,1)),
  date_format    text not null default 'dmy' check (date_format in ('dmy','mdy','iso')),
  time_24h       boolean not null default true,
  default_home   text not null default 'home' check (default_home in ('home','last')),
  last_workspace_id uuid references public.workspaces(id) on delete set null,
  focus_minutes  smallint not null default 25 check (focus_minutes between 1 and 180),
  short_break_minutes smallint not null default 5 check (short_break_minutes between 1 and 60),
  long_break_minutes  smallint not null default 15 check (long_break_minutes between 1 and 120),
  sessions_before_long smallint not null default 4 check (sessions_before_long between 1 and 12),
  focus_sound    boolean not null default false,
  auto_start_breaks boolean not null default false,
  single_key_shortcuts boolean not null default true,
  notification_matrix jsonb not null default '{}'::jsonb,
  notifications_paused_until timestamptz,
  home_layout    jsonb not null default '{}'::jsonb,
  quote_categories text[] not null default '{}',
  show_quote     boolean not null default true,
  custom_quotes  jsonb not null default '[]'::jsonb,
  updated_at     timestamptz not null default now()
);
create trigger user_preferences_updated_at before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.profiles
  add column headline text check (headline is null or char_length(headline) <= 120),
  add column bio      text check (bio is null or char_length(bio) <= 2000),
  add column pronouns text check (pronouns is null or char_length(pronouns) <= 40),
  add column website  text check (website is null or (char_length(website) <= 300 and website ~* '^https://')),
  add column location text check (location is null or char_length(location) <= 80);

-- ---------------------------------------------------------------------
-- 2. Membership helpers (security definer so policies never recurse)
-- ---------------------------------------------------------------------
create or replace function public.ws_kind(ws uuid)
returns text language sql stable security definer set search_path = '' as $$
  select kind from public.workspaces where id = ws;
$$;

create or replace function public.ws_role(ws uuid)
returns text language sql stable security definer set search_path = '' as $$
  select role from public.workspace_members where workspace_id = ws and user_id = (select auth.uid());
$$;

-- The site super-admin counts as an admin of team workspaces only, never of personal ones.
create or replace function public.is_ws_admin(ws uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.ws_role(ws) in ('owner','admin'), false)
      or (public.is_admin() and public.ws_kind(ws) = 'team');
$$;

create or replace function public.is_ws_member(ws uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.ws_role(ws) is not null
      or (public.is_admin() and public.ws_kind(ws) = 'team');
$$;

create or replace function public.can_ws_write(ws uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_ws_admin(ws) or coalesce(public.ws_role(ws) = 'member', false);
$$;

create or replace function public.is_member_of(ws uuid, uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workspace_members where workspace_id = ws and user_id = uid);
$$;

create or replace function public.home_workspace_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.workspaces where is_home limit 1;
$$;

-- ---------------------------------------------------------------------
-- 3. Spaces (nested), pages and tables
-- ---------------------------------------------------------------------
create table public.spaces (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces(id) on delete cascade,
  parent_space_id uuid references public.spaces(id) on delete cascade,
  name            text not null check (char_length(name) between 1 and 80),
  icon            text not null default '' check (char_length(icon) <= 16),
  icon_url        text,
  cover_url       text,
  color           text not null default '#64748b' check (color ~ '^#[0-9a-fA-F]{6}$'),
  description     text not null default '' check (char_length(description) <= 500),
  access          text not null default 'open' check (access in ('open','closed','private','admins')),
  effective_access text not null default 'open',
  path            uuid[] not null default '{}',
  position        double precision not null default 0,
  created_by      uuid default auth.uid() references public.profiles(id) on delete set null,
  archived_at     timestamptz,
  deleted_at      timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index spaces_tree_idx on public.spaces (workspace_id, parent_space_id, position);
create trigger spaces_updated_at before update on public.spaces
  for each row execute function public.set_updated_at();

create table public.space_members (
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id  uuid not null references public.profiles(id) on delete cascade,
  role     text not null default 'editor' check (role in ('owner','editor','commenter','viewer')),
  primary key (space_id, user_id)
);
create index space_members_user_idx on public.space_members (user_id);

create or replace function public.access_rank(a text)
returns int language sql immutable set search_path = '' as $$
  select case a when 'open' then 0 when 'closed' then 1 when 'private' then 2 when 'admins' then 3 else 0 end;
$$;

-- Keeps path (ancestors + self) and effective_access right; rejects cycles and
-- a child that is looser than its parent. Children are re-synced after a parent changes.
create or replace function public.spaces_sync()
returns trigger language plpgsql security definer set search_path = '' as $$
declare p public.spaces;
begin
  if new.parent_space_id is null then
    new.path := array[new.id];
    new.effective_access := new.access;
  else
    select * into p from public.spaces where id = new.parent_space_id;
    if p.id is null then raise exception 'Parent space not found'; end if;
    if p.workspace_id <> new.workspace_id then raise exception 'Parent space is in another workspace'; end if;
    if new.id = any (p.path) then raise exception 'A space cannot be moved inside itself'; end if;
    if public.access_rank(new.access) < public.access_rank(p.effective_access) then
      raise exception 'A sub-space cannot be more open than its parent (%)', p.effective_access;
    end if;
    new.path := p.path || new.id;
    new.effective_access := new.access;
  end if;
  return new;
end; $$;
create trigger spaces_sync_biu before insert or update of parent_space_id, access, workspace_id on public.spaces
  for each row execute function public.spaces_sync();

create or replace function public.spaces_resync_children()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.path is distinct from old.path or new.access is distinct from old.access then
    -- a no-op update on each child re-runs spaces_sync (which also re-checks strictness)
    update public.spaces set parent_space_id = parent_space_id where parent_space_id = new.id;
  end if;
  return null;
end; $$;
create trigger spaces_resync_aiu after update on public.spaces
  for each row execute function public.spaces_resync_children();

create or replace function public.space_ws(sp uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select workspace_id from public.spaces where id = sp;
$$;

-- Can the caller see that this space exists? Walks the ancestor chain.
create or replace function public.can_view_space(sp uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare s public.spaces;
begin
  select * into s from public.spaces where id = sp;
  if s.id is null then return false; end if;
  if not public.is_ws_member(s.workspace_id) then return false; end if;
  if public.is_ws_admin(s.workspace_id) then return true; end if;
  return not exists (
    select 1 from public.spaces a
    where a.id = any (s.path)
      and (a.access = 'admins'
           or (a.access = 'private' and not exists (
                 select 1 from public.space_members m where m.space_id = a.id and m.user_id = (select auth.uid()))))
  );
end; $$;

create or replace function public.space_role(sp uuid)
returns text language plpgsql stable security definer set search_path = '' as $$
declare s public.spaces; r text; wr text;
begin
  select * into s from public.spaces where id = sp;
  if s.id is null or not public.can_view_space(sp) then return null; end if;
  if public.is_ws_admin(s.workspace_id) then return 'owner'; end if;
  wr := public.ws_role(s.workspace_id);
  select role into r from public.space_members where space_id = sp and user_id = (select auth.uid());
  if r is null then
    r := case when s.access = 'open' then 'editor' else 'viewer' end;
  end if;
  if wr = 'viewer' and r in ('owner','editor') then r := 'viewer'; end if;
  return r;
end; $$;

create or replace function public.can_edit_space(sp uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.space_role(sp) in ('owner','editor'), false);
$$;
create or replace function public.can_comment_space(sp uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.space_role(sp) in ('owner','editor','commenter'), false);
$$;

-- pages
alter table public.pages
  add column workspace_id uuid references public.workspaces(id) on delete cascade,
  add column space_id uuid references public.spaces(id) on delete set null,
  add column parent_page_id uuid references public.pages(id) on delete cascade,
  add column icon text not null default '' check (char_length(icon) <= 16),
  add column cover_url text,
  add column position double precision not null default 0,
  add column full_width boolean not null default false,
  add column small_text boolean not null default false,
  add column locked boolean not null default false,
  add column content_json jsonb,
  add column deleted_at timestamptz;
alter table public.pages drop constraint pages_visibility_check;
alter table public.pages add constraint pages_visibility_check check (visibility in ('private','team','space'));
alter table public.pages add column search tsvector
  generated always as (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(content, ''))) stored;
create index pages_search_idx on public.pages using gin (search);
create index pages_ws_idx on public.pages (workspace_id);
create index pages_space_idx on public.pages (space_id, parent_page_id, position);

create table public.page_versions (
  id           uuid primary key default gen_random_uuid(),
  page_id      uuid not null references public.pages(id) on delete cascade,
  title        text not null,
  content      text not null,
  content_json jsonb,
  edited_by    uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index page_versions_page_idx on public.page_versions (page_id, created_at desc);

create or replace function public.pages_snapshot()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.title is distinct from old.title or new.content is distinct from old.content
     or new.content_json is distinct from old.content_json then
    insert into public.page_versions (page_id, title, content, content_json, edited_by)
    values (old.id, old.title, old.content, old.content_json, (select auth.uid()));
    delete from public.page_versions
    where page_id = old.id and id not in (
      select id from public.page_versions where page_id = old.id order by created_at desc limit 30);
  end if;
  return new;
end; $$;
create trigger pages_snapshot_au after update on public.pages
  for each row execute function public.pages_snapshot();

-- tables (databases)
create table public.db_tables (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces(id) on delete cascade,
  space_id        uuid references public.spaces(id) on delete cascade,
  parent_page_id  uuid references public.pages(id) on delete cascade,
  kind            text not null default 'custom' check (kind in ('custom','tasks')),
  name            text not null default 'Untitled table' check (char_length(name) between 1 and 120),
  icon            text not null default '' check (char_length(icon) <= 16),
  description     text not null default '' check (char_length(description) <= 500),
  locked          boolean not null default false,
  next_row_number bigint not null default 1,
  position        double precision not null default 0,
  created_by      uuid default auth.uid() references public.profiles(id) on delete set null,
  deleted_at      timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create unique index db_tables_one_tasks on public.db_tables (workspace_id) where kind = 'tasks';
create index db_tables_ws_idx on public.db_tables (workspace_id, space_id);
create trigger db_tables_updated_at before update on public.db_tables
  for each row execute function public.set_updated_at();

create table public.db_columns (
  id         uuid primary key default gen_random_uuid(),
  table_id   uuid not null references public.db_tables(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 80),
  type       text not null check (type in ('title','text','number','select','multi_select','status','date','person','checkbox',
                'url','email','phone','files','relation','rollup','formula','rating','progress',
                'created_time','created_by','last_edited_time','last_edited_by','unique_id')),
  config     jsonb not null default '{}'::jsonb,
  is_builtin boolean not null default false,
  position   double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index db_columns_name_idx on public.db_columns (table_id, lower(name));
create trigger db_columns_updated_at before update on public.db_columns
  for each row execute function public.set_updated_at();

create table public.db_rows (
  id         uuid primary key default gen_random_uuid(),
  table_id   uuid not null references public.db_tables(id) on delete cascade,
  "values"   jsonb not null default '{}'::jsonb,
  position   double precision not null default 0,
  row_number bigint not null default 0,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
alter table public.db_rows add column search tsvector;  -- filled by db_rows_before()
create index db_rows_table_idx on public.db_rows (table_id, position);
create index db_rows_values_idx on public.db_rows using gin ("values");
create index db_rows_search_idx on public.db_rows using gin (search);

create or replace function public.db_rows_before()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.db_tables set next_row_number = next_row_number + 1
    where id = new.table_id returning next_row_number - 1 into new.row_number;
    new.updated_by := coalesce(new.updated_by, (select auth.uid()));
    new.search := to_tsvector('simple', new."values"::text);
  else
    new.updated_at := now();
    new.updated_by := coalesce((select auth.uid()), new.updated_by);
    new.row_number := old.row_number;
    new.search := to_tsvector('simple', new."values"::text);
  end if;
  return new;
end; $$;
create trigger db_rows_biu before insert or update on public.db_rows
  for each row execute function public.db_rows_before();

alter table public.pages add column parent_table_row_id uuid references public.db_rows(id) on delete cascade;

create table public.db_relations (
  from_row  uuid not null references public.db_rows(id) on delete cascade,
  column_id uuid not null references public.db_columns(id) on delete cascade,
  to_row    uuid not null references public.db_rows(id) on delete cascade,
  primary key (from_row, column_id, to_row)
);
create index db_relations_to_idx on public.db_relations (to_row, column_id);

create table public.db_views (
  id       uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.db_tables(id) on delete cascade,
  name     text not null check (char_length(name) between 1 and 80),
  type     text not null default 'table' check (type in ('table','board','calendar','timeline','gallery','list','chart','form')),
  config   jsonb not null default '{}'::jsonb,
  owner_id uuid references public.profiles(id) on delete cascade,
  position double precision not null default 0
);
create index db_views_table_idx on public.db_views (table_id);

create table public.db_automations (
  id         uuid primary key default gen_random_uuid(),
  table_id   uuid not null references public.db_tables(id) on delete cascade,
  "trigger"  jsonb not null,
  "action"   jsonb not null,
  enabled    boolean not null default true,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null
);

create or replace function public.table_ws(t uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select workspace_id from public.db_tables where id = t;
$$;
create or replace function public.table_space(t uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select space_id from public.db_tables where id = t;
$$;
create or replace function public.table_locked(t uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(locked, false) from public.db_tables where id = t;
$$;
create or replace function public.can_view_table(t uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select case when public.table_space(t) is null then public.is_ws_member(public.table_ws(t))
              else public.can_view_space(public.table_space(t)) end;
$$;
create or replace function public.can_edit_table(t uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select case when public.table_space(t) is null then public.can_ws_write(public.table_ws(t))
              else public.can_edit_space(public.table_space(t)) end;
$$;
-- changing columns on a locked table needs a space owner or workspace admin
create or replace function public.can_change_columns(t uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.can_edit_table(t)
     and (not public.table_locked(t)
          or public.is_ws_admin(public.table_ws(t))
          or (public.table_space(t) is not null and public.space_role(public.table_space(t)) = 'owner'));
$$;

-- ---------------------------------------------------------------------
-- 4. Existing tables get a workspace; new task-side tables
-- ---------------------------------------------------------------------
alter table public.tasks
  add column workspace_id uuid references public.workspaces(id) on delete cascade,
  add column space_id uuid references public.spaces(id) on delete set null,
  add column status text not null default 'todo' check (status in ('backlog','todo','in_progress','review','done')),
  add column position double precision not null default 0,
  add column properties jsonb not null default '{}'::jsonb;
alter table public.repos add column workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.repos drop constraint repos_owner_name_key;

create table public.task_checklist_items (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks(id) on delete cascade,
  text       text not null check (char_length(text) between 1 and 300),
  done       boolean not null default false,
  position   double precision not null default 0,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index task_checklist_task_idx on public.task_checklist_items (task_id, position);
create trigger task_checklist_updated_at before update on public.task_checklist_items
  for each row execute function public.set_updated_at();

create table public.task_labels (
  task_id  uuid not null references public.tasks(id) on delete cascade,
  label_id uuid not null references public.labels(id) on delete cascade,
  primary key (task_id, label_id)
);

-- Decision: one `comments` table for tasks, pages and table rows (exactly one target).
create table public.comments (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  task_id      uuid references public.tasks(id) on delete cascade,
  page_id      uuid references public.pages(id) on delete cascade,
  row_id       uuid references public.db_rows(id) on delete cascade,
  author_id    uuid default auth.uid() references public.profiles(id) on delete set null,
  body         text not null check (char_length(body) between 1 and 5000),
  created_at   timestamptz not null default now(),
  edited_at    timestamptz,
  check (num_nonnulls(task_id, page_id, row_id) = 1)
);
create index comments_task_idx on public.comments (task_id, created_at);
create index comments_page_idx on public.comments (page_id, created_at);
create index comments_row_idx  on public.comments (row_id, created_at);

create table public.notifications (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  workspace_id uuid references public.workspaces(id) on delete cascade,
  kind         text not null,
  title        text not null,
  body         text not null default '',
  url          text not null default '/' check (url like '/%'),
  actor_id     uuid references public.profiles(id) on delete set null,
  read_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, read_at, created_at desc);

create table public.favorites (
  user_id      uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  kind         text not null check (kind in ('task','page')),
  item_id      uuid not null,
  position     double precision not null default 0,
  primary key (user_id, kind, item_id)
);

create table public.focus_sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at   timestamptz,
  minutes    int not null default 0 check (minutes between 0 and 600),
  task_id    uuid references public.tasks(id) on delete set null
);
create index focus_sessions_user_idx on public.focus_sessions (user_id, started_at desc);

create table public.user_day_plans (
  user_id  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  day      date not null,
  task_ids uuid[] not null default '{}',
  row_ids  uuid[] not null default '{}',
  primary key (user_id, day)
);

-- ---------------------------------------------------------------------
-- 5. More helpers
-- ---------------------------------------------------------------------
create or replace function public.task_ws(t uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select workspace_id from public.tasks where id = t;
$$;
create or replace function public.page_ws(p uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select workspace_id from public.pages where id = p;
$$;
create or replace function public.row_table(r uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select table_id from public.db_rows where id = r;
$$;
create or replace function public.ws_flag(ws uuid, flag text)
returns boolean language sql stable security definer set search_path = '' as $$
  select case flag
    when 'create_tasks'  then members_can_create_tasks
    when 'create_spaces' then members_can_create_spaces
    when 'viewer_comments' then viewers_can_comment
    when 'members_invite' then who_can_invite = 'members'
    else false end
  from public.workspaces where id = ws;
$$;
create or replace function public.can_invite(ws uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.ws_kind(ws) = 'team'
     and (public.is_ws_admin(ws) or (public.can_ws_write(ws) and coalesce(public.ws_flag(ws, 'members_invite'), false)));
$$;

create or replace function public.can_view_page(p uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare pg public.pages; uid uuid := (select auth.uid());
begin
  select * into pg from public.pages where id = p;
  if pg.id is null then return false; end if;
  if pg.owner_id = uid then return true; end if;
  if exists (select 1 from public.page_shares where page_id = p and user_id = uid) then return true; end if;
  if pg.workspace_id is null then return public.is_admin(); end if;
  if public.is_ws_admin(pg.workspace_id) then return true; end if;
  if not public.is_ws_member(pg.workspace_id) then return false; end if;
  if pg.visibility = 'team' then return pg.space_id is null or public.can_view_space(pg.space_id); end if;
  if pg.visibility = 'space' then return pg.space_id is not null and public.can_view_space(pg.space_id); end if;
  return false;
end; $$;

create or replace function public.can_edit_page(p uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare pg public.pages; uid uuid := (select auth.uid());
begin
  select * into pg from public.pages where id = p;
  if pg.id is null then return false; end if;
  if pg.owner_id = uid then return true; end if;
  if pg.workspace_id is not null and public.is_ws_admin(pg.workspace_id) then return true; end if;
  if pg.workspace_id is null and public.is_admin() then return true; end if;
  if pg.locked then return false; end if;
  if exists (select 1 from public.page_shares where page_id = p and user_id = uid and can_edit) then return true; end if;
  if pg.visibility = 'space' and pg.space_id is not null and public.can_edit_space(pg.space_id) then return true; end if;
  return false;
end; $$;

create or replace function public.can_view_comment_target(t uuid, p uuid, r uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when t is not null then public.is_ws_member(public.task_ws(t))
    when p is not null then public.can_view_page(p)
    when r is not null then public.can_view_table(public.row_table(r))
    else false end;
$$;

-- ---------------------------------------------------------------------
-- 6. Home workspace, tasks table definition, sign-up handling
-- ---------------------------------------------------------------------
create or replace function public.ensure_tasks_table(ws uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  select id into t from public.db_tables where workspace_id = ws and kind = 'tasks';
  if t is not null then return t; end if;
  insert into public.db_tables (workspace_id, kind, name, created_by)
  values (ws, 'tasks', 'Tasks', null) returning id into t;
  insert into public.db_columns (table_id, name, type, config, is_builtin, position) values
    (t, 'Title',     'title',       '{}', true, 1),
    (t, 'Status',    'status',      '{"options":[{"name":"Backlog","group":"todo"},{"name":"To do","group":"todo"},{"name":"In progress","group":"in_progress"},{"name":"Review","group":"in_progress"},{"name":"Done","group":"done"}]}', true, 2),
    (t, 'Priority',  'select',      '{"options":[{"name":"Low","color":"slate"},{"name":"Medium","color":"blue"},{"name":"High","color":"orange"},{"name":"Urgent","color":"red"}]}', true, 3),
    (t, 'Due date',  'date',        '{"show_on_home":true}', true, 4),
    (t, 'Assignees', 'person',      '{"multiple":true}', true, 5),
    (t, 'Labels',    'multi_select','{}', true, 6),
    (t, 'Progress',  'progress',    '{}', true, 7);
  return t;
end; $$;

create or replace function public.ensure_home(owner uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare h uuid;
begin
  select id into h from public.workspaces where is_home;
  if h is not null then return h; end if;
  insert into public.workspaces (slug, name, is_home, auto_join, created_by, members_can_create_tasks, category)
  values ('home', 'Team Workspace', true, true, owner, true, 'society') returning id into h;
  insert into public.workspace_members (workspace_id, user_id, role) values (h, owner, 'owner');
  perform public.ensure_tasks_table(h);
  return h;
end; $$;

create unique index workspaces_one_personal on public.workspaces (created_by) where kind = 'personal';

create or replace function public.create_personal_workspace(uid uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare w uuid; nm text;
begin
  select id into w from public.workspaces where kind = 'personal' and created_by = uid;
  if w is not null then return w; end if;
  select left(coalesce(nullif(trim(full_name), ''), 'My'), 30) || '''s space' into nm from public.profiles where id = uid;
  insert into public.workspaces (slug, name, kind, created_by, category)
  values ('me-' || replace(uid::text, '-', ''), coalesce(nm, 'My space'), 'personal', uid, 'personal')
  returning id into w;
  insert into public.workspace_members (workspace_id, user_id, role) values (w, uid, 'owner');
  perform public.ensure_tasks_table(w);
  return w;
end; $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare h uuid;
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

  insert into public.user_preferences (user_id) values (new.id) on conflict do nothing;

  -- the first ever user owns the home workspace; everyone else joins it automatically
  h := public.ensure_home(new.id);
  insert into public.workspace_members (workspace_id, user_id, role)
  select w.id, new.id, 'member' from public.workspaces w
  where w.auto_join and w.kind = 'team' and w.archived_at is null
  on conflict do nothing;

  perform public.create_personal_workspace(new.id);
  return new;
end; $$;

-- ---------------------------------------------------------------------
-- 7. Backfill existing data
-- ---------------------------------------------------------------------
do $$
declare owner uuid; h uuid; gs uuid;
begin
  select id into owner from public.profiles where role = 'admin' order by created_at limit 1;
  if owner is null then select id into owner from public.profiles order by created_at limit 1; end if;
  if owner is null then return; end if;

  h := public.ensure_home(owner);

  insert into public.workspace_members (workspace_id, user_id, role)
  select h, p.id, case when p.role = 'admin' then 'admin' else 'member' end
  from public.profiles p where p.id <> owner
  on conflict do nothing;

  update public.tasks set workspace_id = h where workspace_id is null;
  update public.pages set workspace_id = h where workspace_id is null;
  update public.repos set workspace_id = h where workspace_id is null;

  insert into public.spaces (workspace_id, name, icon, access, created_by, description)
  values (h, 'General', '', 'open', owner, 'Pages that existed before workspaces.') returning id into gs;
  update public.pages set space_id = gs where workspace_id = h and space_id is null;

  update public.tasks t set status = case
      when exists (select 1 from public.task_assignees a where a.task_id = t.id)
           and not exists (select 1 from public.task_assignees a where a.task_id = t.id and a.status <> 'done') then 'done'
      when exists (select 1 from public.task_assignees a where a.task_id = t.id and a.status = 'in_progress') then 'in_progress'
      else 'todo' end;

  perform public.create_personal_workspace(p.id) from public.profiles p;
  insert into public.user_preferences (user_id) select id from public.profiles on conflict do nothing;
  perform public.ensure_tasks_table(id) from public.workspaces;
end $$;

alter table public.tasks alter column workspace_id set not null;
alter table public.pages alter column workspace_id set not null;
alter table public.repos alter column workspace_id set not null;
create index tasks_ws_idx on public.tasks (workspace_id, status, position);
create index tasks_space_idx on public.tasks (space_id);
create index repos_ws_idx on public.repos (workspace_id);
create unique index repos_ws_owner_name on public.repos (workspace_id, owner, name);

-- the old view froze its column list; rebuild it so it carries the new columns
drop view public.task_overview;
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

-- ---------------------------------------------------------------------
-- 8. Triggers: compatibility, guards, cascades
-- ---------------------------------------------------------------------
create or replace function public.fill_home_workspace()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.workspace_id is null then new.workspace_id := public.home_workspace_id(); end if;
  return new;
end; $$;
create trigger tasks_fill_ws before insert on public.tasks for each row execute function public.fill_home_workspace();
create trigger pages_fill_ws before insert on public.pages for each row execute function public.fill_home_workspace();
create trigger repos_fill_ws before insert on public.repos for each row execute function public.fill_home_workspace();

create or replace function public.forbid_scope_change()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and (to_jsonb(new)->>'workspace_id' is distinct from to_jsonb(old)->>'workspace_id'
          or to_jsonb(new)->>'kind' is distinct from to_jsonb(old)->>'kind'
          or to_jsonb(new)->>'is_home' is distinct from to_jsonb(old)->>'is_home'
          or to_jsonb(new)->>'created_by' is distinct from to_jsonb(old)->>'created_by' and tg_table_name = 'workspaces') then
    raise exception 'workspace, kind, home flag and creator cannot be changed';
  end if;
  return new;
end; $$;
create trigger tasks_scope  before update on public.tasks      for each row execute function public.forbid_scope_change();
create trigger pages_scope  before update on public.pages      for each row execute function public.forbid_scope_change();
create trigger repos_scope  before update on public.repos      for each row execute function public.forbid_scope_change();
create trigger spaces_scope before update on public.spaces     for each row execute function public.forbid_scope_change();
create trigger dbt_scope    before update on public.db_tables  for each row execute function public.forbid_scope_change();
create trigger ws_scope     before update on public.workspaces for each row execute function public.forbid_scope_change();

-- only the owner decides whether plain members may create tasks
create or replace function public.guard_owner_settings()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and new.members_can_create_tasks is distinct from old.members_can_create_tasks
     and public.ws_role(old.id) is distinct from 'owner' then
    raise exception 'Only the workspace owner can change whether members may create tasks';
  end if;
  return new;
end; $$;
create trigger ws_owner_settings before update on public.workspaces
  for each row execute function public.guard_owner_settings();

create or replace function public.guard_member_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare k text; c uuid;
begin
  select kind, created_by into k, c from public.workspaces where id = new.workspace_id;
  if k = 'personal' and new.user_id is distinct from c then
    raise exception 'A personal workspace has exactly one member';
  end if;
  return new;
end; $$;
create trigger members_guard before insert on public.workspace_members
  for each row execute function public.guard_member_insert();

create or replace function public.guard_invite_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.ws_kind(new.workspace_id) = 'personal' then
    raise exception 'Personal workspaces cannot have invites';
  end if;
  return new;
end; $$;
create trigger invites_guard before insert on public.workspace_invites
  for each row execute function public.guard_invite_insert();

-- creator becomes space owner; admins-only needs a workspace admin; members must belong to the workspace
create or replace function public.spaces_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and new.access = 'admins'
     and (tg_op = 'INSERT' or old.access is distinct from 'admins')
     and not public.is_ws_admin(new.workspace_id) then
    raise exception 'Only workspace admins can make an admins-only space';
  end if;
  return new;
end; $$;
create trigger spaces_guard_biu before insert or update on public.spaces
  for each row execute function public.spaces_guard();

create or replace function public.spaces_owner_member()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.created_by is not null and public.is_member_of(new.workspace_id, new.created_by) then
    insert into public.space_members (space_id, user_id, role) values (new.id, new.created_by, 'owner')
    on conflict do nothing;
  end if;
  return null;
end; $$;
create trigger spaces_owner_ai after insert on public.spaces
  for each row execute function public.spaces_owner_member();

create or replace function public.space_members_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_member_of(public.space_ws(new.space_id), new.user_id) then
    raise exception 'Only workspace members can be added to a space';
  end if;
  return new;
end; $$;
create trigger space_members_guard_biu before insert or update on public.space_members
  for each row execute function public.space_members_guard();

-- a task in an admins-only space can only go to workspace owners/admins; assignee must be a member
create or replace function public.assignee_space_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
declare t public.tasks; sp public.spaces;
begin
  select * into t from public.tasks where id = new.task_id;
  if not public.is_member_of(t.workspace_id, new.user_id) then
    raise exception 'Assignee must be a member of the workspace';
  end if;
  if t.space_id is not null then
    select * into sp from public.spaces where id = t.space_id;
    if exists (select 1 from public.spaces a where a.id = any (sp.path) and a.access = 'admins')
       and coalesce((select role from public.workspace_members
                     where workspace_id = t.workspace_id and user_id = new.user_id), '') not in ('owner','admin') then
      raise exception 'Tasks in an admins-only space can only be assigned to admins';
    end if;
  end if;
  return new;
end; $$;
create trigger assignee_space_guard_bi before insert on public.task_assignees
  for each row execute function public.assignee_space_guard();

-- comments take their workspace from the thing they are on
create or replace function public.comments_fill()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.workspace_id := case
    when new.task_id is not null then public.task_ws(new.task_id)
    when new.page_id is not null then public.page_ws(new.page_id)
    else public.table_ws(public.row_table(new.row_id)) end;
  return new;
end; $$;
create trigger comments_fill_bi before insert on public.comments
  for each row execute function public.comments_fill();

-- deleting an account deletes its personal workspace
create or replace function public.profiles_delete_personal()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.workspaces where kind = 'personal' and created_by = old.id;
  return old;
end; $$;
create trigger profiles_delete_personal_bd before delete on public.profiles
  for each row execute function public.profiles_delete_personal();

-- assignee guard now trusts workspace admins, not just the site admin
create or replace function public.guard_assignee_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and not public.is_ws_admin(public.task_ws(old.task_id)) then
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

create or replace function public.guard_page_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or public.is_ws_admin(old.workspace_id) or old.owner_id = (select auth.uid()) then
    return new;
  end if;
  if new.owner_id is distinct from old.owner_id
  or new.visibility is distinct from old.visibility
  or new.locked is distinct from old.locked then
    raise exception 'Only the owner or an admin can change sharing settings';
  end if;
  return new;
end; $$;

-- ---------------------------------------------------------------------
-- 9. Notification triggers (clients never insert notifications)
-- ---------------------------------------------------------------------
create or replace function public.notify_assignment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare t public.tasks;
begin
  if new.user_id is not distinct from (select auth.uid()) then return new; end if;
  select * into t from public.tasks where id = new.task_id;
  insert into public.notifications (user_id, workspace_id, kind, title, body, url, actor_id)
  values (new.user_id, t.workspace_id, 'assigned', 'You were assigned a task', left(t.title, 140), '/tasks/' || t.id, (select auth.uid()));
  return new;
end; $$;
create trigger task_assignees_notify after insert on public.task_assignees
  for each row execute function public.notify_assignment();

create or replace function public.notify_comment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  who text;
  link text;
  pat constant text := '@\[[^\]]*\]\(([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})\)';
begin
  select coalesce(nullif(full_name, ''), 'Someone') into who from public.profiles where id = new.author_id;
  link := case when new.task_id is not null then '/tasks/' || new.task_id
               when new.page_id is not null then '/pages/' || new.page_id else '/' end;
  insert into public.notifications (user_id, workspace_id, kind, title, body, url, actor_id)
  select r.u, new.workspace_id, 'comment', coalesce(who, 'Someone') || ' commented', left(new.body, 140), link, new.author_id
  from (
    select user_id as u from public.task_assignees where task_id = new.task_id
    union select created_by from public.tasks where id = new.task_id
    union select owner_id from public.pages where id = new.page_id
    union select created_by from public.db_rows where id = new.row_id
    union select m[1]::uuid from regexp_matches(new.body, pat, 'g') as m
  ) r
  where r.u is not null and r.u is distinct from new.author_id and public.is_member_of(new.workspace_id, r.u);
  return new;
end; $$;
create trigger comments_notify after insert on public.comments
  for each row execute function public.notify_comment();

create or replace function public.notify_invite()
returns trigger language plpgsql security definer set search_path = '' as $$
declare uid uuid; nm text;
begin
  if new.email is null then return new; end if;
  select id into uid from public.profiles where lower(email) = lower(new.email) limit 1;
  if uid is null then return new; end if;
  select name into nm from public.workspaces where id = new.workspace_id;
  insert into public.notifications (user_id, workspace_id, kind, title, body, url, actor_id)
  values (uid, null, 'invite', 'You were invited to ' || nm, '', '/join/' || new.code, new.created_by);
  return new;
end; $$;
create trigger invites_notify after insert on public.workspace_invites
  for each row execute function public.notify_invite();

-- ---------------------------------------------------------------------
-- 10. RPCs
-- ---------------------------------------------------------------------
create or replace function public.slug_available(p_slug text)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_slug ~ '^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$' and char_length(p_slug) between 3 and 40
     and p_slug not in ('new','admin','api','auth','login','settings','join','dev','w','workspaces','inbox','my-day','dashboard','tasks','pages','members','radar','search','static','favicon','_next')
     and not exists (select 1 from public.workspaces where slug = p_slug);
$$;

create or replace function public.create_workspace(
  p_name text, p_slug text, p_icon text default '', p_color text default '#0f766e',
  p_description text default '', p_category text default 'other', p_visibility text default 'invite',
  p_members_can_create_tasks boolean default false, p_viewers_can_comment boolean default false)
returns public.workspaces language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); w public.workspaces;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if not public.slug_available(p_slug) then raise exception 'That web address is taken or not allowed'; end if;
  if (select count(*) from public.workspaces where created_by = uid and kind = 'team') >= 20 then
    raise exception 'You have reached the limit of 20 workspaces';
  end if;
  insert into public.workspaces (slug, name, icon, color, description, category, visibility, kind, created_by,
                                 members_can_create_tasks, viewers_can_comment)
  values (p_slug, p_name, coalesce(p_icon, ''), coalesce(p_color, '#0f766e'), coalesce(p_description, ''),
          coalesce(p_category, 'other'), coalesce(p_visibility, 'invite'), 'team', uid,
          coalesce(p_members_can_create_tasks, false), coalesce(p_viewers_can_comment, false))
  returning * into w;
  insert into public.workspace_members (workspace_id, user_id, role) values (w.id, uid, 'owner');
  perform public.ensure_tasks_table(w.id);
  return w;
end; $$;

create or replace function public.accept_invite(p_code text)
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); inv public.workspace_invites; ws public.workspaces; em text;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select * into inv from public.workspace_invites where code = p_code for update;
  if inv.id is null or inv.revoked_at is not null
     or (inv.expires_at is not null and inv.expires_at < now())
     or (inv.max_uses is not null and inv.uses >= inv.max_uses) then
    raise exception 'This invite is not valid any more';
  end if;
  select * into ws from public.workspaces where id = inv.workspace_id;
  if ws.kind = 'personal' or ws.archived_at is not null then raise exception 'This invite is not valid any more'; end if;
  if inv.email is not null then
    select email into em from public.profiles where id = uid;
    if lower(coalesce(em, '')) <> lower(inv.email) then raise exception 'This invite was sent to a different email address'; end if;
  end if;
  if public.is_member_of(ws.id, uid) then return ws.slug; end if;
  insert into public.workspace_members (workspace_id, user_id, role) values (ws.id, uid, inv.role);
  update public.workspace_invites set uses = uses + 1 where id = inv.id;
  return ws.slug;
end; $$;

create or replace function public.transfer_ownership(ws uuid, new_owner uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if public.ws_kind(ws) is distinct from 'team' then raise exception 'Not available for this workspace'; end if;
  if public.ws_role(ws) is distinct from 'owner' then raise exception 'Only the owner can transfer ownership'; end if;
  if not public.is_member_of(ws, new_owner) then raise exception 'The new owner must be a member'; end if;
  if new_owner = uid then return; end if;
  update public.workspace_members set role = 'admin' where workspace_id = ws and user_id = uid;
  update public.workspace_members set role = 'owner' where workspace_id = ws and user_id = new_owner;
end; $$;

create or replace function public.leave_workspace(ws uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare r text := public.ws_role(ws);
begin
  if public.ws_kind(ws) is distinct from 'team' then raise exception 'You cannot leave this workspace'; end if;
  if r is null then return; end if;
  if r = 'owner' then raise exception 'Transfer ownership before leaving'; end if;
  delete from public.workspace_members where workspace_id = ws and user_id = (select auth.uid());
end; $$;

revoke execute on function public.create_workspace(text,text,text,text,text,text,text,boolean,boolean), public.accept_invite(text),
  public.transfer_ownership(uuid,uuid), public.leave_workspace(uuid), public.slug_available(text) from public, anon;
grant execute on function public.create_workspace(text,text,text,text,text,text,text,boolean,boolean), public.accept_invite(text),
  public.transfer_ownership(uuid,uuid), public.leave_workspace(uuid), public.slug_available(text) to authenticated;
revoke execute on function public.ensure_home(uuid), public.ensure_tasks_table(uuid), public.create_personal_workspace(uuid)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 11. Row Level Security
-- Note: policies that must work for the INSERT ... RETURNING of a brand new row
-- also accept `created_by = auth.uid()`, because helper functions cannot see
-- the row being inserted by the same statement.
-- ---------------------------------------------------------------------
alter table public.workspaces         enable row level security;
alter table public.workspace_members  enable row level security;
alter table public.workspace_invites  enable row level security;
alter table public.labels             enable row level security;
alter table public.task_labels        enable row level security;
alter table public.task_checklist_items enable row level security;
alter table public.comments           enable row level security;
alter table public.notifications      enable row level security;
alter table public.user_preferences   enable row level security;
alter table public.favorites          enable row level security;
alter table public.focus_sessions     enable row level security;
alter table public.user_day_plans     enable row level security;
alter table public.spaces             enable row level security;
alter table public.space_members      enable row level security;
alter table public.page_versions      enable row level security;
alter table public.db_tables          enable row level security;
alter table public.db_columns         enable row level security;
alter table public.db_rows            enable row level security;
alter table public.db_relations       enable row level security;
alter table public.db_views           enable row level security;
alter table public.db_automations     enable row level security;

-- drop the old "everyone signed in" policies
drop policy "tasks: signed-in users can read" on public.tasks;
drop policy "tasks: admins insert" on public.tasks;
drop policy "tasks: admins update" on public.tasks;
drop policy "tasks: admins delete" on public.tasks;
drop policy "assignees: signed-in users can read" on public.task_assignees;
drop policy "assignees: admins assign" on public.task_assignees;
drop policy "assignees: self or admin update" on public.task_assignees;
drop policy "assignees: admins unassign" on public.task_assignees;
drop policy "updates: signed-in users can read" on public.task_updates;
drop policy "links: signed-in users can read" on public.task_links;
drop policy "links: admins or assignees add" on public.task_links;
drop policy "links: creator or admin delete" on public.task_links;
drop policy "pages: read if allowed" on public.pages;
drop policy "pages: create as self" on public.pages;
drop policy "pages: edit if allowed" on public.pages;
drop policy "pages: owner or admin delete" on public.pages;
drop policy "shares: see own shares, or owner/admin sees all for page" on public.page_shares;
drop policy "shares: owner or admin add" on public.page_shares;
drop policy "shares: owner or admin change" on public.page_shares;
drop policy "shares: owner or admin remove" on public.page_shares;
drop policy "repos: signed-in read" on public.repos;
drop policy "repos: admin insert" on public.repos;
drop policy "repos: admin delete" on public.repos;

-- workspaces (insert only through create_workspace)
create policy "ws: members read" on public.workspaces for select to authenticated
  using (public.is_ws_member(id));
create policy "ws: admins update" on public.workspaces for update to authenticated
  using (public.is_ws_admin(id)) with check (public.is_ws_admin(id));
create policy "ws: owner deletes" on public.workspaces for delete to authenticated
  using (public.ws_role(id) = 'owner' and not is_home);

create policy "members: read in my workspaces" on public.workspace_members for select to authenticated
  using (public.is_ws_member(workspace_id));
create policy "members: admins add" on public.workspace_members for insert to authenticated
  with check (public.is_ws_admin(workspace_id) and role <> 'owner');
create policy "members: admins change role" on public.workspace_members for update to authenticated
  using (public.is_ws_admin(workspace_id) and role <> 'owner')
  with check (public.is_ws_admin(workspace_id) and role <> 'owner');
create policy "members: touch own row" on public.workspace_members for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and role = public.ws_role(workspace_id));
create policy "members: admins remove, anyone leaves" on public.workspace_members for delete to authenticated
  using (role <> 'owner' and (public.is_ws_admin(workspace_id) or user_id = (select auth.uid())));

create policy "invites: read" on public.workspace_invites for select to authenticated
  using (public.can_invite(workspace_id));
create policy "invites: create" on public.workspace_invites for insert to authenticated
  with check (public.can_invite(workspace_id) and created_by = (select auth.uid())
              and (role = 'member' or role = 'viewer' or public.is_ws_admin(workspace_id)));
create policy "invites: revoke" on public.workspace_invites for update to authenticated
  using (public.can_invite(workspace_id)) with check (public.can_invite(workspace_id));
create policy "invites: delete" on public.workspace_invites for delete to authenticated
  using (public.can_invite(workspace_id));

create policy "labels: read" on public.labels for select to authenticated using (public.is_ws_member(workspace_id));
create policy "labels: admin write" on public.labels for all to authenticated
  using (public.is_ws_admin(workspace_id)) with check (public.is_ws_admin(workspace_id));

-- spaces
create policy "spaces: read" on public.spaces for select to authenticated
  using (created_by = (select auth.uid()) or public.can_view_space(id));
create policy "spaces: create" on public.spaces for insert to authenticated
  with check (created_by = (select auth.uid())
    and (public.is_ws_admin(workspace_id)
         or (public.can_ws_write(workspace_id) and coalesce(public.ws_flag(workspace_id, 'create_spaces'), false)))
    and (parent_space_id is null or public.can_edit_space(parent_space_id)));
create policy "spaces: owner update" on public.spaces for update to authenticated
  using (public.space_role(id) = 'owner') with check (public.space_role(id) = 'owner');
create policy "spaces: owner delete" on public.spaces for delete to authenticated
  using (public.space_role(id) = 'owner');

create policy "space members: read" on public.space_members for select to authenticated
  using (public.can_view_space(space_id));
create policy "space members: owner add" on public.space_members for insert to authenticated
  with check (public.space_role(space_id) = 'owner');
create policy "space members: owner change" on public.space_members for update to authenticated
  using (public.space_role(space_id) = 'owner') with check (public.space_role(space_id) = 'owner');
create policy "space members: owner remove or leave" on public.space_members for delete to authenticated
  using (public.space_role(space_id) = 'owner' or user_id = (select auth.uid()));

-- tasks
create policy "tasks: read" on public.tasks for select to authenticated
  using (public.is_ws_member(workspace_id) and (space_id is null or public.can_view_space(space_id)));
create policy "tasks: create" on public.tasks for insert to authenticated
  with check ((public.is_ws_admin(workspace_id)
               or (public.can_ws_write(workspace_id) and coalesce(public.ws_flag(workspace_id, 'create_tasks'), false)))
              and (space_id is null or public.can_edit_space(space_id)));
create policy "tasks: admin or creator update" on public.tasks for update to authenticated
  using (public.is_ws_admin(workspace_id) or created_by = (select auth.uid()))
  with check (public.is_ws_admin(workspace_id) or created_by = (select auth.uid()));
create policy "tasks: admin or creator delete" on public.tasks for delete to authenticated
  using (public.is_ws_admin(workspace_id) or created_by = (select auth.uid()));

create policy "assignees: read" on public.task_assignees for select to authenticated
  using (public.is_ws_member(public.task_ws(task_id)));
create policy "assignees: assign" on public.task_assignees for insert to authenticated
  with check (public.is_ws_admin(public.task_ws(task_id))
              or exists (select 1 from public.tasks t where t.id = task_id and t.created_by = (select auth.uid())));
create policy "assignees: self or admin update" on public.task_assignees for update to authenticated
  using ((user_id = (select auth.uid()) and public.can_ws_write(public.task_ws(task_id))) or public.is_ws_admin(public.task_ws(task_id)))
  with check ((user_id = (select auth.uid()) and public.can_ws_write(public.task_ws(task_id))) or public.is_ws_admin(public.task_ws(task_id)));
create policy "assignees: unassign" on public.task_assignees for delete to authenticated
  using (public.is_ws_admin(public.task_ws(task_id))
         or exists (select 1 from public.tasks t where t.id = task_id and t.created_by = (select auth.uid())));

create policy "updates: read" on public.task_updates for select to authenticated
  using (public.is_ws_member(public.task_ws(task_id)));

create policy "links: read" on public.task_links for select to authenticated
  using (public.is_ws_member(public.task_ws(task_id)));
create policy "links: add" on public.task_links for insert to authenticated
  with check (created_by = (select auth.uid())
              and (public.is_ws_admin(public.task_ws(task_id)) or public.is_task_assignee(task_id)));
create policy "links: creator or admin delete" on public.task_links for delete to authenticated
  using (created_by = (select auth.uid()) or public.is_ws_admin(public.task_ws(task_id)));

create policy "checklist: read" on public.task_checklist_items for select to authenticated
  using (public.is_ws_member(public.task_ws(task_id)));
create policy "checklist: write" on public.task_checklist_items for all to authenticated
  using (public.can_ws_write(public.task_ws(task_id))) with check (public.can_ws_write(public.task_ws(task_id)));

create policy "task labels: read" on public.task_labels for select to authenticated
  using (public.is_ws_member(public.task_ws(task_id)));
create policy "task labels: write" on public.task_labels for all to authenticated
  using (public.can_ws_write(public.task_ws(task_id)) and (public.is_ws_admin(public.task_ws(task_id)) or public.is_task_assignee(task_id)
         or exists (select 1 from public.tasks t where t.id = task_id and t.created_by = (select auth.uid()))))
  with check (public.can_ws_write(public.task_ws(task_id)) and (public.is_ws_admin(public.task_ws(task_id)) or public.is_task_assignee(task_id)
         or exists (select 1 from public.tasks t where t.id = task_id and t.created_by = (select auth.uid()))));

-- comments
create policy "comments: read" on public.comments for select to authenticated
  using (public.is_ws_member(workspace_id) and public.can_view_comment_target(task_id, page_id, row_id));
create policy "comments: add" on public.comments for insert to authenticated
  with check (author_id = (select auth.uid())
    and public.can_view_comment_target(task_id, page_id, row_id)
    and (public.can_ws_write(public.task_ws(task_id)) or public.can_ws_write(public.page_ws(page_id))
         or public.can_ws_write(public.table_ws(public.row_table(row_id)))
         or coalesce(public.ws_flag(coalesce(public.task_ws(task_id), public.page_ws(page_id), public.table_ws(public.row_table(row_id))), 'viewer_comments'), false)));
create policy "comments: author edits" on public.comments for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "comments: author or admin delete" on public.comments for delete to authenticated
  using (author_id = (select auth.uid()) or public.is_ws_admin(workspace_id));

-- pages (Phase 5 rules, now workspace and space aware)
create policy "pages: read if allowed" on public.pages for select to authenticated
  using (owner_id = (select auth.uid()) or public.can_view_page(id));
create policy "pages: create" on public.pages for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.can_ws_write(workspace_id)
              and (space_id is null or public.can_edit_space(space_id)));
create policy "pages: edit if allowed" on public.pages for update to authenticated
  using (public.can_edit_page(id)) with check (public.can_edit_page(id));
create policy "pages: owner or admin delete" on public.pages for delete to authenticated
  using (owner_id = (select auth.uid()) or public.is_ws_admin(workspace_id));

create policy "shares: see" on public.page_shares for select to authenticated
  using (user_id = (select auth.uid()) or public.is_page_owner(page_id) or public.is_ws_admin(public.page_ws(page_id)));
create policy "shares: add" on public.page_shares for insert to authenticated
  with check (public.is_page_owner(page_id) or public.is_ws_admin(public.page_ws(page_id)));
create policy "shares: change" on public.page_shares for update to authenticated
  using (public.is_page_owner(page_id) or public.is_ws_admin(public.page_ws(page_id)))
  with check (public.is_page_owner(page_id) or public.is_ws_admin(public.page_ws(page_id)));
create policy "shares: remove" on public.page_shares for delete to authenticated
  using (public.is_page_owner(page_id) or public.is_ws_admin(public.page_ws(page_id)));

create policy "versions: read" on public.page_versions for select to authenticated
  using (public.can_view_page(page_id));

-- repos
create policy "repos: read" on public.repos for select to authenticated using (public.is_ws_member(workspace_id));
create policy "repos: admin insert" on public.repos for insert to authenticated with check (public.is_ws_admin(workspace_id));
create policy "repos: admin delete" on public.repos for delete to authenticated using (public.is_ws_admin(workspace_id));

-- tables (databases)
create policy "tables: read" on public.db_tables for select to authenticated
  using (created_by = (select auth.uid()) or public.can_view_table(id));
create policy "tables: create" on public.db_tables for insert to authenticated
  with check (kind = 'custom' and created_by = (select auth.uid())
    and (case when space_id is null then public.can_ws_write(workspace_id)
              else public.can_edit_space(space_id) and public.space_ws(space_id) = workspace_id end));
create policy "tables: update" on public.db_tables for update to authenticated
  using (public.can_change_columns(id)) with check (public.can_change_columns(id));
create policy "tables: delete" on public.db_tables for delete to authenticated
  using (kind = 'custom' and public.can_change_columns(id));

create policy "columns: read" on public.db_columns for select to authenticated using (public.can_view_table(table_id));
create policy "columns: write" on public.db_columns for all to authenticated
  using (public.can_change_columns(table_id) and not is_builtin)
  with check (public.can_change_columns(table_id) and not is_builtin);

create policy "rows: read" on public.db_rows for select to authenticated using (public.can_view_table(table_id));
create policy "rows: insert" on public.db_rows for insert to authenticated with check (public.can_edit_table(table_id));
create policy "rows: update" on public.db_rows for update to authenticated
  using (public.can_edit_table(table_id)) with check (public.can_edit_table(table_id));
create policy "rows: delete" on public.db_rows for delete to authenticated using (public.can_edit_table(table_id));

create policy "relations: read" on public.db_relations for select to authenticated
  using (public.can_view_table(public.row_table(from_row)));
create policy "relations: write" on public.db_relations for all to authenticated
  using (public.can_edit_table(public.row_table(from_row))) with check (public.can_edit_table(public.row_table(from_row)));

create policy "views: read" on public.db_views for select to authenticated
  using (public.can_view_table(table_id) and (owner_id is null or owner_id = (select auth.uid())));
create policy "views: write shared" on public.db_views for all to authenticated
  using (owner_id is null and public.can_edit_table(table_id)) with check (owner_id is null and public.can_edit_table(table_id));
create policy "views: write personal" on public.db_views for all to authenticated
  using (owner_id = (select auth.uid()) and public.can_view_table(table_id))
  with check (owner_id = (select auth.uid()) and public.can_view_table(table_id));

create policy "automations: read" on public.db_automations for select to authenticated using (public.can_view_table(table_id));
create policy "automations: write" on public.db_automations for all to authenticated
  using (public.can_change_columns(table_id)) with check (public.can_change_columns(table_id));

-- personal data: own rows only
create policy "notifications: own read" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications: own update" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "notifications: own delete" on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

create policy "prefs v2: own read" on public.user_preferences for select to authenticated using (user_id = (select auth.uid()));
create policy "prefs v2: own insert" on public.user_preferences for insert to authenticated with check (user_id = (select auth.uid()));
create policy "prefs v2: own update" on public.user_preferences for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "favorites: own" on public.favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_ws_member(workspace_id));
create policy "focus: own" on public.focus_sessions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "day plans: own" on public.user_day_plans for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- 12. Storage buckets (skipped with a notice if your plan blocks it:
--     then create them in Storage -> New bucket: avatars, workspace-media = public; table-files = private)
-- ---------------------------------------------------------------------
do $$
begin
  insert into storage.buckets (id, name, public) values
    ('avatars', 'avatars', true),
    ('workspace-media', 'workspace-media', true),
    ('table-files', 'table-files', false)
  on conflict (id) do nothing;

  create policy "avatars: write own folder" on storage.objects for insert to authenticated
    with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
  create policy "avatars: update own folder" on storage.objects for update to authenticated
    using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
  create policy "avatars: delete own folder" on storage.objects for delete to authenticated
    using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

  create policy "workspace media: admins write" on storage.objects for insert to authenticated
    with check (bucket_id = 'workspace-media' and public.is_ws_admin(((storage.foldername(name))[1])::uuid));
  create policy "workspace media: admins update" on storage.objects for update to authenticated
    using (bucket_id = 'workspace-media' and public.is_ws_admin(((storage.foldername(name))[1])::uuid));
  create policy "workspace media: admins delete" on storage.objects for delete to authenticated
    using (bucket_id = 'workspace-media' and public.is_ws_admin(((storage.foldername(name))[1])::uuid));

  create policy "table files: members read" on storage.objects for select to authenticated
    using (bucket_id = 'table-files' and public.is_ws_member(((storage.foldername(name))[1])::uuid));
  create policy "table files: editors write" on storage.objects for insert to authenticated
    with check (bucket_id = 'table-files' and public.can_edit_table(((storage.foldername(name))[2])::uuid));
  create policy "table files: editors delete" on storage.objects for delete to authenticated
    using (bucket_id = 'table-files' and public.can_edit_table(((storage.foldername(name))[2])::uuid));
exception when others then
  raise notice 'Storage buckets/policies were NOT created (%). Create them by hand in Storage -> New bucket.', sqlerrm;
end $$;

-- ---------------------------------------------------------------------
-- 13. Privileges and Realtime
-- ---------------------------------------------------------------------
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on all tables in schema public from anon;
revoke insert on public.notifications, public.page_versions from authenticated;
revoke insert on public.workspaces from authenticated;
-- the reminder cron job needs to see workspace membership and preferences
grant select on public.workspaces, public.workspace_members, public.user_preferences to service_role;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.notifications; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.tasks; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.db_rows; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.db_columns; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.pages; exception when duplicate_object then null; end;
  end if;
end $$;

commit;
