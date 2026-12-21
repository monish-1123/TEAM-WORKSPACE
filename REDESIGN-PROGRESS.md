# Redesign progress

## Phases
- [x] R0 Preflight + audit (branch `redesign`, packages, shadcn init)
- [x] R1 Design system (OKLCH tokens, 7 accents, next-themes, 32 shadcn components, 12 app components, motion presets, contrast script, /dev/ui)
- [x] R2 App shell, command palette, shortcuts (sidebar + icon rail, user menu, mobile tab bar + drawer, Ctrl K palette with server search, shortcuts + cheat sheet, toasts, skeleton/error/404)
- [x] R3 Database                       (Monty ran 0005 + the check in Supabase and replied done)
- [x] R4 Workspaces + invites (tasks/pages/members/dashboard/radar under /w/[slug]; old URLs redirect; gallery, transfer, delete)
- [x] R5 Templates (4 workspace templates + blank, picker in new-workspace form; no page-template gallery or "add from template" in settings)
- [x] R5a Spaces (sidebar tree, create/settings/members/delete, sub-spaces, space home; no drag-to-move or Trash UI yet)
- [~] R5a+ sub-spaces + admin-only access done; personal workspace UX pending
- [~] R5b Tables: lean version (text/number/select/date/checkbox/url columns, inline edit, add/delete rows+columns, CSV export, RLS-backed). NOT built: board/calendar views, filters/sorts, formulas, relations, forms, realtime, tasks custom columns
- [ ] R5c Block editor + page extras: NOT built (pages keep the Markdown editor; no versions, backlinks, mentions)
- [~] R6 Restyle every screen + inbox — inbox + bell done; screens use new components; no useOptimistic pass
- [~] R7 Settings centre — theme + notifications settings already exist; accent/density/font-size/export/sign-out-everywhere not built
- [~] R8 Onboarding + empty states — getting-started checklist done; no welcome slides
- [~] R9 Landing + sign-in — landing/sign-in done earlier; OG image + title template added; no PNG app icons
- [~] R10 Polish + launch               (🛑 Monty: preview check, "ship it") — README + CHANGELOG done; waiting for Monty to test preview

## Versions
node 26.15.1, next 16.5.3, react 19.3.1, tailwindcss 4.3.3 (v4, CSS `@theme`), @supabase/ssr 0.12.7.

## Audit
Routes: `/` landing, `/login`, `(app)/dashboard`, `my-day`, `tasks` (+ `new`, `[id]`, `[id]/edit`), `members` (+ `[id]`), `pages` (+ `new`, `[id]`), `radar`, `settings` (+ `notifications`), `admin`, `api/cron/reminders`, `auth/callback`, `auth/signout`.
Shared components (hand-rolled, no primitives): AppShell, NavLinks, Avatar, ProgressBar, Status/PriorityBadge, EmptyState (dashed box, no action), FormMessage, SubmitButton, GoogleButton, Markdown, ProgressEditor.
Inconsistent: buttons/cards are class strings in `components/ui.ts`; inputs and selects are styled per page; dialogs/confirms use inline forms; no toasts, no command palette, no theme toggle (follows OS only), no skeletons matching layouts, flat sidebar with 8 links.
Dependency graph (graphify): `createClient()` (62 edges) and `requireUser()` (47) are the hubs; every action file imports both, so workspace scoping (R4) must go through `requireUser`/`requireAdmin` in `src/lib/auth.ts`.

## Decisions
- R4 (partly done): Discord-style workspace rail (64px column of workspace tiles with a sliding active pill and a "+" tile) left of the sidebar. New workspace page `/workspaces/new` has the Permissions switches (members can create tasks, viewers can comment, both default OFF). `/w/[slug]` overview and `/w/[slug]/settings` (owner-only task switch, admins manage the rest) exist. `create_workspace` RPC takes the two switches. The home workspace still uses the old top-level routes. Also done: invite links (7 days, role per link, revoke), `/join/[code]` (no workspace preview, would need a new RPC), members list with role change and remove, Leave button. Still to do in R4: tasks/pages/members/radar under `/w/[slug]`, workspaces gallery, switcher menu, transfer ownership, delete workspace.
- Spaces ("channels") list on the overview shows lock icons for private and admins-only spaces; creating spaces comes in R5a.
- R3: `supabase/migrations/0005_workspaces.sql` (one file, wrapped in begin/commit) and `supabase/tests/0004_check.sql`. I ran 0001 to 0005 on a throwaway in-memory Postgres (PGlite) with stubbed Supabase roles, seeded with an admin, a member, 2 tasks, 2 pages and 1 repo from before the migration, then exercised RLS as different users (31 scenarios, all passing). This is not the real Supabase, so Monty's run is still the final check.
- R3: comments for tasks, pages and table rows live in one `comments` table (exactly one target column set).
- R3: task creation: owners and admins always can; plain members only when the OWNER switches on `members_can_create_tasks` (default off for every workspace, enforced by a trigger so admins cannot flip it). Home workspace ("Team Workspace") starts with it ON, slug `home`. Triggers fill `workspace_id` with it when old code omits it.
- R3: the site super-admin counts as admin of team workspaces only, never personal ones.
- R3: `task_overview` was dropped and recreated (it froze its columns) so it includes `workspace_id`, `status` and the other new task columns.
- R3: `profiles` stay readable by every signed-in user (needed to invite by email); will revisit in R4/R7.
- R3: personal workspace slug is `me-` plus the user id without dashes.
- R3: spaces use a space-role fallback of editor (open) / viewer (closed); a workspace viewer is always capped at viewer.
- Packages added in R0: `next-themes`, `sonner`, `cmdk`, `vaul`, shadcn (`clsx`, `tailwind-merge`, `class-variance-authority`, `tw-animate-css`, `radix-ui`). `motion` was already added earlier.
- shadcn init overwrote `--accent` and added a self-referencing `--font-sans`; both repaired. R1 rebuilds the tokens fully.
- REDESIGN.md says the new migration is `0004_workspaces.sql`, but `0004_service_role_grants.sql` already exists. The workspaces migration will be `0005_workspaces.sql`.
- Two redesign commits (teal tokens, Plus Jakarta Sans, dashboard ring) went to `main` before this plan was read; rule 3 applies from now on.
- Body font: Plus Jakarta Sans (from the ui-ux-pro-max design-system search) instead of REDESIGN.md's Geist; Geist Mono kept for numbers. Instrument Serif kept for display headings.

- shadcn here generates **Base UI** components (`@base-ui/react`, `render` prop instead of Radix `asChild`), and imports `cn` from a package named `cn`; replaced with a local `cn` (`clsx` + `tailwind-merge`) in `src/lib/utils.ts` and removed the `cn` package.
- shadcn's `accent` is a hover surface; the brand colour is `primary` (REDESIGN.md calls it "accent"). Old `bg-accent` usages were renamed to `bg-primary`. Legacy names (`canvas`, `surface`, `ink`, `line`...) stay as aliases of the new roles so existing pages keep working until R6.
- Dark mode is the `.dark` class (next-themes), not `prefers-color-scheme`.
- `/dev/ui` is reachable only when `NODE_ENV !== "production"` (proxy allow-list + `notFound()`).

- Shortcuts built in R2: Ctrl/Cmd K, `/`, `?`, `[`, `C` (admins), `G` then `D/T/P/M`. `G I` (inbox), `J/K/X` list navigation come with the inbox and lists in R6.
- Command palette search is a server action (`searchAll`) that runs three RLS-protected `ilike` queries; it will be scoped to the current workspace in R4.
- `/dev/shell` renders the real shell with sample data (development only), used to check the shell without signing in.

## Please look at (visual checks in a real browser, both themes, phone and desktop)
- [ ] Landing, sign-in and dashboard after the teal restyle, in light and dark
- [ ] Signed in on the preview: sidebar groups, active pill, collapse with `[`, user menu (theme, sign out), Ctrl K search finds a real task, bottom tab bar on a phone
- [ ] Run `npm run dev` and open http://localhost:3000/dev/ui: flip theme and each accent, check nothing looks broken

## Please test (needs a second Google account)
- [ ] (filled in from R4)

## Notes


## Please test on the preview (two accounts help)
1. Sign in, you land in the home workspace. Create a task, edit it, change progress.
2. New workspace from a template. Flip the "members can create tasks" switch; check a second account is blocked/allowed accordingly.
3. Create a Private space and an Admins-only space; a member account must not see them in the sidebar or by URL.
4. Create a table, add columns and rows, export CSV.
5. Invite link: open it in a second account, join, leave.
6. Old links: /dashboard, /tasks, /pages should land in /w/home/...
7. Reminders, conflict radar, page sharing, check-ins still work.
