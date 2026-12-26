-- =====================================================================
-- 0010_fair_share.sql  Nobody can fill the storage, use up the reminder emails, or read a team they are not in.
-- Run once in Supabase Dashboard -> SQL Editor -> New query -> Run. Needs 0009.
-- All or nothing (begin/commit). No task, page, team or member is changed or removed.
-- Run it before publishing the code that comes with it: the task list needs the new columns.
-- Safe to run twice. Afterwards run supabase/tests/0010_fair_share.sql.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Text: 100 MB for each person, over everything they add, in any table.
--    What someone removes counts back for the one who removes it. Counting starts now; the server itself is not counted.
-- ---------------------------------------------------------------------
create table if not exists public.text_use (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  bytes   bigint not null default 0
);
alter table public.text_use enable row level security; -- and no policy: only the function below uses it
revoke all on public.text_use from public, anon, authenticated;

create or replace function public.count_text()
returns trigger language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); plus bigint := 0; minus bigint := 0; total bigint;
begin
  if uid is null then return null; end if;
  if tg_op <> 'DELETE' then select coalesce(sum(octet_length(r::text)), 0) into plus from new_rows r; end if;
  if tg_op <> 'INSERT' then select coalesce(sum(octet_length(r::text)), 0) into minus from old_rows r; end if;
  if plus = minus then return null; end if;
  insert into public.text_use as u (user_id, bytes) values (uid, greatest(plus - minus, 0))
    on conflict (user_id) do update set bytes = greatest(u.bytes + plus - minus, 0)
    returning u.bytes into total;
  if plus > minus and total > 100000000 then
    raise exception 'Your account is full. Delete pages you no longer need, then try again.';
  end if;
  return null;
end; $$;
revoke execute on function public.count_text() from public, anon, authenticated;

-- shortcut: a table added later is not counted, run this block again in the migration that adds one
do $$
declare t text;
begin
  for t in select tablename from pg_catalog.pg_tables where schemaname = 'public' and tablename <> 'text_use' loop
    execute format('drop trigger if exists count_text_ins on public.%I', t);
    execute format('drop trigger if exists count_text_upd on public.%I', t);
    execute format('drop trigger if exists count_text_del on public.%I', t);
    execute format('create trigger count_text_ins after insert on public.%I referencing new table as new_rows for each statement execute function public.count_text()', t);
    execute format('create trigger count_text_upd after update on public.%I referencing old table as old_rows new table as new_rows for each statement execute function public.count_text()', t);
    execute format('create trigger count_text_del after delete on public.%I referencing old table as old_rows for each statement execute function public.count_text()', t);
  end loop;
end $$;

-- the app's own limits for one page, for those who go around the app; pages that are there already are not checked
alter table public.pages drop constraint if exists pages_size;
alter table public.pages add constraint pages_size
  check (char_length(content) <= 200000 and octet_length(content_json::text) <= 3000000) not valid;

-- ---------------------------------------------------------------------
-- 2. Files: 100 MB for each person
--    shortcut: uploads that run at the same moment do not see each other, count them in a table of our own if someone abuses that
-- ---------------------------------------------------------------------
create or replace function public.has_file_room()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(sum((metadata->>'size')::bigint), 0) < 100000000
  from storage.objects where bucket_id = 'page-files' and owner_id = (select auth.uid())::text;
$$;
revoke execute on function public.has_file_room() from public, anon;
grant execute on function public.has_file_room() to authenticated;

drop policy if exists "page files: add when you can edit the page" on storage.objects;
create policy "page files: add when you can edit the page" on storage.objects for insert to authenticated
  with check (case when bucket_id = 'page-files' then public.can_edit_page(((storage.foldername(name))[1])::uuid) and public.has_file_room() else false end);

-- Files taken off their page, for the clean-up job. A file counts as used while its id is written anywhere:
-- a card can be cut from one page and pasted into another, and an older version can be brought back.
create or replace function public.unused_page_files()
returns setof text language sql stable security definer set search_path = '' as $$
  with used as materialized (
    select distinct m[1] as id
    from (select content || coalesce(content_json::text, '') as body from public.pages
          union all select content || coalesce(content_json::text, '') from public.page_versions
          union all select description from public.tasks
          union all select body from public.comments
          union all select "values"::text from public.db_rows) t
    cross join lateral regexp_matches(lower(t.body), '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', 'g') m)
  select name from storage.objects
  where bucket_id = 'page-files' and created_at < now() - interval '7 days'
    and lower(split_part(name, '/', 2)) not in (select id from used)
  order by created_at limit 1000;
$$;
revoke execute on function public.unused_page_files() from public, anon, authenticated;
grant execute on function public.unused_page_files() to service_role;

-- ---------------------------------------------------------------------
-- 3. Reminders: people choose when and how, only the server notes that today's was sent.
--    Resetting that note made it send again every 15 minutes, out of the 500 emails a day that everyone shares.
-- ---------------------------------------------------------------------
revoke insert, update on public.notification_prefs from authenticated;
grant insert (user_id, email_enabled, push_enabled, remind_at), update (user_id, email_enabled, push_enabled, remind_at)
  on public.notification_prefs to authenticated;

-- ---------------------------------------------------------------------
-- 4. The site admin is a member like any other in a team, and sees nothing of teams they are not in.
--    Until now they counted as an admin of every team, and could read everyone's daily check-in.
-- ---------------------------------------------------------------------
create or replace function public.is_ws_admin(ws uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.ws_role(ws) in ('owner','admin'), false);
$$;
create or replace function public.is_ws_member(ws uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.ws_role(ws) is not null;
$$;
create or replace function public.can_view_task(t uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.task_visible_to(t, (select auth.uid()));
$$;
drop policy if exists "checkins: own or admin read" on public.daily_checkins;
drop policy if exists "checkins: own read" on public.daily_checkins;
create policy "checkins: own read" on public.daily_checkins for select to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- 5. The task list: whether a task is finished and when someone last worked on it, so that lists can leave old ones out
-- ---------------------------------------------------------------------
create or replace view public.task_overview with (security_invoker = true) as
select
  t.*,
  coalesce(round(avg(a.progress))::int, 0)               as overall_progress,
  count(a.user_id)::int                                  as assignee_count,
  (count(*) filter (where a.status = 'done'))::int       as done_count,
  (count(*) filter (where a.status = 'blocked'))::int    as blocked_count,
  count(a.user_id) > 0 and count(a.user_id) = count(*) filter (where a.status = 'done') as finished,
  max(a.updated_at)                                      as worked_at
from public.tasks t
left join public.task_assignees a on a.task_id = t.id
group by t.id;

commit;

-- Should show 6 rows, each "ok". The first is about 0009.
select 'sign-up and people (0009)' as what, case when exists (select 1 from pg_policies where policyname = 'profiles: read self and teammates')
  and not exists (select 1 from public.workspaces where auto_join) then 'ok' else 'PROBLEM: run 0009 first, then this again' end as result
union all
select 'text limit on every table', case when (select count(*) from pg_trigger where tgname in ('count_text_ins', 'count_text_upd', 'count_text_del'))
  = 3 * (select count(*) from pg_tables where schemaname = 'public' and tablename <> 'text_use') then 'ok' else 'PROBLEM' end
union all
select 'file limit', case when exists (select 1 from pg_policies where schemaname = 'storage' and with_check like '%has_file_room%') then 'ok' else 'PROBLEM' end
union all
select 'reminder note is the server''s', case when not has_column_privilege('authenticated', 'public.notification_prefs', 'last_sent_on', 'update') then 'ok' else 'PROBLEM' end
union all
select 'site admin sees only their own teams', case when not exists (select 1 from pg_proc where proname in ('is_ws_admin', 'is_ws_member', 'can_view_task') and prosrc like '%is_admin%') then 'ok' else 'PROBLEM' end
union all
select 'task list', case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'task_overview' and column_name = 'finished') then 'ok' else 'PROBLEM' end;
