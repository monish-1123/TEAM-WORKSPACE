# Changelog

## v2.0 (redesign branch)

- New design system: OKLCH tokens, light and dark, shadcn (Base UI) components, command palette (Ctrl K), keyboard shortcuts.
- Workspaces: Discord-style rail, create with permission switches and a template, invite links, roles (owner, admin, member, viewer), transfer ownership, delete, leave.
- Members create tasks only when the workspace owner allows it (admins and the owner always can).
- Personal space: your own tasks, pages, overview and My day under `/w/me`, seen by nobody else and kept apart from every team. Home (`/dashboard`) and Upcoming still list both, with the name of the place. Home shows overdue and due-today tasks first, or what is next when nothing is due. Anything made outside a team, such as from Home or the inbox, is personal, and the New menu says where each thing goes.
- A team's members show in a list beside its pages, by role, with a green dot for who has the app open. It replaces the Members page.
- Removed: Team overview, Conflict radar, and the check-ins on a member's profile.
- Spaces: nested sub-spaces, Open / Closed / Private / Admins only access, space members. In the sidebar each workspace unfolds to show its spaces, with a + to add spaces and sub-spaces.
- Tables: typed columns, inline editing, sort, filter, rename columns and tables, CSV export.
- Pages: a visual editor instead of a Markdown box. Select text for headings, size, bold, italic, underline, strikethrough, eight font colours and highlights, lists and links. Add block inserts a table (pick the size on a grid), chart, to-do list, quote, code or divider. Older pages are kept as they are until someone edits them. Word, Excel, CSV and PDF files up to 10 MB can be attached with Add block, by dropping or by pasting; only people who can open the page can download them.
- Tasks: checklist and comments on the task page, and an Archived tab.
- Forms keep what you typed when saving fails, and dropdowns keep the value you picked.
- Inbox with unread bell, getting-started checklist, Open Graph image, page title template.
- The daily digest names the workspace of each task, links to Home, is tried again when sending fails, and leaves out workspaces a person has left.
- Old URLs (`/tasks`, `/pages`, `/members`) redirect into the home workspace.
- Flatter layout: sans headings, plain lists instead of boxed cards, simpler landing page.
- Database: migrations `0005_workspaces.sql` (run after 0001 to 0004), `0006_page_files.sql` (storage for files attached to pages) and `0007_online.sql` (the online dot).

Not in v2.0: images and drag-to-move blocks in pages, table board/calendar views, formulas and relations, page versions and backlinks, accent and density settings, drag-to-move for spaces.
