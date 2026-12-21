# Progress

## Phases
- [x] 0 Preflight
- [x] 1 Auth + app shell
- [x] 2 Database + profiles + members  (🛑 Monty: run SQL, make self admin)
- [x] 3 Tasks
- [x] 4 My day
- [x] 5 Pages
- [x] 6 Dashboard
- [x] 7 Polish + deploy                 (🛑 Monty: GitHub + Vercel + Supabase URLs)
- [x] 8 Reminders (later)              (🛑 Monty: SQL + secrets)
- [x] 9 Conflict radar (later)         (🛑 Monty: SQL, optional token)

## Versions
next 16.5.3, react 19.3.1, @supabase/ssr ^0.12.7, node 26.15.1, tailwind 4.3.3

## Decisions

- Added `motion` (animation library) at Monty's request for a Notion-style redesign: warm palette, Instrument Serif display font, animated landing page, sliding nav pill, page transitions. Reduced-motion setting is respected.
- Env var for the Supabase key stays `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (already in Monty's .env.local and used by existing code), not `..._ANON_KEY` as BUILD.md says.
- Lint script changed to `eslint .`.

- Design system (Phase 1.5): tokens in `src/app/globals.css` (graphite + one green accent `--accent`, hairline `--line`, mono for figures), shared class strings in `src/components/ui.ts`. Always use semantic colours (`bg-surface`, `text-ink-2`, `border-line`, `bg-accent`), never raw zinc/indigo. Rules taken from unslop (CC BY 4.0, Damir Sokolovsky) and Hallmark: no gradients/glows/emoji, sentence case, 4px grid, weights 400/500, `tabular-nums` figures, named transitions only.
- Not used: Astryx (StyleX + 150 components, clashes with Tailwind and the dependency limit), 21st MCP (needs account API key). Could not identify a "hairline" repo; hairline borders are built into the tokens.

## Please test (needs a real browser / second Google account)
- [x] Phase 8: /settings/notifications: send test email and test push; enable a morning time and confirm one digest per day
- [x] Phase 8: GitHub Actions secrets set, reminders workflow ran green
- [ ] Phase 6: dashboard numbers match the tasks list by hand; page renders with zero tasks
- [x] Phase 5: member A private page is invisible to B until shared; View lets B read only; Edit lets B edit but not see sharing controls; admin sees all under Pages > All pages
- [ ] Phase 4: save the check-in twice on one day, confirm one row updates (no duplicate); quick progress on My day shows on the task page
- [ ] Phase 3: admin creates a task, assigns two people, adds a Meet and a Docs link; overall % equals the average of the two
- [x] Phase 3: assignee changes own progress and sees it in Activity; a non-assignee member sees no edit controls and no add-link form
- [x] Phase 2: sign in with a second Google account, confirm /admin redirects to /dashboard and the account is a member
- [ ] Phase 2: /settings saves name, GitHub and timezone; /members lists everyone; admin can edit role, position, join date
- [ ] Sign in with Google: lands on /dashboard with sidebar, avatar and name
- [ ] Sign out button returns to / and /dashboard then redirects to /login
- [ ] Mobile width: menu button opens the sidebar

## Notes
- Phase 9 verified live by Monty: README.md conflict across 4 open PRs shown. All phases 0-9 complete.
- Phases 8 and 9 code written and building. Waiting on Monty: run 0002 + 0003 SQL, set secrets (see chat), VAPID_SUBJECT email. `export const dynamic` not used in the cron route: cacheComponents forbids it and route handlers reading headers are dynamic anyway.
- MVP complete (Phases 0-7). Live at https://team-workspace-steel.vercel.app (Vercel project monish-1123/team-workspace, deployed via CLI; GitHub auto-deploy not connected).
- Phase 7 security checklist verified in code: RLS on all 8 tables (migration), no anon grants, every action calls requireUser/requireAdmin + zod, only URL and publishable key are NEXT_PUBLIC_, callback only follows relative paths, Markdown has no raw HTML, https enforced in zod and SQL. Monty can still run the pg_tables RLS query in Supabase to confirm.
- Phase 1: `cacheComponents` is on in next.config.ts, so auth reads sit inside Suspense (app layout, /, /login). Do the same for new routes that read cookies, params or searchParams.
- Phase 1: `getCurrentUser()` falls back to Google metadata until the profiles table exists (Phase 2).
