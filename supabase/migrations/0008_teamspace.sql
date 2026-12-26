-- =====================================================================
-- 0008_teamspace.sql  Tasks in spaces, repeating tasks, mentions, live updates.
-- Run once in Supabase Dashboard -> SQL Editor -> New query -> Run. Needs 0005.
-- All or nothing (begin/commit). The live site keeps working before and after it.
-- Afterwards run supabase/tests/0008_access.sql.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Repeating tasks: the column, and the view that lists tasks (it froze its columns)
-- ---------------------------------------------------------------------
alter table public.tasks add column repeat text check (repeat in ('daily','weekdays','weekly','monthly'));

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
revoke all on public.task_overview from anon;
grant select on public.task_overview to authenticated, service_role;

-- ---------------------------------------------------------------------
-- 2. Who may see a task: members of its workspace; in a space, those who can see the space,
--    the one who made the task, and the people on it.
-- ---------------------------------------------------------------------
create function public.task_visible_to(t uuid, uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tasks k
    join public.workspace_members m on m.workspace_id = k.workspace_id and m.user_id = uid
    where k.id = t and (
      k.space_id is null
      or k.created_by = uid
      or m.role in ('owner','admin')
      or exists (select 1 from public.task_assignees a where a.task_id = k.id and a.user_id = uid)
      or not exists (
        select 1 from public.spaces s join public.spaces a on a.id = any (s.path)
        where s.id = k.space_id
          and (a.access = 'admins'
               or (a.access = 'private' and not exists (
                     select 1 from public.space_members sm where sm.space_id = a.id and sm.user_id = uid))))));
$$;
-- only for the functions below: nobody may ask what someone else can see
revoke execute on function public.task_visible_to(uuid, uuid) from public, anon, authenticated;

create function public.can_view_task(t uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.task_visible_to(t, (select auth.uid()))
      or (public.is_admin() and public.ws_kind(public.task_ws(t)) = 'team');
$$;
revoke execute on function public.can_view_task(uuid) from public, anon;
grant execute on function public.can_view_task(uuid) to authenticated;

-- written out for the table itself: a function would not see a row that is only just being added
drop policy "tasks: read" on public.tasks;
create policy "tasks: read" on public.tasks for select to authenticated
  using (public.is_ws_member(workspace_id)
         and (space_id is null or created_by = (select auth.uid()) or public.can_view_space(space_id) or public.is_task_assignee(id)));

-- everything that hangs on a task follows the task; until now the whole workspace could read it
drop policy "assignees: read" on public.task_assignees;
create policy "assignees: read" on public.task_assignees for select to authenticated using (public.can_view_task(task_id));
drop policy "updates: read" on public.task_updates;
create policy "updates: read" on public.task_updates for select to authenticated using (public.can_view_task(task_id));
drop policy "links: read" on public.task_links;
create policy "links: read" on public.task_links for select to authenticated using (public.can_view_task(task_id));
drop policy "checklist: read" on public.task_checklist_items;
create policy "checklist: read" on public.task_checklist_items for select to authenticated using (public.can_view_task(task_id));
drop policy "checklist: write" on public.task_checklist_items;
create policy "checklist: write" on public.task_checklist_items for all to authenticated
  using (public.can_ws_write(public.task_ws(task_id)) and public.can_view_task(task_id))
  with check (public.can_ws_write(public.task_ws(task_id)) and public.can_view_task(task_id));
drop policy "task labels: read" on public.task_labels;
create policy "task labels: read" on public.task_labels for select to authenticated using (public.can_view_task(task_id));

-- comments ask this function, for reading and for writing
create or replace function public.can_view_comment_target(t uuid, p uuid, r uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when t is not null then public.can_view_task(t)
    when p is not null then public.can_view_page(p)
    when r is not null then public.can_view_table(public.row_table(r))
    else false end;
$$;

-- a task can only sit in a space of its own workspace, and only be moved into one you may edit
create function public.task_space_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.space_id is null or (tg_op = 'UPDATE' and new.space_id is not distinct from old.space_id) then return new; end if;
  if public.space_ws(new.space_id) is distinct from new.workspace_id then
    raise exception 'That space belongs to another workspace';
  end if;
  if tg_op = 'UPDATE' then -- adding a task is checked by its policy
    if (select auth.uid()) is not null and not public.can_edit_space(new.space_id) then
      raise exception 'You cannot add tasks to that space';
    end if;
    if exists (select 1 from public.spaces s join public.spaces a on a.id = any (s.path) where s.id = new.space_id and a.access = 'admins')
       and exists (select 1 from public.task_assignees x
                   left join public.workspace_members m on m.workspace_id = new.workspace_id and m.user_id = x.user_id
                   where x.task_id = new.id and coalesce(m.role, '') not in ('owner','admin')) then
      raise exception 'Tasks in an admins-only space can only be assigned to admins';
    end if;
  end if;
  return new;
end; $$;
-- after tasks_fill_ws: triggers run by name, and the workspace must be known first
create trigger tasks_space_guard_biu before insert or update of space_id on public.tasks
  for each row execute function public.task_space_guard();

-- ---------------------------------------------------------------------
-- 3. The next one of a repeating task, once everyone on it is done
-- ---------------------------------------------------------------------
-- The first date of the rhythm after both the old date and today, so days that were skipped do not pile up.
-- shortcut: a monthly task due on the 31st moves to the 28th after February, keep its first date if that ever matters
create function public.next_repeat_date(due date, every text, today date)
returns date language plpgsql immutable set search_path = '' as $$
declare base date := coalesce(due, today); last date := greatest(coalesce(due, today), today); n date; i int;
begin
  if every = 'weekly' then return base + 7 * ((last - base) / 7 + 1); end if;
  if every = 'monthly' then
    i := (extract(year from last) - extract(year from base)) * 12 + extract(month from last) - extract(month from base);
    n := (base + make_interval(months => i))::date;
    return case when n > last then n else (base + make_interval(months => i + 1))::date end;
  end if;
  n := last + 1;
  if every = 'weekdays' then n := n + case extract(isodow from n) when 6 then 2 when 7 then 1 else 0 end; end if;
  return n;
end; $$;

create function public.repeat_finished_task()
returns trigger language plpgsql security definer set search_path = '' as $$
declare t public.tasks; n uuid; today date;
begin
  if new.status <> 'done' or old.status = 'done' then return null; end if;
  begin
    -- the lock makes two people who finish at the same moment take turns, so there is one copy
    select * into t from public.tasks where id = new.task_id for update;
    if t.repeat is null or t.archived or exists (select 1 from public.task_assignees where task_id = t.id and status <> 'done') then return null; end if;
    select (now() at time zone coalesce(timezone, 'UTC'))::date into today from public.profiles where id = new.user_id;
    update public.tasks set repeat = null where id = t.id; -- the rhythm moves on to the next one
    insert into public.tasks (workspace_id, space_id, title, description, priority, due_date, repeat, created_by, properties)
    values (t.workspace_id, t.space_id, t.title, t.description, t.priority,
            public.next_repeat_date(t.due_date, t.repeat, coalesce(today, current_date)), t.repeat, t.created_by, t.properties)
    returning id into n;
    insert into public.task_assignees (task_id, user_id)
      select n, a.user_id from public.task_assignees a where a.task_id = t.id and public.is_member_of(t.workspace_id, a.user_id);
    insert into public.task_checklist_items (task_id, text, position, created_by, created_at) -- shown in the order of created_at
      select n, text, position, created_by, created_at from public.task_checklist_items where task_id = t.id;
    insert into public.task_links (task_id, kind, url, label, created_by, created_at)
      select n, kind, url, label, created_by, created_at from public.task_links where task_id = t.id;
    insert into public.task_labels (task_id, label_id)
      select n, label_id from public.task_labels where task_id = t.id;
  exception when others then
    raise warning 'repeat of task % failed: %', new.task_id, sqlerrm; -- finishing a task must never fail because of this
  end;
  return null;
end; $$;
create trigger task_assignees_repeat after update of status, progress on public.task_assignees
  for each row execute function public.repeat_finished_task();

-- ---------------------------------------------------------------------
-- 4. Notifications: a mention is a mention, and only for people who can see the task
-- ---------------------------------------------------------------------
create or replace function public.notify_assignment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare t public.tasks;
begin
  if new.user_id is not distinct from (select auth.uid()) then return new; end if;
  if pg_trigger_depth() > 1 then return new; end if; -- the next one of a repeating task is no news
  select * into t from public.tasks where id = new.task_id;
  insert into public.notifications (user_id, workspace_id, kind, title, body, url, actor_id)
  values (new.user_id, t.workspace_id, 'assigned', 'You were assigned a task', left(t.title, 140), '/tasks/' || t.id, (select auth.uid()));
  return new;
end; $$;

create or replace function public.notify_comment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  who text;
  link text;
  pat constant text := '@\[([^\]]*)\]\(([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})\)';
  mentioned uuid[];
begin
  select coalesce(nullif(full_name, ''), 'Someone') into who from public.profiles where id = new.author_id;
  select coalesce(array_agg(m[2]::uuid), '{}') into mentioned from regexp_matches(new.body, pat, 'g') as m;
  link := case when new.task_id is not null then '/tasks/' || new.task_id
               when new.page_id is not null then '/pages/' || new.page_id else '/' end;
  insert into public.notifications (user_id, workspace_id, kind, title, body, url, actor_id)
  select r.u, new.workspace_id,
         case when r.u = any (mentioned) then 'mention' else 'comment' end,
         coalesce(who, 'Someone') || case when r.u = any (mentioned) then ' mentioned you' else ' commented' end,
         left(regexp_replace(new.body, pat, '@\1', 'g'), 140), link, new.author_id
  from (
    select user_id as u from public.task_assignees where task_id = new.task_id
    union select created_by from public.tasks where id = new.task_id
    union select owner_id from public.pages where id = new.page_id
    union select created_by from public.db_rows where id = new.row_id
    union select unnest(mentioned)
  ) r
  where r.u is not null and r.u is distinct from new.author_id and public.is_member_of(new.workspace_id, r.u)
    and (new.task_id is null or public.task_visible_to(new.task_id, r.u));
  return new;
end; $$;

-- ---------------------------------------------------------------------
-- 5. Live updates, and a right the clean-up of deleted pages' files was missing
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.task_assignees; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.comments; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.task_checklist_items; exception when duplicate_object then null; end;
  end if;
end $$;
grant select on public.pages to service_role;

commit;

-- Should show 3 rows, each "ok":
select 'repeating tasks' as what, case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'task_overview' and column_name = 'repeat') then 'ok' else 'PROBLEM' end as result
union all
select 'rules that follow the task (want 6)', case when (select count(*) from pg_policies where schemaname = 'public' and coalesce(qual, '') like '%can_view_task%') = 6 then 'ok' else 'PROBLEM' end
union all
select 'live updates', case when (select count(*) from pg_publication_tables where pubname = 'supabase_realtime' and tablename in ('tasks','pages','notifications','task_assignees','comments','task_checklist_items')) = 6 then 'ok' else 'PROBLEM' end;
