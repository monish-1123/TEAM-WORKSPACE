# BUILD.md: Team Workspace build plan for Claude Code

> **Monty, read only this box.**
>
> 1. Put this file in the root of your project folder (next to `package.json`).
> 2. Open a terminal in that folder and run `claude`.
> 3. Type: **`Read BUILD.md and follow it from the first unchecked phase.`**
> 4. Claude will work by itself and only stop when it needs your hands (pasting SQL into Supabase, making yourself admin, deploying). Each stop is marked **🛑 MONTY** below and Claude will tell you exactly what to click.
> 5. If you close the terminal, just start `claude` again and repeat step 3. Progress is saved in `PROGRESS.md`.
>
> Tip: press `Shift+Tab` in Claude Code to switch to "accept edits" so it doesn't ask before every file change.

Everything below this line is written for Claude Code.

---

## 0. Instructions for Claude Code

You are building the rest of an app in an existing Next.js + Supabase project on **Windows**. The owner (Monty) is a beginner. Work as autonomously as possible.

### Working rules

1. **Read this whole file first.** Then read `PROGRESS.md` if it exists and continue from the first phase that is not marked done. If it doesn't exist, create it (template in section 9).
2. **Work the phases in order.** Within a phase, do all the tasks, then run the checks.
3. **After every phase:**
   - Run `npm run lint` and `npm run build`. Fix every error and warning you caused. Don't move on with a failing build.
   - Tick the phase in `PROGRESS.md` and add a one-line note of anything notable.
   - Commit: `git add -A` then `git commit -m "Phase N: <short summary>"`.
4. **Only stop to ask Monty at the 🛑 MONTY points**, or if something truly needs their hands (a browser login, a secret only they can get, a paid choice). When you stop, give numbered, click-by-click instructions with exact menu names, and say what to type back to you (for example "type `done`").
5. **Otherwise don't ask questions.** Pick a sensible default, write it under "Decisions" in `PROGRESS.md`, and keep going.
6. **Never commit secrets.** Confirm `.gitignore` covers `.env*` (except `.env.example`). Never put a secret key in a `NEXT_PUBLIC_` variable. Never print secret values back in chat.
7. **Prefer what already exists.** Google login already works through Supabase with `/auth/callback`. Read the existing Supabase helper files and auth code before writing new ones, and reuse or fix them instead of duplicating.
8. **This is Next.js 16 (App Router, `src/app`, TypeScript, Tailwind).** Check the real installed versions in `package.json`. If the project has an `AGENTS.md`, or Next ships docs in `node_modules/next/dist/docs/`, read the relevant pages before using an API you're unsure about. Known Next 15/16 gotchas:
   - `cookies()`, `headers()`, `params` and `searchParams` are **async**. Always `await` them. Page props look like `{ params: Promise<{ id: string }> }`.
   - Next 16 renamed `middleware.ts` to **`proxy.ts`** (exported function `proxy`). If the installed version still uses `middleware.ts`, use that instead. Go by the build output.
   - `next lint` is gone in Next 16. If the `lint` script in `package.json` says `next lint`, change it to `eslint .`.
9. **Supabase rules:**
   - Use `@supabase/ssr` (`createServerClient` / `createBrowserClient`) with the `getAll` / `setAll` cookie methods. If the current `@supabase/ssr` README shows a different signature, follow the README.
   - On the server, authorize with `supabase.auth.getUser()` (or `getClaims()`), never `getSession()`.
   - Row Level Security (RLS) is the real security. UI checks are only for convenience, and server actions must also check the role.
   - The env vars are `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (it holds the new `sb_publishable_...` key, which works the same way).
10. **Windows:** commands run in PowerShell or Git Bash. Avoid Unix-only tools in npm scripts. Use `npx` for CLIs.
11. **If `git commit` fails because `user.name` or `user.email` isn't set**, that's a 🛑 MONTY stop: ask them to run
    `git config --global user.name "Their Name"` and `git config --global user.email "their@email"`. Don't invent values.
12. **Keep dependencies few.** Allowed: `@supabase/ssr`, `@supabase/supabase-js`, `zod`, `lucide-react`, `react-markdown`, `remark-gfm`, `date-fns`, plus `web-push` and `nodemailer` in Phase 8. No chart library: draw charts with Tailwind divs or inline SVG. Ask before adding anything else only if it's big; otherwise note it under Decisions.

---

## 1. What we're building

**Team Workspace**: a free, open-source workspace for a college computer society. Members sign in with Google, get tasks from admins, update their progress, plan their day, share private pages, and everyone sees how the team is doing.

### Roles

| Role | Can do |
|---|---|
| **admin** | Everything: create, edit and assign tasks; edit anyone's role, club position and join date; see every page and every check-in. |
| **member** | See all tasks and the team dashboard; update progress on tasks assigned to them; add links to their tasks; write their own daily check-ins; create pages and share them. |

New sign-ups are always `member`. The first admin is set by hand in SQL (🛑 MONTY in Phase 2).

### MVP features (Phases 1 to 7)

1. **Profiles**: name, email, avatar, club position, join date, role, GitHub username, timezone. Created automatically on signup by a database trigger.
2. **Tasks**: admins create tasks (title, description, priority, due date) and assign one or more members. Each assignee has their own % done, status and note. A task's overall % is the average.
3. **Task links**: Google Meet, Docs, Sheets, Slides, Drive, GitHub or any https link attached to a task, with an icon by type.
4. **Members directory**: everyone, with position, join date and what they're working on.
5. **My day**: tasks overdue / due today / in progress, quick progress updates, and a daily check-in (plan, done, blockers, focus minutes, mood).
6. **Pages**: Markdown notes. Private by default: visible to the owner, all admins, and people it's shared with (view or edit). Can be set to "whole team".
7. **Dashboard**: team progress, status breakdown, overdue, due this week, per-member productivity, a 14-day activity chart and a recent activity feed.

### Later phases

8. **Reminders**: email (Gmail SMTP) and web push, sent each morning at a time each user picks.
9. **GitHub conflict radar**: shows files being changed by more than one open pull request, so people can coordinate before they hit merge conflicts.

---

## 2. Target file layout

Create what's missing. Keep anything that already works (especially the auth callback).

```
.env.local                    (exists, never committed)
.env.example                  (committed, names only, no values)
BUILD.md                      (this file)
PROGRESS.md                   (your progress log)
README.md                     (rewrite in Phase 7)
LICENSE                       (MIT)
supabase/
  migrations/
    0001_core.sql             (Phase 2, all MVP tables + RLS)
    0002_reminders.sql        (Phase 8)
    0003_conflict_radar.sql   (Phase 9)
src/
  proxy.ts                    (or middleware.ts, see rule 8)
  lib/
    supabase/
      client.ts               (browser client)
      server.ts               (server client)
      proxy.ts                (updateSession helper for src/proxy.ts)
      admin.ts                (Phase 8 only: secret-key client, server-only)
    auth.ts                   (getCurrentUser(), requireUser(), requireAdmin())
    types.ts                  (hand-written DB row types)
    dates.ts                  (today-in-timezone helpers)
    links.ts                  (detect link kind from URL, icon per kind)
  components/
    app-shell.tsx             (sidebar + top bar)
    nav-links.tsx
    avatar.tsx
    progress-bar.tsx
    status-badge.tsx
    priority-badge.tsx
    empty-state.tsx
    submit-button.tsx         (uses useFormStatus for pending state)
    markdown.tsx
  app/
    layout.tsx                (add suppressHydrationWarning to <html>)
    page.tsx                  (landing; signed-in users redirect to /dashboard)
    login/page.tsx
    auth/callback/route.ts    (exists, keep)
    auth/signout/route.ts     (POST, signs out, redirects to /)
    (app)/
      layout.tsx              (requires login, renders AppShell)
      loading.tsx
      error.tsx
      not-found.tsx
      dashboard/page.tsx
      my-day/page.tsx
      my-day/actions.ts
      tasks/page.tsx
      tasks/new/page.tsx       (admin)
      tasks/[id]/page.tsx
      tasks/[id]/edit/page.tsx (admin)
      tasks/actions.ts
      members/page.tsx
      members/[id]/page.tsx
      pages/page.tsx
      pages/new/page.tsx
      pages/[id]/page.tsx
      pages/actions.ts
      settings/page.tsx        (own profile)
      settings/actions.ts
      admin/page.tsx           (roles, positions, join dates)
      admin/actions.ts
      settings/notifications/page.tsx   (Phase 8)
      radar/page.tsx                    (Phase 9)
    api/
      cron/reminders/route.ts           (Phase 8)
public/
  sw.js                       (Phase 8 service worker)
  manifest.webmanifest        (Phase 8)
.github/workflows/reminders.yml         (Phase 8)
```

Use **server components** for reading data and **server actions** (`"use server"`) for writes, then `revalidatePath()`. Validate every action's input with `zod`. Every action starts with `requireUser()` or `requireAdmin()`.

---

## 3. Database: `supabase/migrations/0001_core.sql`

Create this file **exactly** as below in Phase 2. It holds every MVP table, so Monty only has to paste SQL once for the MVP.

```sql
-- =====================================================================
-- 0001_core.sql  Team Workspace: core schema + Row Level Security
-- Run once in Supabase Dashboard -> SQL Editor -> New query -> Run.
-- =====================================================================

-- ---------- helpers ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end; $$;

-- ---------- profiles ----------
create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text,
  full_name       text not null default '',
  avatar_url      text,
  club_position   text,
  joined_on       date not null default current_date,
  role            text not null default 'member' check (role in ('admin','member')),
  github_username text,
  timezone        text not null default 'UTC',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- is_admin(): SECURITY DEFINER so it can read profiles without RLS recursion
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- auto-create a profile when someone signs up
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
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- backfill profiles for anyone who already signed in before this migration
insert into public.profiles (id, email, full_name, avatar_url)
select u.id,
       u.email,
       coalesce(u.raw_user_meta_data->>'full_name',
                u.raw_user_meta_data->>'name',
                split_part(coalesce(u.email, ''), '@', 1)),
       coalesce(u.raw_user_meta_data->>'avatar_url',
                u.raw_user_meta_data->>'picture')
from auth.users u
on conflict (id) do nothing;

-- members may edit their own name/avatar/github/timezone, but not
-- role, position, join date or email. SQL editor (auth.uid() is null) is allowed.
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
  or new.id            is distinct from old.id then
    raise exception 'Only admins can change role, club position, join date or email';
  end if;
  return new;
end; $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

alter table public.profiles enable row level security;

create policy "profiles: signed-in users can read all"
  on public.profiles for select to authenticated using (true);

create policy "profiles: update self or admin"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());
-- no insert policy (the trigger inserts); no delete policy (remove users in Auth dashboard)

-- ---------- tasks ----------
create table public.tasks (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  priority    text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  due_date    date,
  archived    boolean not null default false,
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index tasks_due_date_idx on public.tasks (due_date);

create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

alter table public.tasks enable row level security;

create policy "tasks: signed-in users can read"
  on public.tasks for select to authenticated using (true);
create policy "tasks: admins insert"
  on public.tasks for insert to authenticated with check (public.is_admin());
create policy "tasks: admins update"
  on public.tasks for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "tasks: admins delete"
  on public.tasks for delete to authenticated using (public.is_admin());

-- ---------- task assignees (per-person progress) ----------
create table public.task_assignees (
  task_id    uuid not null references public.tasks(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  progress   int  not null default 0 check (progress between 0 and 100),
  status     text not null default 'todo' check (status in ('todo','in_progress','blocked','done')),
  note       text not null default '',
  updated_at timestamptz not null default now(),
  primary key (task_id, user_id)
);
create index task_assignees_user_idx on public.task_assignees (user_id);

create or replace function public.is_task_assignee(t uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.task_assignees
    where task_id = t and user_id = (select auth.uid())
  );
$$;

-- keep status and progress consistent; members can't move a row to another task/person
create or replace function public.guard_assignee_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and not public.is_admin() then
    if new.task_id is distinct from old.task_id
    or new.user_id is distinct from old.user_id then
      raise exception 'Members can only update progress, status and note';
    end if;
  end if;
  if new.status = 'done' and old.status is distinct from 'done' then
    new.progress := 100;
  elsif new.progress = 100 and new.status in ('todo','in_progress') then
    new.status := 'done';
  elsif new.progress > 0 and new.progress < 100 and new.status = 'todo' then
    new.status := 'in_progress';
  end if;
  new.updated_at := now();
  return new;
end; $$;

create trigger task_assignees_guard before update on public.task_assignees
  for each row execute function public.guard_assignee_update();

alter table public.task_assignees enable row level security;

create policy "assignees: signed-in users can read"
  on public.task_assignees for select to authenticated using (true);
create policy "assignees: admins assign"
  on public.task_assignees for insert to authenticated with check (public.is_admin());
create policy "assignees: self or admin update"
  on public.task_assignees for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());
create policy "assignees: admins unassign"
  on public.task_assignees for delete to authenticated using (public.is_admin());

-- ---------- activity log (powers productivity stats) ----------
create table public.task_updates (
  id         bigint generated always as identity primary key,
  task_id    uuid not null references public.tasks(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,  -- whose progress
  actor_id   uuid references public.profiles(id) on delete set null,          -- who changed it
  progress   int,
  status     text,
  note       text,
  created_at timestamptz not null default now()
);
create index task_updates_user_time_idx on public.task_updates (user_id, created_at desc);
create index task_updates_task_time_idx on public.task_updates (task_id, created_at desc);
create index task_updates_time_idx      on public.task_updates (created_at desc);

create or replace function public.log_assignee_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT'
  or new.progress is distinct from old.progress
  or new.status   is distinct from old.status
  or new.note     is distinct from old.note then
    insert into public.task_updates (task_id, user_id, actor_id, progress, status, note)
    values (new.task_id, new.user_id, (select auth.uid()), new.progress, new.status, new.note);
  end if;
  return new;
end; $$;

create trigger task_assignees_log after insert or update on public.task_assignees
  for each row execute function public.log_assignee_change();

alter table public.task_updates enable row level security;
create policy "updates: signed-in users can read"
  on public.task_updates for select to authenticated using (true);
-- no write policies: only the trigger writes here

-- ---------- task links (Meet / Docs / Sheets / Drive / GitHub ...) ----------
create table public.task_links (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks(id) on delete cascade,
  kind       text not null default 'other'
             check (kind in ('meet','doc','sheet','slides','drive','github','other')),
  url        text not null check (url ~* '^https://'),
  label      text not null default '',
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index task_links_task_idx on public.task_links (task_id);

alter table public.task_links enable row level security;
create policy "links: signed-in users can read"
  on public.task_links for select to authenticated using (true);
create policy "links: admins or assignees add"
  on public.task_links for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (public.is_admin() or public.is_task_assignee(task_id))
  );
create policy "links: creator or admin delete"
  on public.task_links for delete to authenticated
  using (created_by = (select auth.uid()) or public.is_admin());

-- ---------- task overview view (overall % per task) ----------
create view public.task_overview with (security_invoker = true) as
select
  t.*,
  coalesce(round(avg(a.progress))::int, 0)               as overall_progress,
  count(a.user_id)::int                                  as assignee_count,
  (count(*) filter (where a.status = 'done'))::int       as done_count,
  (count(*) filter (where a.status = 'blocked'))::int    as blocked_count
from public.tasks t
left join public.task_assignees a on a.task_id = t.id
group by t.id;

-- ---------- daily check-ins ("My day") ----------
create table public.daily_checkins (
  user_id       uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  day           date not null,
  plan          text not null default '',
  done          text not null default '',
  blockers      text not null default '',
  focus_minutes int  not null default 0 check (focus_minutes between 0 and 1440),
  mood          smallint check (mood between 1 and 5),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (user_id, day)
);

create trigger daily_checkins_updated_at before update on public.daily_checkins
  for each row execute function public.set_updated_at();

alter table public.daily_checkins enable row level security;
create policy "checkins: own or admin read"
  on public.daily_checkins for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy "checkins: own insert"
  on public.daily_checkins for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "checkins: own update"
  on public.daily_checkins for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "checkins: own delete"
  on public.daily_checkins for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------- pages (private notes with sharing) ----------
create table public.pages (
  id         uuid primary key default gen_random_uuid(),
  title      text not null default 'Untitled' check (char_length(title) <= 200),
  content    text not null default '',
  owner_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  visibility text not null default 'private' check (visibility in ('private','team')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index pages_owner_idx on public.pages (owner_id);

create table public.page_shares (
  page_id    uuid not null references public.pages(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  can_edit   boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (page_id, user_id)
);
create index page_shares_user_idx on public.page_shares (user_id);

create trigger pages_updated_at before update on public.pages
  for each row execute function public.set_updated_at();

create or replace function public.is_page_owner(p uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pages where id = p and owner_id = (select auth.uid()));
$$;

create or replace function public.can_view_page(p uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin()
      or exists (select 1 from public.pages
                 where id = p and (owner_id = (select auth.uid()) or visibility = 'team'))
      or exists (select 1 from public.page_shares
                 where page_id = p and user_id = (select auth.uid()));
$$;

create or replace function public.can_edit_page(p uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin()
      or public.is_page_owner(p)
      or exists (select 1 from public.page_shares
                 where page_id = p and user_id = (select auth.uid()) and can_edit);
$$;

-- editors who aren't the owner (or an admin) can't change owner or visibility
create or replace function public.guard_page_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or public.is_admin() or old.owner_id = (select auth.uid()) then
    return new;
  end if;
  if new.owner_id is distinct from old.owner_id
  or new.visibility is distinct from old.visibility then
    raise exception 'Only the owner or an admin can change sharing settings';
  end if;
  return new;
end; $$;

create trigger pages_guard before update on public.pages
  for each row execute function public.guard_page_update();

alter table public.pages enable row level security;
create policy "pages: read if allowed"
  on public.pages for select to authenticated using (public.can_view_page(id));
create policy "pages: create as self"
  on public.pages for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "pages: edit if allowed"
  on public.pages for update to authenticated
  using (public.can_edit_page(id)) with check (public.can_edit_page(id));
create policy "pages: owner or admin delete"
  on public.pages for delete to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin());

alter table public.page_shares enable row level security;
create policy "shares: see own shares, or owner/admin sees all for page"
  on public.page_shares for select to authenticated
  using (user_id = (select auth.uid()) or public.is_page_owner(page_id) or public.is_admin());
create policy "shares: owner or admin add"
  on public.page_shares for insert to authenticated
  with check (public.is_page_owner(page_id) or public.is_admin());
create policy "shares: owner or admin change"
  on public.page_shares for update to authenticated
  using (public.is_page_owner(page_id) or public.is_admin())
  with check (public.is_page_owner(page_id) or public.is_admin());
create policy "shares: owner or admin remove"
  on public.page_shares for delete to authenticated
  using (public.is_page_owner(page_id) or public.is_admin());

-- ---------- privileges (RLS above decides which rows) ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on all tables in schema public from anon;
```

### Make-yourself-admin snippet (for Monty, Phase 2)

```sql
update public.profiles set role = 'admin' where email = 'YOUR_GOOGLE_EMAIL_HERE';
select full_name, email, role from public.profiles;
```

---

## 4. Shared code to write (reference)

Adapt to what already exists. These are the shapes to aim for.

**`src/lib/supabase/server.ts`**
```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch { /* called from a Server Component: the proxy refreshes the session */ }
        },
      },
    }
  );
}
```

**`src/proxy.ts`** (Next 16; use `middleware.ts` + `export async function middleware` if the installed Next still expects it)
```ts
import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
```
`updateSession` follows the official Supabase SSR pattern: build a server client on the request/response cookies, call `supabase.auth.getUser()`, and if there's no user and the path isn't `/`, `/login`, `/auth/*` or `/api/cron/*`, redirect to `/login?next=<path>`. Return the response that carries the refreshed cookies.

**`src/lib/auth.ts`**
- `getCurrentUser()` returns `{ user, profile } | null` (one `getUser()` plus a profile select). Wrap it in React `cache()` so one request reads it once.
- `requireUser()` redirects to `/login` if signed out.
- `requireAdmin()` throws or redirects to `/dashboard` if `profile.role !== 'admin'`.

**`src/lib/dates.ts`**: `todayIn(tz: string): string` (YYYY-MM-DD in that timezone using `Intl.DateTimeFormat('en-CA', { timeZone })`), `isOverdue(due, tz)`, `daysUntil(due, tz)`. Always compute "today" with the user's `profile.timezone`, never the server clock (Vercel runs in UTC).

**`src/lib/links.ts`**: `detectKind(url)`:
`meet.google.com` → meet; `docs.google.com/document` → doc; `docs.google.com/spreadsheets` → sheet; `docs.google.com/presentation` → slides; `drive.google.com` → drive; `github.com` → github; else other. Also export a lucide icon and colour per kind.

---

## 5. Phases

Each phase has **Tasks** and **Done when** (acceptance checks). Verify each check yourself where you can (build, lint, reading code, `npm run dev` + fetching pages). Checks that need a real browser login are for Monty: list them in `PROGRESS.md` under "Please test" instead of stopping.

### Phase 0: Preflight

Tasks:
1. Read `package.json`, `src/app/**`, any existing `src/lib/supabase/*`, `middleware.ts` / `proxy.ts`, and the `/auth/callback` route. Note versions in `PROGRESS.md`.
2. If the folder isn't a git repo, run `git init`. Make sure `.gitignore` ignores `.env*` but not `.env.example`, plus `node_modules` and `.next`.
3. Install: `npm install @supabase/ssr @supabase/supabase-js zod lucide-react react-markdown remark-gfm date-fns` (skip any already installed).
4. In `src/app/layout.tsx`, add `suppressHydrationWarning` to `<html>` (a browser extension or antivirus edits it and causes a harmless warning). Set metadata title "Team Workspace".
5. Fix the `lint` script if it uses `next lint` (rule 8).
6. Create `.env.example` with `NEXT_PUBLIC_SUPABASE_URL=` and `NEXT_PUBLIC_SUPABASE_ANON_KEY=`.
7. Create `PROGRESS.md` from the template in section 9.

Done when: `npm run lint` and `npm run build` pass, and there's a first commit.

### Phase 1: Auth plumbing and app shell

Tasks:
1. Write or tidy `src/lib/supabase/{client,server,proxy}.ts` and `src/proxy.ts` (section 4). Keep the existing `/auth/callback` working, and make it honour a `next` query param (only relative paths starting with `/`, to avoid open redirects), defaulting to `/dashboard`.
2. `/login` page: app name, one-line pitch, "Continue with Google" button using `signInWithOAuth({ provider: 'google', options: { redirectTo: \`${window.location.origin}/auth/callback?next=...\` } })`. Show an error if `?error=` is present.
3. `/auth/signout` POST route: `supabase.auth.signOut()` then redirect to `/`.
4. Replace the starter home page `/` with a simple landing page: name, 3 feature bullets, sign-in button. Signed-in users redirect to `/dashboard`.
5. `(app)/layout.tsx`: `requireUser()`, then render `AppShell` with a sidebar: Dashboard, My day, Tasks, Members, Pages, Settings, and Admin (only for admins). On mobile, a top bar with a menu button. Show avatar and name at the bottom with a sign-out button. Highlight the active link.
6. Visual style: clean and modern. Neutral background, one accent colour (indigo), rounded-xl cards, subtle borders, good spacing, dark mode via `prefers-color-scheme` using Tailwind `dark:` classes. Use `lucide-react` icons.
7. Add `(app)/loading.tsx` (skeleton), `error.tsx` (friendly message + retry) and `not-found.tsx`.
8. Placeholder pages for every sidebar route so nothing 404s.

Done when: build passes; visiting `/dashboard` signed out redirects to `/login`; signing in lands on `/dashboard` with the sidebar; sign out works. Add the login checks to "Please test".

### Phase 2: Database + profiles + members directory

Tasks:
1. Create `supabase/migrations/0001_core.sql` exactly as in section 3.
2. **🛑 MONTY: apply the migration.** Check whether the Supabase CLI is already linked (`supabase/config.toml` exists **and** `npx supabase migration list` works without asking for a login). If it is, run `npx supabase db push` yourself. Otherwise stop and tell Monty:
   1. Open https://supabase.com/dashboard → your project → **SQL Editor** → **New query**.
   2. Open `supabase/migrations/0001_core.sql` in VS Code (or Notepad), select all, copy, paste into the editor, click **Run**.
   3. It should say "Success. No rows returned". If it shows an error, copy the error text back to Claude.
   4. In a new query, run the make-yourself-admin snippet from section 3 with their Google email, and check the result shows `admin`.
   5. Type `done` in Claude Code.

   To keep Monty's stops few, write the code for tasks 3 to 7 first, run lint and build, and only then stop and ask for the SQL step.
3. `src/lib/types.ts`: types for `Profile`, `Task`, `TaskOverview`, `TaskAssignee`, `TaskLink`, `TaskUpdate`, `DailyCheckin`, `Page`, `PageShare`, matching the SQL.
4. `/settings`: edit own full name, GitHub username, timezone (a select of common IANA zones, plus a "Use my browser's timezone" button that reads `Intl.DateTimeFormat().resolvedOptions().timeZone`). Show role, club position and join date read-only. On first load, if `timezone` is still `UTC` and the browser zone differs, quietly save the browser zone.
5. `/members`: grid of cards with avatar, name, club position, role badge, "member since" date, and active task count. Search box (client-side filter) and filter by role.
6. `/members/[id]`: profile header, their assigned tasks with progress bars, and their recent activity (last 20 `task_updates`). Admins also see that member's last 7 check-ins.
7. `/admin` (admin only): table of all profiles with inline edit for role, club position and join date (server action using `requireAdmin()`). Prevent an admin from demoting themselves if they're the last admin (check in the action).

Done when: build passes; after Monty runs SQL, `/members` lists Monty; `/admin` is visible to Monty and they can set their club position; a member account can't see `/admin` (redirect) and a direct server action call by a member is rejected by RLS. Add "sign in with a second Google account and confirm it's a member" to "Please test".

### Phase 3: Tasks

Tasks:
1. `/tasks`: list from `task_overview` (not archived), with tabs **All / Assigned to me / Overdue / Done**, sort by due date, search by title. Each row: title, priority badge, due date (red if overdue, amber if within 2 days), assignee avatars, overall progress bar. Admins see a "New task" button.
2. `/tasks/new` and `/tasks/[id]/edit` (admin): title, description (Markdown), priority, due date, multi-select assignees (from profiles), and optional links. On edit, add or remove assignees by diffing (insert new rows, delete removed rows, keep progress of unchanged ones). Archive and delete buttons (delete asks for confirmation using a small inline confirm step, not `window.confirm`).
3. `/tasks/[id]`: description rendered as Markdown, overall progress, a section per assignee with their progress, status and note. **The current user's own row is editable**: a 0 to 100 slider (step 5) plus quick buttons 0/25/50/75/100, a status select, a note field, and Save. Admins can edit every row.
4. Links panel on the task page: list links with icons by kind and open in a new tab (`rel="noopener noreferrer"`). Admins and assignees can add a link (URL + optional label; kind auto-detected with `detectKind`, editable). Show a "Join Meet" button prominently if there's a `meet` link. Creator or admin can remove a link.
5. Activity timeline on the task page from `task_updates` (who changed what, relative time with `date-fns`).
6. All writes are server actions with zod validation, `requireUser`/`requireAdmin`, and `revalidatePath`. Show errors inline, and pending state on buttons.

Done when: build passes; an admin can create a task, assign two people and add a Meet link and a Docs link; an assignee can change their own progress and see it in the timeline; a non-assignee member sees no edit controls and a forged request fails (RLS); the overall % equals the average. Add the two-account checks to "Please test".

### Phase 4: My day

Tasks:
1. `/my-day` header: "Good morning/afternoon/evening, {first name}" based on the user's timezone, plus today's date.
2. **Today's check-in** card (upsert into `daily_checkins` for `todayIn(tz)`): Plan, Done, Blockers (textareas), focus minutes (number), mood (5 emoji buttons). Autosave on blur, or a Save button with a "Saved" indicator.
3. **My tasks** in three groups: Overdue, Due today, In progress / upcoming (next 7 days). Each item has an inline quick-progress control that calls the same action as the task page.
4. **My week** mini-stats: check-in streak (consecutive days with a check-in, up to today), focus minutes this week, progress updates this week, tasks completed this week.
5. Show yesterday's "Blockers" if not empty, as a gentle "Still blocked?" reminder.

Done when: build passes; saving a check-in twice on the same day updates instead of duplicating; quick progress on My day shows up on the task page; dates follow the profile timezone.

### Phase 5: Pages (private notes with sharing)

Tasks:
1. `/pages`: three sections: **My pages**, **Shared with me**, **Team pages** (visibility `team`). Admins get a fourth tab, **All pages**. Show title, owner, last updated, and a lock or people icon.
2. `/pages/new`: creates an empty page and redirects to it in edit mode.
3. `/pages/[id]`: view mode renders Markdown (`react-markdown` + `remark-gfm`, no raw HTML). Edit mode (if `can_edit_page`): title input, textarea with Write/Preview tabs, Save. Show "Last edited" time.
4. **Share dialog** (owner or admin): toggle "Visible to the whole team"; add people from a member picker with a View/Edit select; list current shares with remove buttons. Explain in one line: "Admins can always see every page."
5. Delete page (owner or admin), with an inline confirm.
6. If a user opens a page they can't view, RLS returns no row: show `notFound()`.

Done when: build passes; a private page created by member A is invisible to member B until shared; sharing with "View" lets B read but not edit; "Edit" lets B edit but not change sharing; the admin sees all pages. Add these to "Please test".

### Phase 6: Dashboard and productivity

Tasks:
1. `/dashboard` top row of stat cards: **Team progress** (average `overall_progress` of open, non-archived tasks), **Open tasks**, **Overdue**, **Due this week**, **Done in last 7 days**.
2. **Status breakdown**: one stacked horizontal bar of assignee rows by status (todo / in progress / blocked / done) with a legend.
3. **Activity, last 14 days**: vertical bar chart (inline SVG or Tailwind divs) of `task_updates` per day, in the viewer's timezone. Include an accessible text summary.
4. **Team members table**: per member, assigned open tasks, done (last 30 days), average progress on open tasks, updates in last 7 days, check-in streak (streak only visible to admins and to the member themselves, since check-ins are private). Sort by any column.
5. **Needs attention** list: overdue tasks and blocked assignee rows, each linking to the task.
6. **Recent activity** feed: last 15 `task_updates` with avatar, "Alex moved *Website redesign* to 60%", relative time.
7. **My snapshot** card: the viewer's own numbers with a link to My day.
8. Do the aggregation on the server in a single `src/lib/stats.ts` module with small, typed functions. Pull rows with a few queries and aggregate in TypeScript (team sizes are small). Keep each page load to about 6 queries.

Done when: build passes; numbers match the data (spot-check by hand against the tasks list); the page renders with zero tasks (empty states, no NaN or divide-by-zero).

### Phase 7: Polish, open source, deploy

Tasks:
1. Empty states everywhere ("No tasks yet. Admins can create one."), consistent page headers, mobile layout check at 375px wide, focus rings and labels for accessibility, `<title>` per page via `metadata`.
2. Toasts or inline "Saved" feedback on all forms.
3. `README.md`: what it is, screenshots placeholder, features, tech stack, local setup (clone, `npm install`, `.env.local`, run `supabase/migrations/*.sql` in order, make yourself admin), deploy steps, contributing, license.
4. `LICENSE` (MIT, copyright "the project contributors"), short `CONTRIBUTING.md`.
5. Final `npm run lint` and `npm run build`, then commit.
6. **🛑 MONTY: put the code on GitHub and deploy to Vercel.** Give them these steps:
   1. On github.com, click **New repository**, name it, leave it empty (no README), click **Create**.
   2. Back in Claude Code, paste the repo URL. Claude runs `git remote add origin <url>`, `git branch -M main` and `git push -u origin main` (Monty may need to sign in to GitHub in the browser pop-up).
   3. Go to https://vercel.com/new, sign in with GitHub, **Import** the repo.
   4. Under **Environment Variables** add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` with the same values as `.env.local`. Click **Deploy**.
   5. Copy the site URL (like `https://your-app.vercel.app`).
   6. In Supabase: **Authentication → URL Configuration**: set **Site URL** to the Vercel URL, and under **Redirect URLs** add `https://your-app.vercel.app/**` (keep `http://localhost:3000/**` too). Save.
   7. Open the Vercel URL, sign in with Google, and check the dashboard loads. Type `done`.

Done when: Monty confirms the live site works. Mark the MVP complete in `PROGRESS.md`.

### Phase 8 (later): Reminders by email and web push

Only start when Monty asks for it, or right after Phase 7 if they said "keep going".

Design:
- Each user picks: email on/off, push on/off, reminder time (default 08:00) in their profile timezone.
- A scheduled job calls `GET /api/cron/reminders` every 15 minutes with `Authorization: Bearer <CRON_SECRET>`. For each user whose local time is past `remind_at` and who hasn't been sent anything today (`last_sent_on < local today`), send a digest: overdue tasks, tasks due today, in-progress tasks, plus a "Plan your day" link to `/my-day`. Then set `last_sent_on`.
- Scheduler: **GitHub Actions** cron (free, every 15 min, may run a few minutes late). Vercel Hobby cron only runs once a day, so don't rely on it for per-user times.
- Email: **Nodemailer with a Gmail account and an App Password** (free, no domain needed, about 500 emails a day).
- Push: `web-push` with VAPID keys, a service worker `public/sw.js`, and `public/manifest.webmanifest` (needed for iPhone push, which only works after "Add to Home Screen").

`supabase/migrations/0002_reminders.sql`:
```sql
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
```

Tasks:
1. Create the migration. **🛑 MONTY** pastes it in the SQL Editor (same steps as Phase 2), unless the CLI is linked.
2. `npm install web-push nodemailer` and `npm install -D @types/web-push @types/nodemailer`.
3. Generate VAPID keys yourself with `npx web-push generate-vapid-keys` and add them to `.env.local` as `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT=mailto:<Monty's email, ask once>`. Generate `CRON_SECRET` with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Add all names (no values) to `.env.example`.
4. `src/lib/supabase/admin.ts`: `import "server-only"`; a `@supabase/supabase-js` client built with `SUPABASE_SECRET_KEY` (bypasses RLS, used only by the cron route).
5. `/settings/notifications`: toggles, time picker, "Enable push on this device" (registers `sw.js`, asks for permission, subscribes with the VAPID public key, saves the subscription), "Send me a test" buttons for email and push.
6. `public/sw.js`: handle `push` (show notification with title, body, url) and `notificationclick` (focus or open the url).
7. `/api/cron/reminders/route.ts`: check the bearer token (constant-time compare), load prefs + profiles + open assignments with the admin client, compute local time per user with `Intl`, send email and push, delete push subscriptions that return 404/410, update `last_sent_on`, return a JSON summary. `export const dynamic = "force-dynamic"`.
8. `.github/workflows/reminders.yml`: `on: schedule: - cron: "*/15 * * * *"` plus `workflow_dispatch`, one step: `curl -fsS -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" "${{ secrets.APP_URL }}/api/cron/reminders"`.
9. **🛑 MONTY: secrets** (give click-by-click steps):
   - Supabase → **Project Settings → API Keys** → copy a **secret key** (`sb_secret_...`). Put it in `.env.local` as `SUPABASE_SECRET_KEY` themselves (don't ask them to paste it into chat).
   - Gmail: turn on 2-Step Verification, then create an **App Password** at https://myaccount.google.com/apppasswords. Put the Gmail address in `SMTP_USER` and the 16-character password in `SMTP_PASS` in `.env.local`.
   - Vercel → project → **Settings → Environment Variables**: add `SUPABASE_SECRET_KEY`, `SMTP_USER`, `SMTP_PASS`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`, then **Redeploy**.
   - GitHub repo → **Settings → Secrets and variables → Actions**: add `CRON_SECRET` and `APP_URL` (the Vercel URL, no trailing slash).
   - GitHub → **Actions** tab → "reminders" → **Run workflow** once to test.

Done when: build passes; "Send me a test" works for email and push locally; the manual workflow run returns 200 and a summary; a user doesn't get two digests on the same day.

### Phase 9 (later): GitHub conflict radar

Goal: before people hit merge conflicts, show which files are being changed by **more than one open pull request** in the society's repos, and who's touching them.

`supabase/migrations/0003_conflict_radar.sql`:
```sql
create table public.repos (
  id         uuid primary key default gen_random_uuid(),
  owner      text not null,
  name       text not null,
  added_by   uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (owner, name)
);
alter table public.repos enable row level security;
create policy "repos: signed-in read" on public.repos for select to authenticated using (true);
create policy "repos: admin insert"   on public.repos for insert to authenticated with check (public.is_admin());
create policy "repos: admin delete"   on public.repos for delete to authenticated using (public.is_admin());
grant select, insert, delete on public.repos to authenticated;
revoke all on public.repos from anon;
```

Tasks:
1. Create the migration; **🛑 MONTY** pastes it (unless the CLI is linked).
2. `src/lib/github.ts` (server only): uses `GITHUB_TOKEN` if set (fine-grained, read-only, "Pull requests: read" + "Contents: read"), otherwise unauthenticated (60 requests/hour, fine for public repos while testing). For each repo: `GET /repos/{owner}/{repo}/pulls?state=open&per_page=50`, then for each PR `GET /repos/{owner}/{repo}/pulls/{n}/files?per_page=100`. Cache with `fetch(..., { next: { revalidate: 300 } })`.
3. Build `file → [PRs]` and `top-level folder → [PRs]` maps. A **conflict** is a file touched by 2 or more open PRs. A **hot zone** is a folder touched by 3 or more PRs.
4. `/radar`: admin form to add/remove repos (`owner/name` or a GitHub URL). Per repo: list conflicts (file path, the PRs with author avatar, title, link, and lines changed), then hot zones, then a list of all open PRs. Map PR authors to members using `profiles.github_username` and show their workspace name when matched.
5. Add "Conflict radar" to the sidebar.
6. **🛑 MONTY (optional):** create a fine-grained GitHub token at https://github.com/settings/personal-access-tokens (read-only, only the society's repos), add it as `GITHUB_TOKEN` in `.env.local` and in Vercel, then redeploy.

Done when: build passes; adding a public repo with two open PRs that touch the same file shows that file as a conflict; the page still renders if GitHub rate-limits (show a friendly message).

---

## 6. Security checklist (verify before marking Phase 7 done)

- [ ] Every table in `public` has RLS enabled (`select tablename, rowsecurity from pg_tables where schemaname='public';`, which Monty can run if needed).
- [ ] No policy grants anything to `anon`.
- [ ] Server actions call `requireUser()` / `requireAdmin()` and validate input with zod.
- [ ] No secret in any `NEXT_PUBLIC_` variable, in git history, or in client components.
- [ ] `/auth/callback` only redirects to relative paths.
- [ ] Markdown rendering doesn't allow raw HTML.
- [ ] Links must start with `https://` (enforced in SQL too).

## 7. Conventions

- TypeScript strict; no `any` unless commented why.
- Components: PascalCase exports, kebab-case filenames.
- Dates: store `date` for due dates and check-in days, `timestamptz` for events. Display with `date-fns` in the user's timezone.
- Server actions return `{ ok: true } | { ok: false, error: string }` and forms show the error.
- Keep components small. Extract anything used twice into `src/components`.

## 8. Troubleshooting notes

- **"new row violates row-level security policy"**: the user lacks the role or isn't the owner. Check the policy in section 3 before changing code; never "fix" it by loosening RLS without writing the reason in Decisions.
- **Infinite recursion in policy**: a policy is querying its own table. Use the existing `SECURITY DEFINER` helpers instead.
- **Signed in but `getUser()` returns null**: the proxy/middleware isn't running or its matcher excludes the route.
- **OAuth redirects to localhost in production**: the Supabase Redirect URLs / Site URL aren't updated (Phase 7, step 6).
- **Hydration warning on `<html>`**: already handled with `suppressHydrationWarning`. Other hydration warnings are real bugs, usually dates rendered differently on server and client; format dates on the server or pass a fixed timezone.
- **Migration error "already exists"**: it was partly applied. Tell Monty which statements to skip rather than rewriting the file.

## 9. `PROGRESS.md` template

```markdown
# Progress

## Phases
- [ ] 0 Preflight
- [ ] 1 Auth + app shell
- [ ] 2 Database + profiles + members  (🛑 Monty: run SQL, make self admin)
- [ ] 3 Tasks
- [ ] 4 My day
- [ ] 5 Pages
- [ ] 6 Dashboard
- [ ] 7 Polish + deploy                 (🛑 Monty: GitHub + Vercel + Supabase URLs)
- [ ] 8 Reminders (later)              (🛑 Monty: SQL + secrets)
- [ ] 9 Conflict radar (later)         (🛑 Monty: SQL, optional token)

## Versions
(next, react, @supabase/ssr, node)

## Decisions
(defaults you chose and why)

## Please test (needs a real browser / second Google account)
- [ ] ...

## Notes
```
