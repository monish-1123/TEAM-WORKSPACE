-- =====================================================================
-- Privacy test. Paste the WHOLE file into the SQL Editor and Run. Needs 0009.
-- It makes three people (Ann, Ben and Cat), acts as each of them, and undoes everything itself:
-- nothing of it is ever visible to anyone, and nothing stays. Every row should say "ok".
-- Ann owns a team, Ben is in it until she removes him, Cat has only just signed up.
-- =====================================================================
create or replace function pg_temp.privacy_test()
returns table (what text, result text) language plpgsql as $$
declare
  ann uuid := gen_random_uuid(); ben uuid := gen_random_uuid(); cat uuid := gen_random_uuid();
  ws uuid; mine uuid; page uuid; note uuid; bens uuid; task uuid; catws uuid; inv text; n int; out text[] := '{}';
begin
  begin -- everything in here is undone at the end
    insert into auth.users (id, email, raw_user_meta_data, aud, role)
    select u, 'privacy-test-' || u || '@example.invalid', jsonb_build_object('full_name', nm), 'authenticated', 'authenticated'
    from (values (ann, 'Ann'), (ben, 'Ben'), (cat, 'Cat')) as x (u, nm);
    select count(*) into n from public.workspace_members m join public.workspaces w on w.id = m.workspace_id where m.user_id = cat and w.kind = 'team' and not w.is_home;
    select n + count(*) into n from public.workspace_members m join public.workspaces w on w.id = m.workspace_id where m.user_id = cat and w.is_home and m.role <> 'owner';
    out := out || array['Signing up puts nobody in a team', case when n = 0 then 'ok' else 'PROBLEM' end];
    select id into mine from public.workspaces where kind = 'personal' and created_by = cat;
    out := out || array['Signing up gives a personal space', case when mine is not null then 'ok' else 'PROBLEM' end];

    -- ---------- Cat, in her own space ----------
    perform set_config('request.jwt.claims', json_build_object('sub', cat, 'role', 'authenticated')::text, true), set_config('role', 'authenticated', true);
    insert into public.pages (workspace_id, title, content) values (mine, 'Diary', 'private') returning id into note;
    insert into public.tasks (workspace_id, title) values (mine, 'Private task');
    select (select count(*) from public.pages where id = note) + (select count(*) from public.tasks where workspace_id = mine) into n;
    out := out || array['Cat can use her personal space', case when n = 2 then 'ok' else 'PROBLEM' end];
    begin
      insert into public.page_shares (page_id, user_id) values (note, ann);
      out := out || array['A personal page cannot be shared, even by mistake', 'PROBLEM'];
    exception when others then out := out || array['A personal page cannot be shared, even by mistake', 'ok']; end;
    select count(*) into n from public.profiles where id in (ann, ben);
    out := out || array['Cat cannot see people she shares no team with', case when n = 0 then 'ok' else 'PROBLEM' end];
    select id into catws from public.create_workspace('Cats', 'privacy-test-' || left(cat::text, 8));
    update public.workspaces set auto_join = true where id = catws;
    begin
      insert into public.workspace_members (workspace_id, user_id, role) values (catws, ann, 'member');
      out := out || array['Nobody can be put in a team without accepting', 'PROBLEM'];
    exception when others then out := out || array['Nobody can be put in a team without accepting', 'ok']; end;

    -- ---------- Ann sets up a team and invites Ben ----------
    perform set_config('request.jwt.claims', json_build_object('sub', ann, 'role', 'authenticated')::text, true);
    select (select count(*) from public.pages where id = note) + (select count(*) from public.tasks where workspace_id = mine)
         + (select count(*) from public.workspaces where id = mine) + public.can_view_page(note)::int into n;
    out := out || array['Ann sees nothing of Cat''s personal space', case when n = 0 then 'ok' else 'PROBLEM' end];
    select id into ws from public.create_workspace('Privacy test', 'privacy-test-' || left(ann::text, 8));
    insert into public.workspace_invites (workspace_id, role) values (ws, 'member') returning code into inv;
    perform set_config('request.jwt.claims', json_build_object('sub', ben, 'role', 'authenticated')::text, true);
    perform public.accept_invite(inv);
    select count(*) into n from public.profiles where id in (ann, cat);
    out := out || array['Ben joins with an invite, and sees Ann but not Cat', case when n = 1 then 'ok' else 'PROBLEM' end];
    insert into public.pages (workspace_id, title) values (ws, 'Ben''s page') returning id into bens;

    perform set_config('request.jwt.claims', json_build_object('sub', ann, 'role', 'authenticated')::text, true);
    insert into public.pages (workspace_id, title, content) values (ws, 'Plan', 'taken out before sharing') returning id into page;
    update public.pages set content = 'clean' where id = page;
    insert into public.page_shares (page_id, user_id, can_edit) values (page, ben, false);
    insert into public.tasks (workspace_id, title) values (ws, 'Job') returning id into task;
    insert into public.task_assignees (task_id, user_id) values (task, ben);

    perform set_config('request.jwt.claims', json_build_object('sub', ben, 'role', 'authenticated')::text, true);
    select (select count(*) from public.pages where id = page) * 10 + (select count(*) from public.page_versions where page_id = page) into n;
    out := out || array['Ben reads the shared page, but not what was taken out', case when n = 10 then 'ok' else 'PROBLEM ' || n end];
    begin
      update public.pages set owner_id = ann where id = bens;
      out := out || array['A page cannot be put in someone else''s name', 'PROBLEM'];
    exception when others then out := out || array['A page cannot be put in someone else''s name', 'ok']; end;

    -- ---------- Ann removes Ben ----------
    perform set_config('request.jwt.claims', json_build_object('sub', ann, 'role', 'authenticated')::text, true);
    delete from public.workspace_members where workspace_id = ws and user_id = ben;
    perform set_config('request.jwt.claims', json_build_object('sub', ben, 'role', 'authenticated')::text, true);
    select (select count(*) from public.pages where workspace_id = ws) + (select count(*) from public.tasks where workspace_id = ws)
         + (select count(*) from public.profiles where id = ann) + public.can_edit_page(bens)::int into n;
    out := out || array['Once removed, Ben has no way back in', case when n = 0 then 'ok' else 'PROBLEM' end];
    begin
      insert into public.task_links (task_id, url) values (task, 'https://example.com');
      out := out || array['... and cannot add links to his old task', 'PROBLEM'];
    exception when others then out := out || array['... and cannot add links to his old task', 'ok']; end;

    raise exception 'undo' using errcode = 'ZZ999';
  exception when sqlstate 'ZZ999' then null; -- all of the above is gone; the answers are kept
  end;
  perform set_config('role', 'none', true);
  select count(*) into n from public.profiles where id in (ann, ben, cat);
  out := out || array['Everything was undone', case when n = 0 then 'ok' else 'PROBLEM' end];
  for i in 1 .. array_length(out, 1) / 2 loop what := out[i * 2 - 1]; result := out[i * 2]; return next; end loop;
end; $$;

select * from pg_temp.privacy_test();
