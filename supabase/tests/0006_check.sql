-- =====================================================================
-- Checks for 0006_page_files.sql. Paste the WHOLE file into the SQL Editor and Run.
-- It only reads. Every row should say "ok" in the last column.
-- =====================================================================
with rules as (
  select policyname, cmd, roles::text as roles, coalesce(qual, '') || coalesce(with_check, '') as rule
  from pg_policies where schemaname = 'storage' and tablename = 'objects'
), checks as (
  select 'page-files is private, 10 MB, 6 types' as what,
         (select concat_ws(', ', case when public then 'PUBLIC' else 'private' end, file_size_limit, cardinality(allowed_mime_types)) from storage.buckets where id = 'page-files') as value,
         exists (select 1 from storage.buckets where id = 'page-files' and not public and file_size_limit = 10000000 and cardinality(allowed_mime_types) = 6) as good
  union all
  select 'reading asks can_view_page (want 1)', (select count(*) from rules where rule like '%page-files%' and rule like '%can_view_page%' and cmd = 'SELECT')::text,
         (select count(*) from rules where rule like '%page-files%' and rule like '%can_view_page%' and cmd = 'SELECT') = 1
  union all
  select 'adding asks can_edit_page (want 1)', (select count(*) from rules where rule like '%page-files%' and rule like '%can_edit_page%' and cmd = 'INSERT')::text,
         (select count(*) from rules where rule like '%page-files%' and rule like '%can_edit_page%' and cmd = 'INSERT') = 1
  union all
  select 'rules for page-files in total (want 2)', (select count(*) from rules where rule like '%page-files%')::text,
         (select count(*) from rules where rule like '%page-files%') = 2
  union all
  select 'storage rules that cover every bucket (want 0)', (select count(*) from rules where rule not like '%bucket_id%')::text,
         not exists (select 1 from rules where rule not like '%bucket_id%')
  union all
  select 'pages a signed-out visitor could open files of (want 0)', (select count(*) from public.pages where public.can_view_page(id))::text,
         not exists (select 1 from public.pages where public.can_view_page(id))
)
select what, value, case when good then 'ok' else 'PROBLEM' end as result from checks;
