# Changelog

## v2.0 (redesign branch)

- New design system: OKLCH tokens, light and dark, shadcn (Base UI) components, command palette (Ctrl K), keyboard shortcuts.
- Workspaces: Discord-style rail, create with permission switches and a template, invite links, roles (owner, admin, member, viewer), transfer ownership, delete, leave.
- Members create tasks only when the workspace owner allows it (admins and the owner always can).
- The app is called Teamspace, with its own icons.
- Tasks can sit in a space (and are then seen by those who can see the space, and by the people on them), repeat daily, on weekdays, weekly or monthly, and be shown as a list, a board or a calendar.
- Type @ in a task comment to mention someone; it shows under Mentions in their inbox.
- A shared task's progress bar has one piece per person, so you see who is done and not only the average.
- Landing page: a 16-second video shows the app in use (it plays without sound, and only while it is on screen), a sample page of shared notes instead of six feature cards, and only claims that are true (no "nudge when something is due soon").
- New colours: white (or neutral charcoal) instead of lavender and navy, indigo buttons, and amber, blue, terracotta and green that mean something: due dates, status, people, teams and spaces. A space shows the colour picked for it, which its settings can change. The site opens in light mode until someone picks another theme.
- Landing and sign-in: headings in Bricolage Grotesque, white and amber text on an indigo sky above the photo, a sign-in button that follows Google's rules, and a button to the video. On phones small text is one step bigger, and fields use 16px so an iPhone does not zoom in.
- Home and My day open with the date and your numbers in one line instead of a greeting and boxes; a team's page has no banner.
- Page history: the last 30 versions, each can be brought back. A page someone else saved in the meantime is no longer overwritten.
- Tasks, comments, checklists, pages and the bell update by themselves.
- Open to everyone: signing up gives a personal space that nobody else can open, and no longer puts people in the home team. People see only those they share a team with; a team is joined with an invite and in no other way.
- The site admin sees only the teams they are in, and no longer reads other people's daily check-ins.
- Each person can store up to 100 MB of text and 100 MB of files. A file taken off its page is deleted after a week, unless an older version still has it.
- Editing a task no longer overwrites what a teammate changed meanwhile, or removes people they added.
- Busy teams: task lists show everything open and what was finished in the last 30 days; Done and Archived come in pages of 100. Reminders reach everyone, however many tasks there are.
- Removed: the test email. It came out of the 500 emails a day that all reminders share; the test push stays.
- Personal space: your own tasks, pages, tables and My day, seen by nobody else and kept apart from every team. Home (`/dashboard`) and My tasks (`/my-tasks`, before: Upcoming) list both, with the name of the place. Home shows overdue and due-today tasks first, or what is next when nothing is due. Anything made outside a team, such as from Home or the inbox, is personal, and the New menu says where each thing goes.
- A team's members show in a list beside its pages, by role, with a green dot for who has the app open. It replaces the Members page.
- Removed: Team overview, Conflict radar, and the check-ins on a member's profile.
- Spaces: nested sub-spaces, Open / Closed / Private / Admins only access, space members. In the sidebar each workspace unfolds to show its spaces, with a + to add spaces and sub-spaces.
- Tables: typed columns, inline editing, sort, filter, rename columns and tables, CSV export.
- Pages: a visual editor instead of a Markdown box. Select text for headings, size, bold, italic, underline, strikethrough, eight font colours and highlights, lists and links. Add block inserts a table (pick the size on a grid), chart, to-do list, quote, code or divider. Older pages are kept as they are until someone edits them. Word, Excel, CSV and PDF files up to 10 MB can be attached with Add block, by dropping or by pasting; only people who can open the page can download them.
- Tasks: checklist and comments on the task page, and an Archived tab.
- Forms keep what you typed when saving fails, and dropdowns keep the value you picked.
- Inbox with unread bell, getting-started checklist, Open Graph image, page title template.
- Reminders are sent on time by a schedule on Vercel (`vercel.json`), not hours late by GitHub.
- The daily digest names the workspace of each task, links to Home, is tried again when sending fails, and leaves out workspaces a person has left.
- Old URLs (`/tasks`, `/pages`, `/members`) redirect into the home workspace.
- Flatter layout: sans headings, plain lists instead of boxed cards, simpler landing page.
- Database: migrations `0005_workspaces.sql` (run after 0001 to 0004), `0006_page_files.sql` (storage for files attached to pages), `0007_online.sql` (the online dot) `0008_teamspace.sql` (spaces for tasks, repeating, mentions, live updates) `0009_private_by_default.sql` (sign-up without a team, who sees whom, leaving a team) and `0010_fair_share.sql` (limits per person, the site admin, finished tasks).

Not in v2.0: images and drag-to-move blocks in pages, table board/calendar views, formulas and relations, page backlinks, accent and density settings, drag-to-move for spaces.
