create table public.notification_prefs (
  user_id       uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  email_enabled boolean not null default false,
  push_enabled  boolean not null default false,
  remind_at     time not null default '08:00',
  last_sent_on  date,
  updated_at    timestamptz not null default now()
);
create trigger notification_prefs_updated_at before update on public.notification_prefs
  for each row execute function public.set_updated_at();

create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  user_agent text,
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.notification_prefs enable row level security;
create policy "prefs: own read"   on public.notification_prefs for select to authenticated using (user_id = (select auth.uid()));
create policy "prefs: own insert" on public.notification_prefs for insert to authenticated with check (user_id = (select auth.uid()));
create policy "prefs: own update" on public.notification_prefs for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.push_subscriptions enable row level security;
create policy "push: own read"   on public.push_subscriptions for select to authenticated using (user_id = (select auth.uid()));
create policy "push: own insert" on public.push_subscriptions for insert to authenticated with check (user_id = (select auth.uid()));
create policy "push: own delete" on public.push_subscriptions for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.notification_prefs, public.push_subscriptions to authenticated;
revoke all on public.notification_prefs, public.push_subscriptions from anon;
