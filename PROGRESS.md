# Progress

## Phases
- [x] 0 Preflight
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
next 16.5.3, react 19.3.1, @supabase/ssr ^0.12.7, node 26.15.1, tailwind 4.3.3

## Decisions
- Env var for the Supabase key stays `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (already in Monty's .env.local and used by existing code), not `..._ANON_KEY` as BUILD.md says.
- Lint script changed to `eslint .`.

## Please test (needs a real browser / second Google account)

## Notes
