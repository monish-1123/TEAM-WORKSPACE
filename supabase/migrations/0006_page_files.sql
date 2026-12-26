-- =====================================================================
-- 0006_page_files.sql  Files attached to pages (Word, Excel, PDF).
-- Run once in Supabase Dashboard -> SQL Editor -> New query -> Run. Needs 0005.
-- Adds one private storage bucket and two rules for it. No table or page is changed.
-- A file is stored as <page id>/<file id>, so the page's own rules decide who may touch it.
-- Afterwards run supabase/tests/0006_check.sql.
-- =====================================================================
begin;

-- 10 MB per file. Keep the limit and the types the same as MAX_FILE_BYTES and FILE_TYPES in src/lib/page-doc.ts.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('page-files', 'page-files', false, 10000000, array[
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel',
    'text/csv', 'application/pdf']);

-- "case" makes sure the folder is read as a page id only for files in this bucket.
create policy "page files: read with the page" on storage.objects for select to authenticated
  using (case when bucket_id = 'page-files' then public.can_view_page(((storage.foldername(name))[1])::uuid) else false end);
create policy "page files: add when you can edit the page" on storage.objects for insert to authenticated
  with check (case when bucket_id = 'page-files' then public.can_edit_page(((storage.foldername(name))[1])::uuid) else false end);

-- No rule for update or delete: files never change, and the reminders job removes those of deleted pages.

commit;
