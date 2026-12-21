-- =====================================================================
-- Checks for 0005_workspaces.sql. Paste the WHOLE file into the SQL Editor and Run.
-- Every row in the result should say "ok" in the last column (the first block is info).
-- =====================================================================
with checks as (
  select 'workspaces' as what, (select count(*) from public.workspaces)::text as value, 'info' as result
  union all
  select 'home workspaces (want 1)', (select count(*) from public.workspaces where is_home)::text,
         case when (select count(*) from public.workspaces where is_home) = 1 then 'ok' else 'PROBLEM' end
  union all
  select 'profiles missing from home workspace (want 0)',
         (select count(*) from public.profiles p where not exists (
            select 1 from public.workspace_members m join public.workspaces w on w.id = m.workspace_id
            where w.is_home and m.user_id = p.id))::text,
         case when not exists (select 1 from public.profiles p where not exists (
            select 1 from public.workspace_members m join public.workspaces w on w.id = m.workspace_id
            where w.is_home and m.user_id = p.id)) then 'ok' else 'PROBLEM' end
  union all
  select 'tasks without a workspace (want 0)', (select count(*) from public.tasks where workspace_id is null)::text,
         case when not exists (select 1 from public.tasks where workspace_id is null) then 'ok' else 'PROBLEM' end
  union all
  select 'pages without a workspace (want 0)', (select count(*) from public.pages where workspace_id is null)::text,
         case when not exists (select 1 from public.pages where workspace_id is null) then 'ok' else 'PROBLEM' end
  union all
  select 'pages in home that are not in a space (want 0)',
         (select count(*) from public.pages p join public.workspaces w on w.id = p.workspace_id where w.is_home and p.space_id is null)::text,
         case when not exists (select 1 from public.pages p join public.workspaces w on w.id = p.workspace_id where w.is_home and p.space_id is null) then 'ok' else 'PROBLEM' end
  union all
  select 'workspaces without exactly one tasks table (want 0)',
         (select count(*) from public.workspaces w where (select count(*) from public.db_tables t where t.workspace_id = w.id and t.kind = 'tasks') <> 1)::text,
         case when not exists (select 1 from public.workspaces w where (select count(*) from public.db_tables t where t.workspace_id = w.id and t.kind = 'tasks') <> 1) then 'ok' else 'PROBLEM' end
  union all
  select 'workspaces without exactly one owner (want 0)',
         (select count(*) from public.workspaces w where (select count(*) from public.workspace_members m where m.workspace_id = w.id and m.role = 'owner') <> 1)::text,
         case when not exists (select 1 from public.workspaces w where (select count(*) from public.workspace_members m where m.workspace_id = w.id and m.role = 'owner') <> 1) then 'ok' else 'PROBLEM' end
  union all
  select 'profiles without exactly one personal workspace (want 0)',
         (select count(*) from public.profiles p where (select count(*) from public.workspaces w where w.kind = 'personal' and w.created_by = p.id) <> 1)::text,
         case when not exists (select 1 from public.profiles p where (select count(*) from public.workspaces w where w.kind = 'personal' and w.created_by = p.id) <> 1) then 'ok' else 'PROBLEM' end
  union all
  select 'personal workspaces with extra members (want 0)',
         (select count(*) from public.workspaces w where w.kind = 'personal' and (select count(*) from public.workspace_members m where m.workspace_id = w.id) <> 1)::text,
         case when not exists (select 1 from public.workspaces w where w.kind = 'personal' and (select count(*) from public.workspace_members m where m.workspace_id = w.id) <> 1) then 'ok' else 'PROBLEM' end
  union all
  select 'profiles without preferences (want 0)',
         (select count(*) from public.profiles p where not exists (select 1 from public.user_preferences u where u.user_id = p.id))::text,
         case when not exists (select 1 from public.profiles p where not exists (select 1 from public.user_preferences u where u.user_id = p.id)) then 'ok' else 'PROBLEM' end
  union all
  select 'sub-spaces looser than their parent (want 0)',
         (select count(*) from public.spaces c join public.spaces p on p.id = c.parent_space_id where public.access_rank(c.access) < public.access_rank(p.effective_access))::text,
         case when not exists (select 1 from public.spaces c join public.spaces p on p.id = c.parent_space_id where public.access_rank(c.access) < public.access_rank(p.effective_access)) then 'ok' else 'PROBLEM' end
  union all
  select 'public tables WITHOUT row level security (want 0)',
         (select count(*) from pg_tables where schemaname = 'public' and not rowsecurity)::text,
         case when not exists (select 1 from pg_tables where schemaname = 'public' and not rowsecurity) then 'ok' else 'PROBLEM' end
  union all
  select 'storage buckets avatars / workspace-media / table-files (want 3)',
         (select count(*) from storage.buckets where id in ('avatars','workspace-media','table-files'))::text,
         case when (select count(*) from storage.buckets where id in ('avatars','workspace-media','table-files')) = 3 then 'ok' else 'create them in Storage' end
)
select * from checks;

-- Rows per workspace (info):
select w.slug, w.kind,
       (select count(*) from public.workspace_members m where m.workspace_id = w.id) as members,
       (select count(*) from public.tasks t where t.workspace_id = w.id) as tasks,
       (select count(*) from public.pages p where p.workspace_id = w.id) as pages
from public.workspaces w order by w.kind, w.slug;
