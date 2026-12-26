-- =====================================================================
-- 0009_private_by_default.sql  Open to everyone, private from the start.
-- Run once in Supabase Dashboard -> SQL Editor -> New query -> Run. Needs 0008.
-- All or nothing (begin/commit). No task, page, team or member is changed or removed.
-- The live site keeps working before and after it. Safe to run twice.
--
-- Anyone may sign up. A new person gets a personal space that only they can open, and is in no team
-- until they accept an invite. People see only those they share a team with.
-- Afterwards run supabase/tests/0009_private.sql.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Signing up: a profile and a personal space, no team.
--    workspaces.auto_join is no longer read: any owner could switch it on and collect every new user.
-- ---------------------------------------------------------------------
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

  insert into public.user_preferences (user_id) values (new.id) on conflict do nothing;
  perform public.ensure_home(new.id); -- on a new installation the first person owns the home team
  perform public.create_personal_workspace(new.id);
  return new;
end; $$;
update public.workspaces set auto_join = false where auto_join;

-- joining a team takes an invite the person accepts; admins could add anyone, and then message them
drop policy if exists "members: admins add" on public.workspace_members;

-- ---------------------------------------------------------------------
-- 2. People: yourself and those you share a team with. Until now every name and email was open to all who signed in.
-- ---------------------------------------------------------------------
create or replace function public.my_people()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select distinct b.user_id from public.workspace_members a
  join public.workspace_members b on b.workspace_id = a.workspace_id
  where a.user_id = (select auth.uid());
$$;
revoke execute on function public.my_people() from public, anon;
grant execute on function public.my_people() to authenticated;

drop policy if exists "profiles: signed-in users can read all" on public.profiles;
drop policy if exists "profiles: read self and teammates" on public.profiles;
create policy "profiles: read self and teammates" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or id in (select public.my_people()) or (select public.is_admin()));

-- the picture comes from Google; one set by hand could report who looked at it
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
  or new.avatar_url    is distinct from old.avatar_url
  or new.id            is distinct from old.id then
    raise exception 'Only admins can change role, club position, join date, email or picture';
  end if;
  return new;
end; $$;

-- ---------------------------------------------------------------------
-- 3. Pages: only for people who are in the page's workspace now, whoever wrote or shared it.
--    A personal space has one member, so nothing in it can be opened by anyone else.
-- ---------------------------------------------------------------------
create or replace function public.is_page_owner(p uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pages where id = p and owner_id = (select auth.uid()) and public.is_ws_member(workspace_id));
$$;

create or replace function public.can_view_page(p uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare pg public.pages; uid uuid := (select auth.uid());
begin
  select * into pg from public.pages where id = p;
  if pg.id is null or not public.is_ws_member(pg.workspace_id) then return false; end if;
  if pg.owner_id = uid or public.is_ws_admin(pg.workspace_id) then return true; end if;
  if exists (select 1 from public.page_shares where page_id = p and user_id = uid) then return true; end if;
  if pg.visibility = 'team' then return pg.space_id is null or public.can_view_space(pg.space_id); end if;
  if pg.visibility = 'space' then return pg.space_id is not null and public.can_view_space(pg.space_id); end if;
  return false;
end; $$;

create or replace function public.can_edit_page(p uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare pg public.pages; uid uuid := (select auth.uid());
begin
  select * into pg from public.pages where id = p;
  if pg.id is null or not public.is_ws_member(pg.workspace_id) then return false; end if;
  if pg.owner_id = uid or public.is_ws_admin(pg.workspace_id) then return true; end if;
  if pg.locked then return false; end if;
  if exists (select 1 from public.page_shares where page_id = p and user_id = uid and can_edit) then return true; end if;
  if pg.visibility = 'space' and pg.space_id is not null and public.can_edit_space(pg.space_id) then return true; end if;
  return false;
end; $$;

drop policy if exists "pages: read if allowed" on public.pages;
create policy "pages: read if allowed" on public.pages for select to authenticated
  using ((owner_id = (select auth.uid()) and public.is_ws_member(workspace_id)) or public.can_view_page(id));
drop policy if exists "pages: owner or admin delete" on public.pages;
create policy "pages: owner or admin delete" on public.pages for delete to authenticated
  using ((owner_id = (select auth.uid()) and public.is_ws_member(workspace_id)) or public.is_ws_admin(workspace_id));

-- a page keeps its writer's name
create or replace function public.guard_page_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;
  if new.owner_id is distinct from old.owner_id then
    raise exception 'A page cannot be given to someone else';
  end if;
  if public.is_ws_admin(old.workspace_id) or old.owner_id = (select auth.uid()) then return new; end if;
  if new.visibility is distinct from old.visibility
  or new.locked is distinct from old.locked then
    raise exception 'Only the owner or an admin can change sharing settings';
  end if;
  return new;
end; $$;

-- sharing is with people of the same workspace
drop policy if exists "shares: add" on public.page_shares;
create policy "shares: add" on public.page_shares for insert to authenticated
  with check ((public.is_page_owner(page_id) or public.is_ws_admin(public.page_ws(page_id))) and public.is_member_of(public.page_ws(page_id), user_id));
drop policy if exists "shares: change" on public.page_shares;
create policy "shares: change" on public.page_shares for update to authenticated
  using (public.is_page_owner(page_id) or public.is_ws_admin(public.page_ws(page_id)))
  with check ((public.is_page_owner(page_id) or public.is_ws_admin(public.page_ws(page_id))) and public.is_member_of(public.page_ws(page_id), user_id));

-- older versions can hold text that was taken out before sharing: only for those who can edit, as in the app
drop policy if exists "versions: read" on public.page_versions;
create policy "versions: read" on public.page_versions for select to authenticated using (public.can_edit_page(page_id));

-- ---------------------------------------------------------------------
-- 4. Tasks, links, spaces and tables: made under your own name, and no way back in after leaving a team
-- ---------------------------------------------------------------------
drop policy if exists "tasks: create" on public.tasks;
create policy "tasks: create" on public.tasks for insert to authenticated
  with check (created_by = (select auth.uid())
              and (public.is_ws_admin(workspace_id)
                   or (public.can_ws_write(workspace_id) and coalesce(public.ws_flag(workspace_id, 'create_tasks'), false)))
              and (space_id is null or public.can_edit_space(space_id)));
drop policy if exists "tasks: admin or creator update" on public.tasks;
create policy "tasks: admin or creator update" on public.tasks for update to authenticated
  using (public.is_ws_admin(workspace_id) or (created_by = (select auth.uid()) and public.can_ws_write(workspace_id)))
  with check (public.is_ws_admin(workspace_id) or (created_by = (select auth.uid()) and public.can_ws_write(workspace_id)));
drop policy if exists "tasks: admin or creator delete" on public.tasks;
create policy "tasks: admin or creator delete" on public.tasks for delete to authenticated
  using (public.is_ws_admin(workspace_id) or (created_by = (select auth.uid()) and public.can_ws_write(workspace_id)));

drop policy if exists "links: add" on public.task_links;
create policy "links: add" on public.task_links for insert to authenticated
  with check (created_by = (select auth.uid()) and public.can_view_task(task_id)
              and (public.is_ws_admin(public.task_ws(task_id)) or public.is_task_assignee(task_id)));

drop policy if exists "spaces: read" on public.spaces;
create policy "spaces: read" on public.spaces for select to authenticated
  using ((created_by = (select auth.uid()) and public.is_ws_member(workspace_id)) or public.can_view_space(id));
drop policy if exists "tables: read" on public.db_tables;
create policy "tables: read" on public.db_tables for select to authenticated
  using ((created_by = (select auth.uid()) and public.is_ws_member(workspace_id)) or public.can_view_table(id));

-- ---------------------------------------------------------------------
-- 5. Invites: only admins see, make or change one that makes someone an admin
-- ---------------------------------------------------------------------
drop policy if exists "invites: read" on public.workspace_invites;
create policy "invites: read" on public.workspace_invites for select to authenticated
  using (public.can_invite(workspace_id) and (role <> 'admin' or public.is_ws_admin(workspace_id)));
drop policy if exists "invites: revoke" on public.workspace_invites;
create policy "invites: revoke" on public.workspace_invites for update to authenticated
  using (public.can_invite(workspace_id) and (role <> 'admin' or public.is_ws_admin(workspace_id)))
  with check (public.can_invite(workspace_id) and (role <> 'admin' or public.is_ws_admin(workspace_id)));

-- ---------------------------------------------------------------------
-- 6. File storage the app does not use: nobody can add to it. Files on pages have their own bucket and stay as they are.
-- ---------------------------------------------------------------------
drop policy if exists "avatars: write own folder" on storage.objects;
drop policy if exists "avatars: update own folder" on storage.objects;
drop policy if exists "workspace media: admins write" on storage.objects;
drop policy if exists "workspace media: admins update" on storage.objects;
drop policy if exists "table files: editors write" on storage.objects;

commit;

-- Should show 3 rows, each "ok":
select 'nobody joins a team by signing up' as what, case when not exists (select 1 from public.workspaces where auto_join) then 'ok' else 'PROBLEM' end as result
union all
select 'people see only teammates', case when exists (select 1 from pg_policies where policyname = 'profiles: read self and teammates')
  and not exists (select 1 from pg_policies where policyname = 'profiles: signed-in users can read all') then 'ok' else 'PROBLEM' end
union all
select 'teams take an invite', case when not exists (select 1 from pg_policies where policyname = 'members: admins add') then 'ok' else 'PROBLEM' end;
