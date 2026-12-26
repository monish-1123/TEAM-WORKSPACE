-- =====================================================================
-- Access test. Paste the WHOLE file into the SQL Editor and Run. Needs 0008.
-- It makes three people (Ann, Ben and Cat), acts as each of them, and undoes everything itself:
-- nothing of it is ever visible to anyone, and nothing stays. Every row should say "ok".
-- Ann owns a team, Ben is a member of it, Cat is not in it.
-- =====================================================================
create or replace function pg_temp.access_test()
returns table (what text, result text) language plpgsql as $$
declare
  ann uuid := gen_random_uuid(); ben uuid := gen_random_uuid(); cat uuid := gen_random_uuid();
  ws uuid; me uuid; secret uuid; open_task uuid; hidden uuid; given uuid; personal uuid; daily uuid; page uuid; next_id uuid;
  n int; txt text; d date; out text[] := '{}';
begin
  begin -- everything in here is undone at the end
    insert into auth.users (id, email, raw_user_meta_data, aud, role)
    select u, 'access-test-' || u || '@example.invalid', jsonb_build_object('full_name', nm), 'authenticated', 'authenticated'
    from (values (ann, 'Ann'), (ben, 'Ben'), (cat, 'Cat')) as x (u, nm);
    insert into public.workspaces (slug, name, kind, created_by, members_can_create_tasks)
      values ('access-test-' || left(ann::text, 8), 'Access test', 'team', ann, true) returning id into ws;
    insert into public.workspace_members (workspace_id, user_id, role) values (ws, ann, 'owner'), (ws, ben, 'member');
    select id into me from public.workspaces where kind = 'personal' and created_by = ann;
    insert into public.spaces (workspace_id, name, access, created_by) values (ws, 'Secret', 'private', ann) returning id into secret;

    -- ---------- Ann sets things up ----------
    perform set_config('request.jwt.claims', json_build_object('sub', ann, 'role', 'authenticated')::text, true), set_config('role', 'authenticated', true);
    insert into public.tasks (workspace_id, title) values (ws, 'Open task') returning id into open_task;
    insert into public.tasks (workspace_id, space_id, title) values (ws, secret, 'Hidden task') returning id into hidden;
    insert into public.tasks (workspace_id, space_id, title) values (ws, secret, 'Given to Ben') returning id into given;
    insert into public.tasks (workspace_id, title) values (me, 'Personal task') returning id into personal;
    insert into public.task_assignees (task_id, user_id) values (hidden, ann), (given, ben), (personal, ann), (open_task, ann);
    insert into public.task_links (task_id, url) values (hidden, 'https://example.com/secret');
    insert into public.task_checklist_items (task_id, text) values (hidden, 'secret step');
    insert into public.comments (task_id, body) values (hidden, 'secret words for @[Ben](' || ben || ')');
    insert into public.comments (task_id, body) values (open_task, 'hello @[Ben](' || ben || ')');
    insert into public.pages (workspace_id, title, content) values (ws, 'Private page', 'secret') returning id into page;
    insert into public.tasks (workspace_id, title, due_date, repeat) values (ws, 'Drink water', current_date - 3, 'daily') returning id into daily;
    insert into public.task_assignees (task_id, user_id) values (daily, ann), (daily, ben);
    insert into public.task_checklist_items (task_id, text, done) values (daily, 'glass', true);
    begin
      insert into public.tasks (workspace_id, space_id, title) values (me, secret, 'Wrong place');
      out := out || array['A task cannot sit in another workspace''s space', 'PROBLEM'];
    exception when others then out := out || array['A task cannot sit in another workspace''s space', 'ok']; end;

    -- ---------- Ben, a member who is not in the private space ----------
    perform set_config('request.jwt.claims', json_build_object('sub', ben, 'role', 'authenticated')::text, true);
    select count(*) into n from public.tasks where id = open_task;
    out := out || array['Ben sees the open task', case when n = 1 then 'ok' else 'PROBLEM' end];
    select count(*) into n from public.tasks where id = hidden;
    out := out || array['Ben cannot see a task in a private space', case when n = 0 then 'ok' else 'PROBLEM' end];
    select (select count(*) from public.comments where task_id = hidden) + (select count(*) from public.task_links where task_id = hidden)
         + (select count(*) from public.task_checklist_items where task_id = hidden) + (select count(*) from public.task_updates where task_id = hidden)
         + (select count(*) from public.task_assignees where task_id = hidden) + (select count(*) from public.task_overview where id = hidden) into n;
    out := out || array['... nor its comments, links, checklist, activity or people', case when n = 0 then 'ok' else 'PROBLEM' end];
    select (select count(*) from public.tasks where id = given) + (select count(*) from public.task_assignees where task_id = given) into n;
    out := out || array['Ben sees a task in there that is assigned to him', case when n = 2 then 'ok' else 'PROBLEM' end];
    select (select count(*) from public.tasks where id = personal) + (select count(*) from public.workspaces where id = me) + (select count(*) from public.task_assignees where task_id = personal) into n;
    out := out || array['Ben cannot see Ann''s personal space', case when n = 0 then 'ok' else 'PROBLEM' end];
    select (select count(*) from public.pages where id = page) + public.can_view_page(page)::int into n;
    out := out || array['Ben cannot open Ann''s private page, or its files', case when n = 0 then 'ok' else 'PROBLEM' end];
    select string_agg(kind || ' ' || body, ', ') into txt from public.notifications where kind in ('mention', 'comment');
    out := out || array['Ben is told about the mention he may see, and only that', case when txt = 'mention hello @Ben' then 'ok' else 'PROBLEM ' || coalesce(txt, 'nothing') end];
    begin
      insert into public.comments (task_id, body) values (hidden, 'let me in');
      out := out || array['Ben cannot comment on a hidden task', 'PROBLEM'];
    exception when others then out := out || array['Ben cannot comment on a hidden task', 'ok']; end;
    begin
      insert into public.tasks (workspace_id, space_id, title) values (ws, secret, 'Sneak in');
      out := out || array['Ben cannot add a task to the private space', 'PROBLEM'];
    exception when others then out := out || array['Ben cannot add a task to the private space', 'ok']; end;
    update public.task_assignees set status = 'done' where task_id = open_task and user_id = ann;
    get diagnostics n = row_count;
    out := out || array['Ben cannot finish Ann''s part of a task', case when n = 0 then 'ok' else 'PROBLEM' end];
    update public.tasks set title = 'Changed' where id = open_task;
    get diagnostics n = row_count;
    out := out || array['Ben cannot change Ann''s task', case when n = 0 then 'ok' else 'PROBLEM' end];

    -- ---------- a repeating task with two people ----------
    update public.task_assignees set progress = 100 where task_id = daily and user_id = ben;
    select count(*) into n from public.tasks where title = 'Drink water';
    out := out || array['Repeating: nothing new while one person is not done', case when n = 1 then 'ok' else 'PROBLEM' end];
    perform set_config('request.jwt.claims', json_build_object('sub', ann, 'role', 'authenticated')::text, true);
    update public.task_assignees set status = 'done' where task_id = daily and user_id = ann;
    select count(*), max(due_date) into n, d from public.tasks where title = 'Drink water' and id <> daily;
    select id into next_id from public.tasks where title = 'Drink water' and id <> daily limit 1;
    out := out || array['Repeating: exactly one new task, not one per missed day', case when n = 1 and d > current_date - 1 and d <= current_date + 2 then 'ok' else 'PROBLEM ' || n || ' ' || coalesce(d::text, '') end];
    select (select count(*) from public.task_assignees where task_id = next_id and status = 'todo') * 100
         + (select count(*) from public.task_checklist_items where task_id = next_id and not done) * 10
         + (select count(*) from public.tasks where id = next_id and repeat = 'daily' and created_by = ann) into n;
    out := out || array['Repeating: same people, checklist unticked, still repeats', case when n = 211 then 'ok' else 'PROBLEM ' || n end];
    update public.task_assignees set status = 'todo', progress = 0 where task_id = daily and user_id = ann;
    update public.task_assignees set status = 'done' where task_id = daily and user_id = ann;
    select count(*) into n from public.tasks where title = 'Drink water';
    out := out || array['Repeating: finishing the old one again makes no second copy', case when n = 2 then 'ok' else 'PROBLEM' end];

    -- ---------- Cat, who is not in the team ----------
    perform set_config('request.jwt.claims', json_build_object('sub', cat, 'role', 'authenticated')::text, true);
    select (select count(*) from public.workspaces where id = ws) + (select count(*) from public.workspace_members where workspace_id = ws)
         + (select count(*) from public.tasks where workspace_id = ws) + (select count(*) from public.spaces where workspace_id = ws)
         + (select count(*) from public.pages where workspace_id = ws) + (select count(*) from public.comments where workspace_id = ws)
         + (select count(*) from public.task_links where task_id in (open_task, hidden)) into n;
    out := out || array['Cat sees nothing of the team', case when n = 0 then 'ok' else 'PROBLEM' end];
    begin
      perform public.task_visible_to(hidden, ann);
      out := out || array['Nobody can ask what someone else may see', 'PROBLEM'];
    exception when insufficient_privilege then out := out || array['Nobody can ask what someone else may see', 'ok']; end;

    raise exception 'undo' using errcode = 'ZZ999';
  exception when sqlstate 'ZZ999' then null; -- all of the above is gone; the answers are kept
  end;
  perform set_config('role', 'none', true);
  select count(*) into n from public.profiles where id in (ann, ben, cat);
  out := out || array['Everything was undone', case when n = 0 then 'ok' else 'PROBLEM' end];
  for i in 1 .. array_length(out, 1) / 2 loop what := out[i * 2 - 1]; result := out[i * 2]; return next; end loop;
end; $$;

select * from pg_temp.access_test();
