-- =====================================================================
-- 0007_online.sql  The green "online" dot in a team's members list.
-- Run once in Supabase Dashboard -> SQL Editor -> New query -> Run. Needs 0005.
-- Adds two rules and nothing else. No table, page or file is changed, and nothing is stored:
-- the app tells Supabase "I am here" while it is open, and only members of that workspace hear it.
-- The channel of a workspace is called online:<workspace id>.
-- =====================================================================
begin;

-- "case" makes sure the name is read as a workspace id only when it looks like one.
create policy "online: members see who is there" on realtime.messages for select to authenticated
  using (extension = 'presence' and case when realtime.topic() ~ '^online:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    then public.is_ws_member(substr(realtime.topic(), 8)::uuid) else false end);
create policy "online: members say they are there" on realtime.messages for insert to authenticated
  with check (extension = 'presence' and case when realtime.topic() ~ '^online:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    then public.is_ws_member(substr(realtime.topic(), 8)::uuid) else false end);

commit;

-- Should show 2 rows:
select policyname, cmd from pg_policies where schemaname = 'realtime' and tablename = 'messages' and policyname like 'online:%';
