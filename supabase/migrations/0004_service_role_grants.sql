-- The cron route uses the secret key (service_role). Newer Supabase projects don't
-- auto-grant table access to service_role, so grant exactly what the route needs.
grant usage on schema public to service_role;
grant select on public.profiles, public.tasks, public.task_assignees to service_role;
grant select, update on public.notification_prefs to service_role;
grant select, delete on public.push_subscriptions to service_role;
