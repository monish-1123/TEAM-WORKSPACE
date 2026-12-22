# Team Workspace

A free, open-source workspace for a college computer society. Members sign in with Google, get tasks from admins, update their progress, plan their day, share private notes, and everyone sees how the team is doing.

<!-- Add screenshots here -->

## Features

- **Tasks**: admins create and assign tasks. Each assignee has their own progress, status and note. A task's overall progress is the average.
- **Task links**: Google Meet, Docs, Sheets, Slides, Drive, GitHub or any https link, with an icon per kind.
- **My day**: overdue, due today and in-progress tasks, quick progress updates, and a daily check-in (plan, done, blockers, focus minutes, mood).
- **Pages**: Markdown notes, private by default. Share with people (view or edit) or the whole team. Admins can see all pages.
- **Dashboard**: team progress, status breakdown, 14-day activity, per-member stats and a recent activity feed.
- **Members and admin**: directory with club position and join date; admins manage roles.

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Supabase (Postgres, Auth, Row Level Security), Zod, lucide-react.

## Local setup

1. Clone the repo and run `npm install`.
2. Create a Supabase project and enable the **Google** provider under Authentication.
3. Copy `.env.example` to `.env.local` and fill in your project URL and publishable key.
4. In the Supabase **SQL Editor**, run every file in `supabase/migrations/` in order (0001 to 0005; 0005 adds workspaces, spaces and tables). Then run `supabase/tests/0004_check.sql` to verify.
5. Run `npm run dev` and sign in once at http://localhost:3000.
6. Make yourself admin in the SQL Editor:

   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

New sign-ups are always members.

## Deploy

1. Push the repo to GitHub and import it at https://vercel.com/new.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as environment variables.
3. In Supabase, under **Authentication > URL Configuration**, set **Site URL** to your Vercel URL and add `https://your-app.vercel.app/**` (and `http://localhost:3000/**`) to **Redirect URLs**.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
