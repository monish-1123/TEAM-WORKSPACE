# Contributing

1. Fork the repo and create a branch.
2. Set up locally (see the README).
3. Keep changes small and focused. Run `npm run lint` and `npm run build` before opening a pull request.
4. Row Level Security is the real security boundary. If you add a table, enable RLS and write policies in a new file under `supabase/migrations/`.
5. Use the semantic colour tokens in `src/app/globals.css` (`bg-surface`, `text-ink-2`, `border-line`, `bg-accent`) instead of raw colours.

Please be kind in issues and reviews.
