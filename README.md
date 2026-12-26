# Teamspace

A free, open-source workspace for a college computer society. Members sign in with Google, get tasks from admins, update their progress, plan their day, share private notes, and everyone sees how the team is doing.

<!-- Add screenshots here -->

## Features

- **Personal space**: your own tasks, pages, tables and daily check-in. Nobody else can open it.
- **Team workspaces**: spaces with open, closed, private or admins-only access, roles, invite links, and a members list that shows who is online.
- **Tasks**: several people can share one, each with their own progress. List, board and calendar, repeating tasks, checklists, links, comments and @mentions.
- **Pages**: a visual editor with tables, colours, charts and attached Word, Excel and PDF files. Private until you share. Older versions can be brought back.
- **Tables**: typed columns, sort, filter, board and chart views, CSV export.
- **Home and My tasks**: what is due today from everywhere, or what is next.
- **Reminders**: a daily summary by email or push.

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Supabase (Postgres, Auth, Row Level Security), Zod, lucide-react.

## Local setup

1. Clone the repo and run `npm install`.
2. Create a Supabase project and enable the **Google** provider under Authentication. Turn the **Email** provider off: the app does not use it, and with it on anyone can make accounts under any name.
3. Copy `.env.example` to `.env.local` and fill in your project URL and publishable key.
4. In the Supabase **SQL Editor**, run every file in `supabase/migrations/` in order (0001 to 0010). Then run the files in `supabase/tests/` to verify; `0008_access.sql`, `0009_private.sql` and `0010_fair_share.sql` check that people cannot see what is not theirs or use up what everyone shares.
5. Run `npm run dev` and sign in once at http://localhost:3000.
6. Make yourself admin in the SQL Editor:

   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

Anyone can sign up. A new person gets a personal space that only they can open, and joins a team only with an invite link.

## Deploy

1. Push the repo to GitHub and import it at https://vercel.com/new.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as environment variables.
3. In Supabase, under **Authentication > URL Configuration**, set **Site URL** to your Vercel URL and add `https://your-app.vercel.app/**` (and `http://localhost:3000/**`) to **Redirect URLs**.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
