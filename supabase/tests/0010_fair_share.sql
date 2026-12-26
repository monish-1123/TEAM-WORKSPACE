-- =====================================================================
-- Fair share test. Paste the WHOLE file into the SQL Editor and Run. Needs 0010.
-- It makes two people (Ann and Ben), acts as each of them, and undoes everything itself:
-- nothing of it is ever visible to anyone, and nothing stays. Every row should say "ok".
-- Ann is the site admin, and is not in Ben's team.
-- =====================================================================
create or replace function pg_temp.fair_share_test()
returns table (what text, result text) language plpgsql as $$
declare
  ann uuid := gen_random_uuid(); ben uuid := gen_random_uuid();
  f_used uuid := gen_random_uuid(); f_old uuid := gen_random_uuid(); f_gone uuid := gen_random_uuid(); f_new uuid := gen_random_uuid();
  ws uuid; mine uuid; page uuid; task uuid; n int; before bigint; after bigint; txt text; out text[] := '{}';
begin
  begin -- everything in here is undone at the end
    insert into auth.users (id, email, raw_user_meta_data, aud, role)
    select u, 'fair-test-' || u || '@example.invalid', jsonb_build_object('full_name', nm), 'authenticated', 'authenticated'
    from (values (ann, 'Ann'), (ben, 'Ben')) as x (u, nm);
    update public.profiles set role = 'admin' where id = ann;
    select id into mine from public.workspaces where kind = 'personal' and created_by = ben;

    -- ---------- Ben's text ----------
    perform set_config('request.jwt.claims', json_build_object('sub', ben, 'role', 'authenticated')::text, true), set_config('role', 'authenticated', true);
    insert into public.pages (workspace_id, title, content) values (mine, 'Notes', 'card ' || f_used || ' and ' || f_old) returning id into page;
    begin
      insert into public.pages (workspace_id, title, content) values (mine, 'Huge', repeat('a', 200001));
      out := out || array['A page over the limit is refused', 'PROBLEM'];
    exception when check_violation then out := out || array['A page over the limit is refused', 'ok']; end;
    begin
      update public.text_use set bytes = 0 where user_id = ben;
      out := out || array['Nobody can reset their own count', 'PROBLEM'];
    exception when insufficient_privilege then out := out || array['Nobody can reset their own count', 'ok']; end;

    perform set_config('role', 'none', true);
    select bytes into before from public.text_use where user_id = ben;
    perform set_config('role', 'authenticated', true);
    insert into public.tasks (workspace_id, title, description) values (mine, 'Long', repeat('b', 10000)) returning id into task;
    delete from public.tasks where id = task;
    perform set_config('role', 'none', true);
    select bytes into after from public.text_use where user_id = ben;
    out := out || array['Text counts, and counts back when it is deleted', case when before > 0 and after = before then 'ok' else 'PROBLEM ' || coalesce(before, -1) || ' ' || coalesce(after, -1) end];

    update public.text_use set bytes = 99999000 where user_id = ben;
    perform set_config('role', 'authenticated', true);
    begin
      insert into public.tasks (workspace_id, title, description) values (mine, 'Too much', repeat('c', 5000));
      out := out || array['A full account cannot add more', 'PROBLEM'];
    exception when raise_exception then out := out || array['A full account cannot add more', 'ok']; end;
    begin
      insert into public.daily_checkins (user_id, day, plan) values (ben, current_date, repeat('d', 5000));
      out := out || array['... in any table', 'PROBLEM'];
    exception when raise_exception then out := out || array['... in any table', 'ok']; end;
    perform set_config('role', 'none', true);
    update public.text_use set bytes = 0 where user_id = ben;

    -- ---------- Ben's reminders ----------
    perform set_config('role', 'authenticated', true);
    insert into public.notification_prefs (user_id, email_enabled) values (ben, true) on conflict (user_id) do update set user_id = excluded.user_id, email_enabled = excluded.email_enabled;
    insert into public.notification_prefs (user_id, remind_at) values (ben, '09:30') on conflict (user_id) do update set user_id = excluded.user_id, remind_at = excluded.remind_at;
    select count(*) into n from public.notification_prefs where user_id = ben and email_enabled and remind_at = '09:30';
    out := out || array['Ben can choose his reminders', case when n = 1 then 'ok' else 'PROBLEM' end];
    begin
      update public.notification_prefs set last_sent_on = null where user_id = ben;
      out := out || array['... but not have them sent again', 'PROBLEM'];
    exception when insufficient_privilege then out := out || array['... but not have them sent again', 'ok']; end;

    -- ---------- Ben's files ----------
    insert into storage.objects (bucket_id, name, owner_id) values ('page-files', page || '/' || f_new, ben::text);
    out := out || array['Ben can add a file to his page', 'ok'];
    perform set_config('role', 'none', true);
    update public.pages set content = 'card ' || f_used where id = page; -- f_old is now only in an older version
    insert into storage.objects (bucket_id, name, owner_id, metadata, created_at)
    select 'page-files', page || '/' || f, ben::text, '{"size": 40000000}', now() - interval '8 days' from unnest(array[f_used, f_old, f_gone]) f;
    select string_agg(case split_part(u, '/', 2) when f_gone::text then 'gone' else 'PROBLEM' end, ',') into txt from public.unused_page_files() u where u like page || '/%';
    out := out || array['Only a file that no page or older version mentions is cleaned up', case when txt = 'gone' then 'ok' else 'PROBLEM ' || coalesce(txt, 'none') end];
    perform set_config('role', 'authenticated', true);
    begin
      insert into storage.objects (bucket_id, name, owner_id) values ('page-files', page || '/' || gen_random_uuid(), ben::text);
      out := out || array['Over 100 MB, no more files', 'PROBLEM'];
    exception when insufficient_privilege then out := out || array['Over 100 MB, no more files', 'ok']; end;

    -- ---------- Ben's team, and Ann who runs the site ----------
    select id into ws from public.create_workspace('Fair test', 'fair-test-' || left(ben::text, 8));
    insert into public.tasks (workspace_id, title) values (ws, 'Budget') returning id into task;
    insert into public.task_assignees (task_id, user_id, status, progress) values (task, ben, 'done', 100);
    insert into public.pages (workspace_id, title, visibility) values (ws, 'Plan', 'team');
    insert into public.daily_checkins (user_id, day, blockers) values (ben, current_date, 'personal');
    select count(*) into n from public.task_overview where id = task and finished and worked_at is not null;
    out := out || array['A task everyone is done with shows as finished', case when n = 1 then 'ok' else 'PROBLEM' end];

    perform set_config('request.jwt.claims', json_build_object('sub', ann, 'role', 'authenticated')::text, true);
    select (select count(*) from public.workspaces where id in (ws, mine)) + (select count(*) from public.workspace_members where workspace_id in (ws, mine))
         + (select count(*) from public.tasks where workspace_id in (ws, mine)) + (select count(*) from public.task_assignees where task_id = task)
         + (select count(*) from public.pages where workspace_id in (ws, mine)) into n;
    out := out || array['The site admin sees nothing of a team they are not in', case when n = 0 then 'ok' else 'PROBLEM ' || n end];
    select count(*) into n from public.daily_checkins where user_id = ben;
    out := out || array['... nor anyone''s daily check-in', case when n = 0 then 'ok' else 'PROBLEM' end];
    select count(*) into n from public.profiles where id = ben;
    out := out || array['... but still has the list of people', case when n = 1 then 'ok' else 'PROBLEM' end];

    raise exception 'undo' using errcode = 'ZZ999';
  exception when sqlstate 'ZZ999' then null; -- all of the above is gone; the answers are kept
  end;
  perform set_config('role', 'none', true);
  select count(*) into n from public.profiles where id in (ann, ben);
  out := out || array['Everything was undone', case when n = 0 then 'ok' else 'PROBLEM' end];
  for i in 1 .. array_length(out, 1) / 2 loop what := out[i * 2 - 1]; result := out[i * 2]; return next; end loop;
end; $$;

select * from pg_temp.fair_share_test();
