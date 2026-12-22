# Changelog

## v2.0 (redesign branch)

- New design system: OKLCH tokens, light and dark, shadcn (Base UI) components, command palette (Ctrl K), keyboard shortcuts.
- Workspaces: Discord-style rail, create with permission switches and a template, invite links, roles (owner, admin, member, viewer), transfer ownership, delete, leave.
- Members create tasks only when the workspace owner allows it (admins and the owner always can).
- Spaces: nested sub-spaces, Open / Closed / Private / Admins only access, space members, sidebar tree.
- Tables: typed columns, inline editing, CSV export.
- Inbox with unread bell, getting-started checklist, Open Graph image, page title template.
- Old URLs (`/dashboard`, `/tasks`, `/pages`, `/members`, `/radar`) redirect into the home workspace.
- Database: migration `0005_workspaces.sql` (run after 0001 to 0004).

Not in v2.0: block editor, table board/calendar views, formulas and relations, page versions and backlinks, accent and density settings, drag-to-move for spaces.
