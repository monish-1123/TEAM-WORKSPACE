# REDESIGN.md: Team Workspace v2, a professional redesign for Claude Code

> **Monty, read only this box.**
>
> 1. Put this file in the root of your project folder (next to `package.json` and `BUILD.md`).
> 2. Open a terminal in that folder and run `claude`.
> 3. Type: **`Read REDESIGN.md and follow it from the first unchecked phase.`**
> 4. Claude works by itself and only stops at the **🛑 MONTY** points (one SQL paste, a couple of Supabase/Vercel clicks, and checking the preview site). It tells you exactly what to click.
> 5. Your live site keeps working the whole time. All the work happens on a `redesign` branch, and only goes live when you say so at the end.
> 6. If you close the terminal, start `claude` again and repeat step 3. Progress is saved in `REDESIGN-PROGRESS.md`.
>
> Tip: press `Shift+Tab` in Claude Code to switch to "accept edits" so it doesn't ask before every file change.

Everything below this line is written for Claude Code.

---

## 0. Instructions for Claude Code

The app in this folder was built from `BUILD.md` (phases 0 to 9 are done and deployed on Vercel). It works, but it looks like a generic template. Your job is to turn it into a product that looks and feels like it was designed by a top product studio: think **Linear, Vercel, Notion, Raycast, Arc, Height, Cron/Notion Calendar**. You are also adding **multiple workspaces**, **templates**, a full **settings centre**, **light/dark/system themes**, and the productivity features people expect from a modern work app.

### Working rules

1. **Read `BUILD.md` sections 0, 2, 3, 6, 7 and 8 first.** All of their working rules, Supabase rules, Next.js 16 gotchas, Windows notes and security rules still apply. Then read this whole file. Then read `REDESIGN-PROGRESS.md` if it exists and continue from the first phase that isn't done. If it doesn't exist, create it from the template in section 9.
2. **Read the real code before changing it.** Read `package.json`, `src/app/**`, `src/components/**`, `src/lib/**` and every file in `supabase/migrations/`. The schema in `BUILD.md` section 3 may have drifted; the migration files are the truth.
3. **Work on a branch.** In Phase R0 create and switch to `redesign`. Never push to `main` until Phase R10. Never force-push.
4. **After every phase:** `npm run lint` and `npm run build` must pass with no new warnings. Tick the phase in `REDESIGN-PROGRESS.md` with a one-line note. Commit `Redesign RN: <summary>`. Push the branch (`git push -u origin redesign` the first time) so Vercel makes a preview.
5. **Only stop at 🛑 MONTY points**, or when something truly needs their hands. When you stop, give numbered click-by-click steps with exact menu names, and say what to type back (for example `done`). Otherwise pick a sensible default, log it under "Decisions" and keep going.
6. **Don't break anything that works.** Google login, `/auth/callback`, RLS, reminders (email + push + cron), the conflict radar, check-ins and page sharing must all still work at the end. When you move a route, add a redirect from the old URL.
7. **Security never gets weaker.** RLS stays the real security. Every new table gets RLS and policies in the same migration. Every server action validates with `zod` and checks the user's workspace role. No secrets in `NEXT_PUBLIC_` vars or client components.
8. **Allowed new dependencies for this redesign** (install only what you use; note each one under Decisions):
   - `next-themes` (theme switching without flash)
   - `motion` (the current Framer Motion package; import from `motion/react`)
   - shadcn/ui via `npx shadcn@latest init` and `npx shadcn@latest add ...` (copies Radix-based components into `src/components/ui`; this brings `@radix-ui/*`, `class-variance-authority`, `clsx`, `tailwind-merge`)
   - `sonner` (toasts), `cmdk` (command palette), `vaul` (mobile drawers)
   - `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` (drag and drop on the board)
   - `canvas-confetti` + `@types/canvas-confetti` (tiny celebration on completing a task; off if reduced motion)
   - `@tanstack/react-virtual` (virtualised table grid), `papaparse` + `@types/papaparse` (CSV import/export)
   - `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit` and only the Tiptap extensions you use (block editor, section 5A.7)
   - Fonts through `next/font` only (no `<link>` to Google Fonts).
   Still no chart library: keep charts in SVG, but make them beautiful (section 3.6). Check each package's current README for React 19 / Next 16 / Tailwind v4 notes before installing.
9. **Check versions.** Find out whether Tailwind is v3 (`tailwind.config.*`) or v4 (`@import "tailwindcss"` and `@theme` in CSS) and write tokens the right way for that version.
10. **You can't see the screen, so verify like a designer who's blindfolded:** run `npm run dev`, fetch each page with `curl` to confirm it renders (signed-out pages) or builds (signed-in pages), keep every design value in tokens so nothing is eyeballed, and list visual checks for Monty under "Please look at" in `REDESIGN-PROGRESS.md`.

---

## 1. What we're building (v2)

### 1.1 Workspaces

A **workspace** is a shared space for one team, club, project or class. A person can own or belong to many workspaces and switch between them, like Slack or Linear. Everything that belongs to a team (tasks, pages, repos, activity, dashboard) lives inside a workspace. Personal things (profile, check-ins, focus sessions, notification and appearance settings) belong to the person.

Workspace roles:

| Role | Can do |
|---|---|
| **owner** | Everything, including delete the workspace and transfer ownership. Exactly one per workspace. |
| **admin** | Edit workspace settings, invite and remove people, change roles (not the owner's), create/edit/archive any task, see every page in the workspace. |
| **member** | See everything the workspace shares, create tasks (if the workspace allows it), update their own assignments, comment, create and share pages. |
| **viewer** | Read-only. Can comment if the workspace allows it. |

The existing site-wide `profiles.role = 'admin'` stays as a **super-admin** who can see and fix any workspace (keep `is_admin()`).

### 1.2 The existing club becomes the first workspace

The migration creates one workspace (name it after the current app, slug `home`, owner = the oldest admin) and moves every existing task, page and repo into it. Every existing user becomes a member; existing admins become admins. That workspace has `auto_join = true`, so new sign-ups still land in it automatically, exactly like today. New workspaces default to `auto_join = false` (invite only).

### 1.3 New features in one list

- **Home dashboard** for each person, pulling today's tasks from every workspace, plus a **personal workspace** with nested sub-spaces (School → one sub-space per subject) and **Admins only** spaces in team workspaces (section 5B).
- **Notion-style spaces and tables** (section 5A): name your workspace, create spaces inside it (Team members, Members, Events…), and build tables with any number of rows and columns, many column types and views. This is the headline feature.
- Workspace switcher, workspace gallery, **"New workspace" dialog**, invites by link or email, join page, workspace settings.
- **Workspace profile header** in the style of a LinkedIn profile (section 3.4).
- **Templates** when creating a workspace, and page/task templates inside one (section 5).
- Tasks: **List, Board (kanban, drag and drop), Calendar** views; task status column, labels, subtasks/checklist, comments with @mentions.
- **Command palette** (`Ctrl/⌘ K`), keyboard shortcuts, global search.
- **Notifications inbox** (bell) for assignments, mentions, comments, due-soon and invites.
- **Focus timer** (Pomodoro style) that feeds the existing focus-minutes number in check-ins.
- **Settings centre** with every setting people expect (section 6).
- **Onboarding**: first-run welcome, "Getting started" checklist.
- New **landing page** and **sign-in page**.
- Motion and micro-interactions everywhere they help (section 4).

---

## 2. Design direction

### 2.1 The bar

It should look like it could win an Awwwards "Site of the Day" honourable mention as a product UI, while staying calm enough to use eight hours a day. Calm, precise, dense where data lives, generous where people read. Every pixel on a grid.

### 2.2 Anti-slop rules (break none of these)

- No purple-to-pink gradients, no rainbow gradient text, no glassmorphism on everything, no glowing blobs behind every card.
- No emoji used as UI icons (emoji are fine as user-chosen workspace icons and moods). Use `lucide-react` at 16px (`size-4`) with `strokeWidth={1.75}`; 20px only in empty states.
- No centred-everything layouts inside the app. Left-aligned, scannable.
- No cards inside cards inside cards. One level of surface, then use dividers and spacing.
- No random font sizes, radii, shadows or colours: only tokens (2.3).
- No lorem ipsum, no "Welcome to your dashboard!" filler copy. Every empty state says what this is and offers one clear next action.
- No layout shift: skeletons match the real layout exactly.
- No spinner when a skeleton or optimistic update works better.
- No animations longer than 400 ms inside the app, nothing that blocks input, nothing that bounces more than once.

### 2.3 Design tokens

Put all tokens as CSS variables in `src/app/globals.css` and map them into Tailwind (v4: `@theme inline`; v3: `theme.extend` in the config). Use OKLCH colours. Write both a light and a dark set; dark mode uses the `class` strategy on `<html>` (set by `next-themes`).

**Colour roles** (not raw colours): `background`, `surface` (cards/panels), `surface-raised` (popovers, dialogs), `surface-sunken` (inputs, code), `border`, `border-strong`, `foreground`, `muted-foreground`, `subtle-foreground`, `accent` + `accent-foreground` + `accent-soft` (10% tint for selected rows/badges), `ring`, and the status set `success`, `warning`, `danger`, `info`, each with a `-soft` tint.

- **Neutrals:** a cool zinc/graphite ramp. Light background is not pure white (about `oklch(0.99 0 0)`), surfaces pure white; dark background about `oklch(0.16 0.005 260)`, surfaces one step lighter, never pure black.
- **Accent:** keep the current green as the default brand accent (emerald family), and let the user choose another accent in Appearance settings: Emerald (default), Indigo, Blue, Violet, Rose, Orange, Graphite. Each accent defines 50 to 950 steps in OKLCH; components use only the role variables, so switching accents is one attribute: `<html data-accent="indigo">`. Workspaces have their own colour too (used for their icon tile and header), separate from the user's UI accent.
- **Contrast:** body text and controls must meet WCAG AA (4.5:1 text, 3:1 UI) in both themes and every accent. Write a tiny script `scripts/check-contrast.mjs` that computes the ratios from the token values and run it.

**Type:** `Geist` for UI and `Geist Mono` for numbers, IDs, code and keyboard hints, both via `next/font/google` with `display: "swap"` and CSS variables. Scale (px / line-height): 12/16, 13/20 (default UI size), 14/20, 16/24, 20/28, 24/32, 32/40, 48/56 (landing only). Tight tracking on headings (`-0.02em`), `tabular-nums` on every number that changes. Font weights 400, 500, 600 only.

**Spacing:** 4px grid only (Tailwind default scale). Page padding 24px desktop / 16px mobile. Max content width 1200px for dashboards, 720px for reading (pages).

**Radius:** `sm 6px` (badges, inputs), `md 8px` (buttons), `lg 12px` (cards), `xl 16px` (dialogs), `full` for avatars and pills.

**Shadows:** three only: `shadow-xs` (resting buttons), `shadow-sm` (cards on hover), `shadow-lg` (popovers/dialogs). In dark mode replace shadows with a 1px lighter top border and subtle inner highlight.

**Density:** a `data-density="comfortable|compact"` attribute that changes row heights (40px vs 32px) and paddings through variables.

### 2.4 Component set

Run `npx shadcn@latest init` (use CSS variables; map its variables to the roles above so shadcn components follow the tokens) and add: `button, input, textarea, label, select, checkbox, switch, radio-group, slider, tabs, dialog, alert-dialog, sheet, drawer, dropdown-menu, context-menu, popover, tooltip, hover-card, command, avatar, badge, separator, skeleton, scroll-area, progress, calendar, toggle-group, breadcrumb, sonner`.

Then build these app components in `src/components/` (replace the old ones, keep their props where you can so pages keep working):

- `page-header.tsx`: breadcrumb, title, optional description, right-side actions. Same on every page.
- `stat-card.tsx`: label, big tabular number that counts up on first view, delta vs last week with an up/down tone, optional sparkline.
- `progress-bar.tsx` and `progress-ring.tsx`: animated fill, colour by value.
- `status-badge.tsx`, `priority-badge.tsx` (priority as a small 3-bar signal icon like Linear, not just a coloured word), `label-chip.tsx`.
- `avatar.tsx` + `avatar-stack.tsx` (overlapping, "+3" overflow, tooltip with names), presence dot optional.
- `empty-state.tsx`: small line illustration (inline SVG, drawn in tokens), one sentence, one primary action.
- `kbd.tsx` for shortcut hints. `relative-time.tsx` (tooltip shows full date in the user's timezone and format).
- `confirm-dialog.tsx` (replaces inline confirms for destructive actions; destructive button is red and requires typing the name for deleting a workspace).
- `inline-edit.tsx` for click-to-edit titles.

All interactive elements: visible `focus-visible` ring (2px `ring` colour, 2px offset), 150 ms colour transitions, hit area at least 32px (40px on touch).

### 2.5 Layout

- **Sidebar (desktop):** 248px, collapsible to a 56px icon rail (`[` toggles, state saved in preferences). From top: workspace switcher (icon tile, name, chevron; menu lists workspaces with role, "Create workspace", "Join with link", "Workspace settings"), search button showing `Ctrl K`, "Home" (5B.6), "Inbox" with unread count. Then a "Workspace" group: Overview, Tasks, Members, Dashboard, Radar. Then "Favourites" (pinned pages/tables/tasks, drag to reorder). Then "Spaces": the expandable Notion-style tree of spaces, pages and tables with a "+" to create a space (section 5A.7). Then "Trash" at the bottom of the list. Bottom: Focus timer mini-widget when running, help (`?`), user menu (avatar, name, theme quick-toggle, Settings, Sign out).
- **Top bar (inside content):** breadcrumbs left; right side: view switcher where relevant, primary action, notification bell, theme toggle.
- **Mobile (<768px):** bottom tab bar (Home, Tasks, Inbox, Search, Menu) with a `vaul` drawer for the full navigation; dialogs become bottom sheets; tables become stacked rows. Check at 375px.
- **URL structure:** workspace pages live under `/w/[slug]/...` (`/w/[slug]`, `/w/[slug]/tasks`, `/w/[slug]/tasks/[id]`, `/w/[slug]/pages/[id]`, `/w/[slug]/members`, `/w/[slug]/dashboard`, `/w/[slug]/radar`, `/w/[slug]/settings`). Personal pages stay at top level: `/my-day`, `/inbox`, `/settings/...`, `/workspaces`. Redirect the old `/dashboard`, `/tasks/...`, `/pages/...`, `/members/...`, `/radar` to the same thing in the user's last-used workspace.

---

## 3. Key screens

### 3.0 What's wrong with the current signed-in app (fix all of these)

Monty shared a screenshot of the live Tasks page (dark theme, empty task list). This is what it looks like today and what each thing must become. Use it as the checklist for Phase R6, and apply the same fixes to every other signed-in page.

**Sidebar**
- Today: the logo is a plain white square with a "T" in it next to "Team Workspace". Replace it with the **workspace switcher** (2.5): a coloured icon tile in the workspace's colour or emoji, the workspace name, and a chevron that opens the menu. Draw the product logo as a proper SVG mark, used only on the landing page, the sign-in page and the favicon.
- Today: 8 links in one flat list with the same weight (Dashboard, My day, Tasks, Members, Pages, Conflict radar, Settings, Admin). Group them: a personal group at the top (Search `Ctrl K`, Home, Inbox with an unread count), then a "Workspace" group (Overview, Tasks, Members, Dashboard, Radar), then Favourites, then the Notion-style "Spaces" tree (section 5A), where Pages now live. Move Settings and Admin into the user menu at the bottom. Add small, muted, uppercase group labels (11px, `tracking-wide`).
- Today: the sidebar is about 330px wide with 52px rows and 16px text, which feels oversized. Use 248px wide, 32px rows (28px in compact mode), 13px text, 16px icons.
- Today: the active item is just a grey pill. Use a pill tinted with `accent-soft`, full-strength text, the icon in the accent colour, and a sliding indicator that animates between items (`layoutId`). Hover is a subtle `surface` tint. Give items a count where useful (Tasks: my open tasks, Inbox: unread).
- Today: the footer is a brown initial circle, "v monish" and a bare sign-out icon. Make it a full user menu button: real Google photo (fall back to initials on a colour generated from the user's name), name in title case from the profile, and email or role underneath in muted text. Clicking it opens a menu with Profile, Settings, Theme (Light / Dark / System inline), Keyboard shortcuts, Admin (super-admins only) and Sign out. Sign out should never be a lone icon next to the name.
- Today: the sidebar and the content have almost the same background, with only a faint line between them. Give the sidebar the `background` token, give the content a `surface` panel with a 1px border and `rounded-xl` inset 8px from the window edges (the "floating content panel" look used by Linear and Arc). That one change adds depth to every page.

**Page header and toolbar (Tasks)**
- Today: a lone "Tasks" title, with a big white "New task" button far away in the top-right corner. Use the shared `page-header`: breadcrumb (`Workspace name / Tasks`), title with a muted count ("Tasks · 12"), and actions on the right: view switcher (List / Board / Calendar), then the primary "New task" button in the **accent colour** with a `C` shortcut hint shown in a `kbd`. Primary buttons are 32px tall, not 50px.
- Today: the tabs (All, Assigned to me, Overdue, Done) are loose text with a grey box on the active one, and they're not connected to the search field on the far right. Put them in one toolbar row: a segmented control with counts on each tab (Overdue in `danger` when it's above 0) and an animated active indicator. On the same row add the filter button (assignee, priority, label, due) and a compact search field with a search icon and a `/` hint. Active filters show as chips under the toolbar.
- Today: the content stretches across about 1,500px. Cap dashboards at 1,200px and lists at 1,000px, and keep the toolbar aligned to the same edges.

**Empty state**
- Today: a dashed box with "No tasks here" and "Admins can create one.", shown to an admin who *can* create one, with no button. Empty states must know who is viewing:
  - Can create tasks: a small line illustration, "No tasks yet", "Tasks you create or get assigned show up here.", a primary "Create task" button, and a secondary "Start from a template" link.
  - Can't create tasks: "Nothing assigned yet" with "Your workspace admins assign tasks here. You'll get a notification when they do."
  - Filtered tab with no matches (for example Overdue): a positive message ("Nothing overdue. Nice."), with no button and no dashed box.
- Drop the dashed border everywhere. Centre empty states in the available space, not stuck to the top.

**Whole app**
- Today: there is no colour anywhere. The site is all greys, and the only bright thing is a white button. Bring in the accent for primary actions, active navigation, focus rings, progress and selection only. Everything else stays neutral.
- Today: dark mode only, with flat greys of nearly the same value. Use the full token ramp (2.3) so background, surface, raised and borders are clearly different steps, and add light mode.
- Today: there's a lot of empty space and no "what should I do now". Every page needs a clear next action, and the dashboard and My day need real content even for new users (the Getting started checklist, the focus timer, sample template data).
- The blue floating square on the right edge of the screenshot is a browser extension, not part of the app. Ignore it.

### 3.1 Landing page `/`

Signed-in users still redirect (now to `/home`, or their last workspace if they chose that in Settings). For visitors:
- Sticky, translucent nav (blur only here) with logo, "Features", "Templates", "Open source" (GitHub link), "Sign in", and a primary "Get started" button.
- Hero: a short, confident headline (for example "Where your team's work actually gets done."), a one-line subhead, two buttons, and a large **product screenshot frame** built from real components with sample data (not an image), tilted slightly in 3D and settling flat as you scroll (`useScroll` + `useTransform`). A subtle dot grid behind it that fades out at the edges.
- Bento grid of features (Workspaces, Board + Calendar, My day + Focus, Pages, Dashboard, Conflict radar), each tile with a tiny live animated demo (a card sliding between columns, a progress ring filling, a counter ticking).
- Template strip that scrolls horizontally, a three-step "how it works", an open-source call-out, footer.
- Sections reveal with a 12px rise + fade, staggered 60 ms, once.

### 3.2 Sign-in `/login`

Split layout on desktop: left is the sign-in card (logo, "Sign in to Team Workspace", "Continue with Google" button with the official Google "G" mark drawn in SVG, small print); right is an animated collage of product UI on an accent-tinted panel. If arriving from an invite link, the card shows the workspace icon and "Sign in to join **{workspace}**".

### 3.3 Workspaces gallery `/workspaces`

Grid of workspace cards (cover strip in the workspace colour, icon tile, name, description, member avatar stack, open tasks, your role, last active). Hover lifts 2px. A dashed "New workspace" card first. Also a "Join with a link" button. Sort by recent, name. Empty state for someone in no workspace: two big choices, "Create a workspace" and "Join with an invite link".

### 3.4 Workspace home `/w/[slug]` with a profile header

At the top of every workspace's Overview page, a header modelled on a LinkedIn profile:
- **Cover banner** 180px high (desktop) / 120px (mobile): a generated gradient mesh from the workspace colour (pure CSS, no blobs), or an uploaded cover image. Admins see "Edit cover" on hover.
- **Logo/icon** 96px rounded-2xl tile overlapping the banner by half, with a 4px ring in the background colour. Emoji or uploaded image.
- Name (24/32, semibold) with a small visibility badge (Private / Invite only), a one-line tagline, and a meta row: category, location or school (optional), created date, website link.
- **Stats row:** members, open tasks, completed this month, team progress (progress ring). Numbers count up on first view.
- **Member avatar stack** ("Monty, Alex and 12 others") that opens the members list.
- **Actions:** primary "Invite", secondary "Share", overflow menu (Settings, Copy link, Leave workspace). Members see "Leave" instead of settings.
- When you scroll down, the header collapses into a compact sticky bar (icon + name + actions) with a smooth transition.

Below it, tabs with an animated underline (`layoutId`): **Overview, Tasks, Pages, Members, Activity**. Overview contains: About (rich text from the workspace description), pinned pages, "Due this week", recent activity, and the Getting started checklist for new workspaces.

Uploaded logo and cover images go to a Supabase Storage bucket `workspace-media` (public read, write only by workspace admins through a storage policy). Validate type (png/jpg/webp) and size (max 2 MB) on the client and in the policy where possible.

### 3.5 "New workspace" dialog

Opened from the switcher, the gallery or `Ctrl K → Create workspace`. A centred dialog (bottom sheet on mobile) with a 3-step flow and a progress indicator; steps slide horizontally (direction-aware) and the dialog height animates smoothly between steps.

1. **Basics:** Name (required, 2 to 50 chars, autofocused), URL slug (auto-generated from name, editable, live "available" check with a debounced server action, shows `…/w/your-slug`), icon (emoji picker grid of about 40 curated emoji, or upload), colour (8 swatches), short description (optional, 160 chars with a counter), category (Club or society, Engineering team, Startup, Class or study group, Event, Personal, Other).
2. **Template:** gallery of templates (section 5) as cards with a mini preview of what gets created; "Blank" first. Selecting one shows a side panel listing the pages, tasks and labels it adds.
3. **Invite and privacy:** visibility (Invite only / Anyone with the link can request to join), "Members can create tasks" switch (on), "Viewers can comment" switch (off), invite people by email (chips input, optional) and a "Copy invite link" button that is enabled once the workspace exists. A final "Create workspace" button.

On submit: call the `create_workspace` RPC, apply the template, send invites, show a short success moment (the icon tile scales in, a light confetti burst unless reduced motion), then route to the new workspace's Overview with the Getting started checklist open. Errors show inline under the right field; the dialog never loses what was typed.

### 3.6 Dashboard `/w/[slug]/dashboard`

Keep all Phase 6 numbers, restyled: stat cards with week-over-week deltas and sparklines; status breakdown as a segmented bar with hover tooltips; 14-day activity as a smooth SVG area chart with a gradient fill that draws in on load, a hover crosshair and tooltip; members table with sortable headers, inline progress bars and streak flames; "Needs attention" with severity colouring; a GitHub-style **contribution heatmap** (last 12 weeks) for the viewer's own activity; date range picker (7 / 14 / 30 / 90 days). Every chart has an accessible text summary and works in both themes.

### 3.7 Tasks `/w/[slug]/tasks`

- View switcher (List / Board / Calendar) remembered per user per workspace.
- **List:** grouped by status with collapsible groups, compact rows (priority signal, title, labels, assignees, due date, progress). Multi-select with checkboxes and `Shift`-click, bulk actions bar slides up from the bottom (change status, priority, assignee, due date, archive). Inline "+ New task" row at the end of each group.
- **Board:** columns Backlog, To do, In progress, In review, Done. Drag cards between and within columns (`@dnd-kit`), with a lifted, slightly rotated drag overlay and spring settle; order saved in `tasks.position`. Column counts animate. Moving a card to Done plays a small check animation and confetti (respecting settings).
- **Calendar:** month and week views of due dates; drag a task to another day to change its due date.
- Filters bar: assignee, priority, label, due (overdue, today, this week), search; filters show as removable chips and are kept in the URL.
- **Task detail** opens as a right-side **sheet** over the list (URL updates to `/w/[slug]/tasks/[id]`, which also works as a full page): inline-editable title, properties panel (status, priority, assignees, due date, labels), description (Markdown), **subtasks checklist** (add, tick, reorder; ticked items count toward a mini progress), per-assignee progress (keep the slider and quick buttons from Phase 3), links panel (keep), **comments** with @mention autocomplete and Markdown, and the activity timeline merged with comments in one feed.

### 3.8 My day `/my-day`

Becomes the personal home across all workspaces: greeting with the date, a **Focus timer** card (25/5 default, configurable; start/pause/skip; a progress ring; optional soft sound; completed sessions add to today's `focus_minutes`), today's check-in (keep fields; mood as animated icon buttons), "My tasks" across workspaces grouped Overdue / Today / Upcoming with workspace icon tiles, the weekly stats, and the "Still blocked?" reminder.

### 3.9 Pages `/w/[slug]/pages`

Two-pane layout: page tree on the left (My pages, Shared with me, Workspace pages, favourites), reading/editing on the right. Reading width 720px with beautiful Markdown typography (headings, lists, tables, code blocks in Geist Mono, callouts using `> [!NOTE]` style). Editor: Write / Preview / Split toggle, a small formatting toolbar, `Ctrl S` to save, autosave every few seconds with a "Saved" indicator, cover emoji per page, and "New from template". Sharing dialog keeps the Phase 5 rules, restyled, with a "Copy link" button.

### 3.10 Members, Radar, Admin

- **Members:** directory grid or table toggle, role badges, "Invite" button, pending invites list for admins, member profile sheet with their tasks and activity.
- **Radar:** keep the logic; show conflicts as cards with a file-path breadcrumb, overlapping PR avatars and a risk level (2 PRs = medium, 3+ = high), plus a collapsible tree view of hot zones.
- **Site admin** (`/admin`, super-admin only): keep, restyle, and add a workspace list.

---

## 4. Motion system

Create `src/lib/motion.ts` with shared presets and use only these:

| Token | Value | Used for |
|---|---|---|
| `duration.fast` | 120 ms | hover, press, toggles |
| `duration.base` | 200 ms | dropdowns, tooltips, tabs |
| `duration.slow` | 320 ms | dialogs, sheets, page transitions |
| `ease.out` | `cubic-bezier(0.22, 1, 0.36, 1)` | most enter animations |
| `ease.inOut` | `cubic-bezier(0.65, 0, 0.35, 1)` | moves between states |
| `spring.snappy` | `{ type: "spring", stiffness: 500, damping: 35 }` | drag settle, layout shifts |
| `spring.gentle` | `{ type: "spring", stiffness: 260, damping: 30 }` | dialogs, sheets |

Where motion goes:
- **Page transitions:** content fades and rises 6px on route change (a `template.tsx` with a `motion.div`). No exit animation that delays navigation.
- **Lists:** stagger children 30 ms on first load (max 10 items, the rest appear together). New items slide in; removed items collapse their height.
- **Layout animations** (`layout` / `layoutId`): tab underlines, sidebar active pill, board cards, the collapsing workspace header, filter chips.
- **Numbers** count up once when first in view; progress bars and rings animate their fill.
- **Buttons** scale to 0.98 on press; cards lift 2px with a shadow change on hover (pointer devices only, `@media (hover: hover)`).
- **Dialogs/sheets:** scale from 0.96 + fade (dialog), slide from the edge (sheet), with a backdrop fade. Popovers come from their trigger's side.
- **Theme switch:** use the View Transitions API (`document.startViewTransition`) for a circular reveal from the toggle button; fall back to an instant switch where unsupported.
- **Skeletons:** a soft shimmer that respects reduced motion (static when reduced).
- **Celebrations:** task done check-draw animation; confetti only for completing a task, finishing a focus session, and creating a workspace.

**Reduced motion:** wrap the app in `<MotionConfig reducedMotion="user">`, and also honour the user's own "Reduce motion" setting (section 6) by setting `reducedMotion="always"` and a `data-reduce-motion` attribute that disables CSS transitions/animations except opacity. Never animate `width/height/top/left` directly; use transforms and opacity (`layout` is fine).

---

## 5. Templates

Write templates as typed data in `src/lib/templates/` (one file per template plus `index.ts`). Type:

```ts
type WorkspaceTemplate = {
  id: string; name: string; description: string; icon: string; color: string; category: string;
  labels: { name: string; color: string }[];
  pages: { title: string; icon?: string; content: string; visibility: "private" | "team"; pinned?: boolean }[];
  tasks: { title: string; description?: string; priority: "low" | "medium" | "high" | "urgent";
           status: "backlog" | "todo" | "in_progress" | "review" | "done"; dueInDays?: number;
           labels?: string[]; subtasks?: string[] }[];
  settings?: { membersCanCreateTasks?: boolean };
};
```

Workspace templates (write real, useful content for each, not filler):
1. **Blank**: nothing but a welcome page.
2. **Club or society**: pages for Constitution, Meeting notes (with a template), Event ideas, Onboarding for new members; tasks for planning the next meetup, social posts, sponsor outreach; labels Events, Outreach, Admin, Tech.
3. **Engineering sprint**: Sprint goals, Retro, Definition of done, Runbook; backlog of example issues; labels Bug, Feature, Chore, Docs; pairs naturally with the Radar.
4. **Hackathon or event**: Run of show, Budget, Volunteer roster, Sponsor tracker; tasks with due dates counting back from the event.
5. **Product launch**: PRD, Launch checklist, Messaging, Post-launch review.
6. **Study group**: Syllabus, Weekly notes, Exam prep plan; recurring-style weekly tasks.
7. **Content calendar**: Content pillars, Style guide; tasks for posts with due dates through the month (looks great on Calendar view).
8. **Personal planner**: Goals, Weekly review, Reading list.

Page templates (used from "New page → From template" in any workspace): Meeting notes, 1:1, Weekly update, Retro, Project brief/PRD, Decision record, Event plan.

Apply a template in one server action after `create_workspace`: insert labels, pages (owner = creator), tasks (created_by = creator, `due_date = today + dueInDays` in the user's timezone), subtasks. Wrap in a single RPC or do it in order and roll back (delete the workspace) on failure so there is never a half-made workspace. Templates can also be applied later from Workspace settings → "Add from template".

---

## 5A. Spaces and tables (Notion-style)

Monty wants the app to work like Notion. People name their **workspace** (the team, for example "CS Society"). Inside it, anyone can create their own **spaces** (for example "Team members", "Members", "Events", "Projects", "Sponsors") and fill them with pages and **tables** that have as many rows and columns as they like. This is the biggest feature in v2, so build it carefully.

### 5A.1 The structure

```
Workspace  (named by the team, e.g. "CS Society")      ← the "teamspace"
├── Space: Events          (icon, colour, own members and access)
│   ├── Table: Event calendar   (rows = events, any columns)
│   │     └── each row opens as its own page
│   ├── Page: Run of show
│   │     └── Sub-page: Volunteer briefing   (pages nest to any depth)
│   └── Table: Sponsors
├── Space: Team members
│   └── Table: Roster  (Name, Role, Year, Skills, GitHub, Joined, Active?)
├── Space: Projects
└── Tasks  (the built-in task system, which can now have custom columns and extra tables too)
```

- A **space** is a section of the workspace with its own icon, colour, description, members and access level. Spaces show in the sidebar as an expandable tree, like Notion's teamspaces.
- Inside a space, people make **pages** and **tables**. Both can be nested under pages, so a page can hold sub-pages and tables, and a table's rows open as full pages.
- The existing Pages feature becomes "pages inside spaces". The migration puts existing pages into a "General" space in the home workspace, so nothing is lost.
- Workspace roles (1.1) still apply. Spaces add their own access on top (5A.3).

### 5A.2 Creating a space

A "+" next to the "Spaces" heading in the sidebar (and `Ctrl K → New space`) opens a dialog:
- **Name** (required), **icon** (emoji or upload), **colour**, **description** (optional).
- **Access:** **Open** (everyone in the workspace can see and edit), **Closed** (everyone can see it, only space members can edit; others can ask to join) or **Private** (only invited space members can see that it exists).
- **Start with:** a gallery of space templates (5A.6), or "Blank".
- **Add members** (for Closed and Private), with a role each.

Space home page: header with cover, icon, name, description, member avatar stack, "Join" or "Leave" button, then the space's pinned items and a grid of its pages and tables with last-edited info. Space settings: rename, icon, colour, access, members and roles, archive, delete (moves everything to Trash).

### 5A.3 Space permissions

| Space role | Can do |
|---|---|
| **space owner** | Everything in the space, including access level, members and delete. The creator is owner by default. |
| **editor** | Create, edit and delete pages, tables, rows and columns. |
| **commenter** | Read and comment. |
| **viewer** | Read only. |

Workspace owners and admins can always manage every space (including Private ones, which they can see in Workspace settings → Spaces, so nothing gets orphaned). In Open spaces every workspace member is an editor; in Closed spaces non-members are viewers. A single page or table can also be shared with extra people (View / Comment / Edit), like the Phase 5 page sharing, and can be locked by its owner to stop accidental edits.

### 5A.4 Tables (databases)

A table is a flexible database: unlimited rows, unlimited columns, many column types and many views of the same data. Every row is also a page with its own content.

**Column (property) types**

| Type | Notes |
|---|---|
| Title | Always the first column, cannot be deleted; clicking the row title opens the row page |
| Text | Plain or Markdown, wraps optionally |
| Number | Formats: plain, comma separated, %, currency (₹, $, €, £), with decimals setting; can show as a bar or ring |
| Select | One option from a coloured list; options created inline by typing |
| Multi-select | Several coloured tags |
| Status | Grouped options: To do / In progress / Done groups, each with custom options |
| Date | Single date or range, optional time, follows the user's date format and timezone; optional reminder (sends a notification) |
| Person | One or more workspace members, with avatars; assigning someone notifies them |
| Checkbox | |
| URL, Email, Phone | Clickable, validated |
| Files and media | Uploads to Storage (`table-files` bucket), image thumbnails |
| Relation | Links rows to rows in another table (for example Events ↔ Members as "Attendees"), optionally two-way |
| Rollup | Calculates over a relation (count, sum, average, min, max, % checked, show unique values) |
| Formula | Safe expression language (see below) |
| Rating | 1 to 5 stars |
| Progress | 0 to 100% slider |
| Created time, Created by, Last edited time, Last edited by | Automatic, read-only |
| Unique ID | Auto-increment with optional prefix, like `EVT-12` |

**Formulas:** write a small, safe evaluator in `src/lib/formula/` (tokenizer → parser → evaluator). Never use `eval` or `new Function`. Support `prop("Name")`, `+ - * / %`, comparisons, `and/or/not`, `if()`, `concat()`, `length()`, `round()`, `min()`, `max()`, `sum()`, `now()`, `dateBetween()`, `dateAdd()`, `formatDate()`, `contains()`. Show errors inline in the column editor. Unit-test it.

**The grid (the default Table view)** should feel like a spreadsheet crossed with Notion:
- Click a cell to edit it; type to replace. Arrow keys, `Tab`, `Shift Tab`, `Enter` and `Esc` move around and in and out of edit mode.
- `+` at the end of the header adds a column: pick a type, name it, done. The column menu (click a header) has rename, change type (converting values where possible), sort ascending/descending, filter, hide, freeze up to this column, wrap text, duplicate, insert left/right, delete (with undo).
- Drag column edges to resize and headers to reorder. Widths are saved per view.
- "+ New" row at the bottom, or press `Enter` on the last row. Drag the row handle to reorder. Hovering a row shows "Open" to open it as a side peek.
- Select rows with checkboxes or `Shift`-click. A bulk bar appears: edit a column for all selected rows, duplicate, move to another table, export, delete.
- Copy and paste ranges of cells to and from Excel or Google Sheets (tab-separated text). Pasting more rows than exist creates new rows.
- Footer calculations per column: count, count empty/filled, % filled, sum, average, median, min, max, range, earliest/latest date.
- Undo and redo (`Ctrl Z` / `Ctrl Shift Z`) for the last 50 changes in the session.
- Virtualised rows and columns (`@tanstack/react-virtual`) so 10,000 rows scroll smoothly. A sticky header and a frozen title column.
- Live updates through Supabase Realtime: other people's edits show up without a refresh, and their avatar shows on the cell or row they're editing.
- Saving is optimistic, with a small "Saving… / Saved" indicator. A failed save rolls back with an error toast.

**Views** (tabs above the table; each view has its own filters, sorts, grouping, visible columns and widths; views can be personal or shared):
- **Table**: the grid above.
- **Board**: kanban grouped by any Select, Status or Person column, with drag and drop between groups.
- **Calendar**: by any Date column; drag to reschedule.
- **Timeline**: a Gantt-style chart for rows with a date range; drag to move or resize.
- **Gallery**: cards with a cover image (from a Files column or the row page's cover) and chosen fields, good for "Team members".
- **List**: a minimal list of titles with a few properties.
- **Chart**: bar, line or donut of a count or sum grouped by a column (drawn in SVG, section 3.6 style).

Filters combine with AND/OR groups (for example Status is "Upcoming" AND Date is within the next 14 days). Sorts can be stacked. Group by any Select, Status, Person, Checkbox or Date (by week or month), with collapsible groups and counts. A search box filters the view.

**Rows as pages:** opening a row shows a side peek (or full page, or centre modal, a user preference) with all its properties at the top (editable, "+ Add property"), then a page body for notes, sub-pages and comments. Row templates per table (for example "New event" pre-fills Status, Owner and a checklist in the body).

**More table features:**
- **Import** CSV or paste from Sheets into a new table, guessing column types (`papaparse`). **Export** any view to CSV.
- **Forms:** turn a table into a form (pick which columns, labels, help text, required fields). Share it with the workspace or a space, for example "Event sign-up" or "Join the society". Submissions become rows. A public "anyone with the link" form is a later option: it needs a rate-limited server action that inserts with the admin client and a CAPTCHA-free honeypot field, so note it under Decisions and only build it if Monty asks.
- **Linked views:** put a view of any table inside any page (for example the Events table filtered to "This month" on the Space home).
- **Automations (simple):** "When Status changes to X, set Y" / "When a Person is added, notify them" / "When a Date arrives, notify the Person column". Store them per table; run them in a server action after each change.
- **Duplicate** a table with or without its rows. **Move** a table or page to another space. **Lock** a table's structure so only owners can change columns.

### 5A.5 Tasks get the same power

The built-in Tasks feature stays (assignees, per-person progress, reminders, radar links keep working), but it now works like a table too:
- **Custom columns on tasks:** each workspace has a built-in "Tasks" table definition. Its built-in columns (title, status, priority, assignees, due date, progress, labels) are locked, and admins and members with permission can add any extra column of the types above (for example "Estimate (hours)", "Sprint", "Client", "Event" as a relation to the Events table). Values live in `tasks.properties` (jsonb keyed by column id).
- **All the views:** the Tasks page gets the same Table, Board, Calendar, Timeline, List and Chart views with filters, sorts and grouping, and saved views ("My open tasks", "This sprint", "Overdue").
- **Extra tables in Tasks:** a "+ New table" button on the Tasks page lets people add their own tables next to the task list (for example "Bugs", "Ideas backlog", "Meeting action items"). These are ordinary tables that live in a workspace-level "Tasks" area and show as tabs on the Tasks page.
- **Add a task from any table row** with "Convert to task", which keeps a relation back to the row.

### 5A.6 Space and table templates

Add to section 5. Each template creates a space with its pages, tables, columns, views and a few example rows (clearly marked "Example" so people can delete them):

| Template | Contains |
|---|---|
| **Team members** | Roster table (Name, Photo, Role/Position select, Year, Department, Skills multi-select, GitHub URL, Email, Phone, Joined date, Active checkbox, Projects relation); Gallery view "Faces", Table view "Directory", Board by Role |
| **Members (club membership)** | Members table (Name, Email, Membership type select, Paid checkbox, Paid on date, Amount number ₹, Year, Events attended rollup), "Join the society" form, Chart of members by year |
| **Events** | Events table (Name, Date range, Venue, Status: Idea / Planning / Confirmed / Done, Owner person, Budget, Attendees relation to Members, Attendee count rollup, Poster file, Links), Calendar and Board views, "Event sign-up" form, Run of show page template |
| **Projects** | Projects table (Status, Lead, Team, Start/End dates, Repo URL, Progress rollup from tasks), Timeline view, Project brief page template |
| **Meeting notes** | Meetings table (Date, Type select, Attendees, Action items relation to Tasks), row template with Agenda / Notes / Decisions / Action items |
| **Sponsors CRM** | Sponsors table (Company, Contact person, Email, Stage: Prospect / Contacted / Negotiating / Confirmed / Declined, Amount, Next follow-up date, Owner), Board by Stage, follow-up reminders |
| **Wiki / Docs** | Nested pages: Getting started, How we work, Tools and accounts, FAQ |
| **Content calendar** | Posts table (Platform multi-select, Publish date, Status, Owner, Caption, Assets files), Calendar view |
| **Inventory** | Items table (Item, Category, Quantity, Location, Borrowed by person, Due back date, Condition) |
| **Budget** | Expenses table (Item, Category, Amount, Date, Paid by, Receipt file, Approved checkbox), sum footer, Chart by category |
| **Attendance** | Sessions table and Attendance table (Member relation, Session relation, Present checkbox), attendance % rollup on members |
| **Hackathon** | Teams, Submissions, Judges and Schedule tables, judging form |
| **Reading list / Resources** | Resources table (Link, Type, Topic tags, Added by, Rating) |
| **Blank space** | One empty page |

Table templates (from "+ New table → Template"): the same tables on their own, plus Bug tracker, Ideas board, OKRs, Interview tracker, Habit tracker, Expense tracker.

### 5A.7 The Notion-like extras that make it feel complete

- **Sidebar tree:** "Spaces" section listing every space you can see, each expandable to its pages and tables (and their sub-pages). Hover shows "+" (add page/table inside) and "…" (rename, duplicate, move to, copy link, favourite, delete). Drag to reorder and to move items between spaces and into other pages. The tree remembers what's expanded.
- **Breadcrumbs** for nested items: `CS Society / Events / Hackathon 2027 / Volunteer briefing`, each part clickable.
- **Page features:** cover image and icon, full-width toggle, small text toggle, lock page, table of contents, backlinks ("Mentioned in"), `@` mentions of people, pages and dates, `[[` to link a page, comments on the page and on selected text, version history (keep the last 30 versions in `page_versions`, restore any), duplicate, move to, export as Markdown.
- **Block editor (upgrade):** replace the Markdown textarea with a block editor built on **Tiptap** (allowed dependency, add under Decisions): `/` slash menu (heading, to-do, bullet, numbered, toggle, quote, callout, divider, code, image, table view, linked view, page link, embed Google Docs/Sheets/Slides/Meet/YouTube/Figma links), drag handles to move blocks, `Markdown` shortcuts while typing (`#`, `-`, `[]`, `>`, `` ``` ``). Store content as Tiptap JSON plus a Markdown copy for search, export and the old renderer. Migrate existing Markdown pages on first open. Real-time co-editing is a later option; for now, warn when someone else edited since you opened the page and offer to reload.
- **Trash:** deleting a page, table, row or space moves it to Trash (`deleted_at`). Restore it within 30 days; it's purged after that (a cleanup step in the existing cron route). Workspace admins see everyone's trash for the workspace.
- **Search** (`Ctrl K`) covers spaces, pages, tables, rows and tasks, with a filter by space and type. Use Postgres full-text search (`tsvector` columns with GIN indexes).
- **Recently visited** and **Favourites** in the sidebar and command palette.
- **Share menu** on every page and table: invite people, set access, copy link, and "Publish to web" (read-only public link) as a later, opt-in feature that needs a decision from Monty.
- **Updates feed** per space: what changed this week (new rows, edited pages, completed tasks), and it feeds the workspace Activity tab and the dashboard.

---

## 5B. Home dashboard, personal workspace, nested sub-spaces and admin-only spaces

Monty asked for three more things. They change how the app is organised, so read this before building R4, R5a and R6.

### 5B.1 Two kinds of workspace

| | **Personal workspace** | **Team workspace** |
|---|---|---|
| Who has it | Every user gets exactly one, created automatically at sign-up (and by the migration for existing users). Name defaults to "{First name}'s space", renameable. | Created by anyone with "New workspace" (section 3.5). The club's existing data becomes the first one. |
| Who can see it | Only its owner. Nobody else, not workspace admins and not the site super-admin in the app UI. | Its members, by role (1.1). |
| People | Can't invite people. Single pages or tables can still be shared with specific people (View / Comment / Edit) if the owner chooses. | Invite people, assign tasks, roles, spaces with access levels. |
| Contents | Spaces, sub-spaces, pages, tables, personal tasks. | The same, plus team tasks with assignees, Radar, team dashboard. |

Store it as `workspaces.kind` (`personal`|`team`). The personal workspace appears first in the workspace switcher with a lock icon, and its spaces show in the sidebar under a "Private" heading, like Notion. The "New workspace" dialog only makes team workspaces.

### 5B.2 Nested sub-spaces (spaces inside spaces)

Spaces can contain other spaces, to any depth. These are real sub-spaces, each with its own sidebar entry, home page, icon, colour, pages, tables and tasks. They are **not** blocks on one page.

Example in a personal workspace:

```
🔒 Monty's space  (personal workspace)
├── 🏫 School                 ← space
│   ├── 📐 Maths              ← sub-space
│   │   ├── Table: Assignments
│   │   ├── Table: Exams
│   │   └── Page: Formula sheet
│   ├── 🧪 Physics            ← sub-space
│   ├── 🧬 Biology            ← sub-space
│   ├── 📚 English            ← sub-space
│   └── 💻 Computer Science   ← sub-space
├── 🎓 College
│   └── Semester 3 → (one sub-space per course)
└── 📝 Exams
```

- Add `parent_space_id` to `spaces` (self reference, `on delete cascade` into Trash). Block moving a space into its own descendant (check in the server action and in a trigger).
- **Creating:** "+ Add sub-space" on a space's "…" menu, on its home page, and in `Ctrl K`. A "Create several" option makes many at once: type one name per line ("Maths, Physics, Biology, English, Computer Science") and pick a sub-space template to apply to each one, for example "Subject" (5B.5).
- **Sidebar:** sub-spaces nest under their parent with the same expand/collapse tree as pages, indented 12px per level, with the space's colour as a small dot. Drag a space onto another to make it a sub-space, or out to the top level.
- **Space home page:** shows its sub-spaces as a grid of cards (icon, name, open tasks, next due date, progress), then its own pages and tables. The breadcrumb shows the full path: `Monty's space / School / Maths / Exams`.
- **Roll-up:** a parent space's home shows a combined view of its sub-spaces' tasks and dates (for example "School: 3 assignments due this week across 5 subjects"). Any table view can include "this space and all sub-spaces" as a scope.
- **Access:** sub-spaces inherit the parent's access by default and can be made stricter (never looser) than the parent. In team workspaces this means a sub-space of an admin-only space is also admin-only.

### 5B.3 Team workspaces: people, tasks and blocks

- Admins invite people (3.5, R4) and assign tasks to them. Members get a notification and see the task on their Home dashboard.
- Members can create spaces (if the workspace allows it: Workspace settings → Permissions → "Members can create spaces", default on), pages, tables and blocks inside any space they can edit, and add tasks where allowed.
- Every block in a page (from the block editor, 5A.7) can be edited by anyone with edit access to that page, and can be commented on by commenters.

### 5B.4 Admin-only spaces (hidden from everyone else)

Add a fourth space access level, **Admins only**:

| Access | Who can see it exists | Who can edit |
|---|---|---|
| Open | Every workspace member | Every workspace member |
| Closed | Every workspace member | Space members only |
| Private | Invited space members only | Space editors |
| **Admins only** | **Only workspace owner and admins** | Workspace owner and admins |

- An Admins only space (and all its sub-spaces, pages, tables, rows, files and tasks) is **completely invisible** to other members: not in their sidebar, Home dashboard, search, `Ctrl K`, notifications, activity feeds, dashboard numbers, links (opening a direct URL gives the normal 404) or Realtime events.
- This must be enforced by RLS, not only by hiding things in the UI: `can_view_space()` returns false for non-admins, and every child table's policy goes through it. Tasks inside an admin-only space are not assignable to non-admins (block it in the action and with a trigger).
- When a space is switched to Admins only, show a confirmation listing what non-admins will lose access to. When an admin is demoted, they lose access immediately.
- Show a small shield icon and "Admins only" badge on these spaces so admins always know what's hidden.
- In the "Create space" dialog, the Admins only option is shown only to workspace admins.

### 5B.5 Personal templates

Add to section 5A.6, available when creating a space or sub-space in a personal workspace:

| Template | Contains |
|---|---|
| **School** | A parent space with one sub-space per subject (asks for subject names), a Timetable table (Day, Period, Subject relation, Room, Teacher), a combined Exams calendar view across subjects |
| **Subject** (used for each subject) | Assignments table (Title, Due date, Status, Priority, Grade, Files), Exams table (Exam, Date, Syllabus/Topics, Prep progress, Score), Notes pages, Resources table (Link, Type) |
| **College / Semester** | Courses as sub-spaces, credits and grades table with a GPA formula, attendance per course, deadlines calendar |
| **Exam prep** | Exams table with a countdown formula ("12 days left"), topics checklist per exam, a revision plan calendar, past papers table |
| **Personal goals** | Goals table (Area, Target, Deadline, Progress), habit tracker, weekly review page template |
| **Job / internship hunt** | Applications table (Company, Role, Stage board, Applied on, Follow-up date, Link) |
| **Side projects** | Projects table, ideas board, launch checklist |
| **Reading and courses** | Books and courses table with progress and rating |
| **Health and fitness** | Workouts log, sleep and water tracker table with a weekly chart |
| **Money** | Expenses and budget tables with a monthly chart |

### 5B.6 Home dashboard `/home` (everyone's landing page after sign-in)

This replaces "My day" as the default home (keep `/my-day` as a redirect to `/home`). It brings together **everything for you, from all your workspaces (personal and team)**, so you never have to open each workspace to know what's on today.

Layout (desktop is a 12-column grid; on mobile the cards stack in this order):

1. **Greeting header:** "Good morning, Monty" (by the user's timezone), today's full date ("Monday, 21 December 2026"), a live clock in the user's time format, and a one-line summary: "You have 4 tasks due today, 1 overdue and an exam in 3 days."
2. **Today's motivation:** a short quote that changes daily (the same quote for everyone on a given day). Keep a list of about 150 short, public-domain or properly attributed quotes in `src/lib/quotes.ts` with the author; no API. Buttons: "Another one" and "Save" (saved quotes go into a personal "Quotes" table). Users can add their own quotes, choose categories (study, work, focus, calm) or turn the card off in Settings. On some days, swap the quote for a helpful tip about the app.
3. **Today's tasks, from all workspaces:** grouped Overdue / Due today / No date but in progress, each row with a workspace and space chip (icon + colour), priority, and a checkbox or quick-progress control that updates the real task. Assigned by someone else shows "from Alex". Filter chips: All, Personal, each team workspace. "Plan my day": drag tasks from "Upcoming" into "Today" to set today's focus list (stored as `user_day_plans`).
4. **Day progress ring:** "3 of 7 done today", animated, with a small celebration when you reach 100%.
5. **This week strip:** 7 days with dots for tasks and events per day; click a day to see its items. Pull dates from tasks and from any table date column the user marks "Show on Home" (for example exam dates, event dates, assignment due dates).
6. **Countdowns:** the next 3 important dates (exams, events, deadlines) as big countdown cards: "Physics exam · 3 days".
7. **Focus timer** (3.8) and **today's check-in** (keep the Phase 4 fields).
8. **Your workspaces:** cards for the personal workspace and each team workspace, with unread notifications, tasks assigned to you and a "Jump in" button.
9. **Recently visited** pages, tables and spaces (last 8), and **Favourites**.
10. **Streaks and stats:** check-in streak, focus minutes this week vs last, tasks completed this week, a 12-week activity heatmap.
11. **Quick capture:** a text box ("Add a task or note… press Enter") that drops it into the personal workspace's Inbox list, with natural dates ("tomorrow", "fri 5pm") parsed with a small parser in `src/lib/parse-date.ts` (no extra dependency, unit-tested).

Personalise: "Customise home" lets users show, hide and reorder these cards (drag and drop), saved in `user_preferences.home_layout`. Use the motion system: cards stagger in, numbers count up, the ring fills.

Only data the user can see under RLS appears here, so admin-only spaces never leak onto a member's Home.

---

## 6. Settings centre `/settings`

A two-column settings layout (left nav, right content) like Linear/GitHub. Every change saves instantly with a quiet "Saved" toast (except destructive ones, which confirm). Personal settings go in a new `user_preferences` table (one row per user).

**Account and profile**
- Profile: avatar (Google photo by default, or upload to a `avatars` bucket), full name, headline/bio, pronouns (optional free text), GitHub username, website, location.
- Account: email (read-only from Google), connected Google account, "Sign out of all devices" (`signOut({ scope: "global" })`), download my data (JSON of profile, check-ins, my pages, my task updates), delete account (confirm by typing your email; explain what happens to owned workspaces: they must be transferred first).

**Preferences**
- Appearance: theme (Light / Dark / System, with small previews), accent colour, density (Comfortable / Compact), font size (Small / Default / Large; scales the root size), reduce motion (System / On / Off), celebrations on/off, sidebar collapsed by default.
- Region: timezone (keep the existing picker and "Use browser timezone"), week starts on (Monday/Sunday), date format (e.g. 21 Dec 2026 / Dec 21, 2026 / 2026-12-21), 12h/24h time.
- Default home: Home dashboard (default) or last workspace. "Customise home" cards and quote settings (5B.6).
- Focus timer: focus length, short break, long break, sessions before long break, sound on/off, auto-start breaks.
- Keyboard shortcuts: list of all shortcuts (read-only for now), and a toggle to turn single-key shortcuts off.

**Notifications** (keep Phase 8 page, merged in here): channels (in-app, email, push) per event type: assigned to me, mentioned, comment on my task, due soon, overdue, invite, weekly summary; daily digest time; "Pause all for 1h / until tomorrow / 1 week"; push device list with remove; test buttons.

**Workspace settings** `/w/[slug]/settings` (admins; members see read-only General plus Leave)
- General: name, slug (warn that old links break), icon, colour, cover, description, category, website.
- Members: table with role select, remove; pending invites with resend/revoke; invite link (copy, regenerate, set role for link joiners, expiry 1/7/30 days/never).
- Permissions: members can create tasks, viewers can comment, who can invite (admins / everyone), auto-join on sign-up (only meaningful for the home workspace).
- Labels: add, rename, recolour, delete.
- Templates: "Add from template".
- Integrations: GitHub repos for Radar (move the repo form here).
- Danger zone: archive workspace, transfer ownership, delete workspace (type the name; owner only).

Apply theme, accent, density, font size and reduced motion on `<html>` from the server where possible (read preferences in the root layout and set `data-*` attributes) so there is no flash; `next-themes` handles the theme itself. Signed-out pages follow the system theme.

---

## 7. Database: `supabase/migrations/0004_workspaces.sql`

Write **one** migration with everything this redesign needs, so Monty pastes SQL only once. Read the existing migrations first and follow their style (helpers with `security definer set search_path = ''`, `(select auth.uid())` in policies, grants to `authenticated`, revoke from `anon`). Wrap it in `begin; ... commit;` so it applies all or nothing.

It must be **backward compatible with the code currently live on `main`** until the redesign deploys: the old site must keep working right after the SQL runs. Achieve this with the default workspace, auto-membership, and triggers that fill a missing `workspace_id` with the home workspace.

Contents:

1. **Tables**
   - `workspaces`: `id`, `slug` (unique, lowercase, 3 to 40 chars, `^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$`, reserved words blocked), `name`, `description`, `icon` (emoji text), `icon_url`, `cover_url`, `color`, `category`, `website`, `visibility` (`invite`|`link`), `members_can_create_tasks` bool default true, `viewers_can_comment` bool default false, `who_can_invite` (`admins`|`members`), `auto_join` bool default false, `is_home` bool default false (unique partial index where true), `archived_at`, `created_by`, `created_at`, `updated_at`.
   - `workspace_members`: `workspace_id`, `user_id`, `role` (`owner`|`admin`|`member`|`viewer`), `joined_at`, `last_seen_at`, PK `(workspace_id, user_id)`; a partial unique index so each workspace has exactly one owner.
   - `workspace_invites`: `id`, `workspace_id`, `code` (unique, random 22+ chars from `gen_random_bytes`), `email` (null = shareable link), `role` (not `owner`), `created_by`, `expires_at`, `max_uses`, `uses`, `revoked_at`, `created_at`.
   - `labels`: `id`, `workspace_id`, `name`, `color`, unique `(workspace_id, lower(name))`; `task_labels (task_id, label_id)`.
   - `task_checklist_items`: `id`, `task_id`, `text`, `done`, `position`, `created_by`, timestamps.
   - `task_comments`: `id`, `task_id`, `author_id`, `body` (1 to 5000 chars), `created_at`, `edited_at`.
   - `notifications`: `id`, `user_id`, `workspace_id`, `kind`, `title`, `body`, `url` (relative path only, check `url like '/%'`), `actor_id`, `read_at`, `created_at`; index on `(user_id, read_at, created_at desc)`.
   - `user_preferences`: `user_id` PK, `theme`, `accent`, `density`, `font_scale`, `reduce_motion`, `celebrations`, `sidebar_collapsed`, `week_starts_on`, `date_format`, `time_24h`, `default_home`, `last_workspace_id`, focus timer fields, `notification_matrix jsonb`, `notifications_paused_until`, `updated_at`.
   - `favorites`: `user_id`, `workspace_id`, `kind` (`task`|`page`), `item_id`, `position`, PK `(user_id, kind, item_id)`.
   - `focus_sessions`: `id`, `user_id`, `started_at`, `ended_at`, `minutes`, `task_id` (nullable).
   - Profile additions: `headline`, `bio`, `pronouns`, `website`, `location` (all nullable, length-checked).
2. **Columns on existing tables:** `workspace_id uuid references workspaces on delete cascade` on `tasks`, `pages` and `repos`; plus on `tasks`: `status` (`backlog`|`todo`|`in_progress`|`review`|`done`, default `todo`, backfilled from the assignee rows: all done → `done`, any in progress → `in_progress`, else `todo`) and `position double precision`. Add indexes on every new `workspace_id`. Change `repos` uniqueness to `(workspace_id, owner, name)`.
3. **Backfill:** create the home workspace (`is_home = true`, `auto_join = true`, owner = earliest-created admin, falling back to the earliest profile), add every profile as a member (admins as `admin`, the owner as `owner`), set `workspace_id` on all existing rows, then make the columns `not null`.
4. **Compatibility triggers:** `before insert` on `tasks`, `pages`, `repos`: if `workspace_id` is null, set it to the home workspace. Update `handle_new_user()` so new sign-ups are added as `member` to every workspace with `auto_join = true`, and get a `user_preferences` row.
5. **Helpers** (security definer, stable): `is_ws_member(ws uuid)`, `ws_role(ws uuid) returns text`, `is_ws_admin(ws uuid)` (owner or admin, or site super-admin via `is_admin()`), `can_ws_write(ws uuid)` (not viewer), and `task_ws(task uuid)` to reach a task's workspace from child tables.
6. **RPCs** (security definer, validate everything, return the created row):
   - `create_workspace(name, slug, icon, color, description, category, visibility)`: inserts the workspace and the caller as owner in one go.
   - `accept_invite(code)`: checks not expired/revoked/used up and (if `email` set) that it matches the caller's email; adds membership; increments `uses`; returns the workspace slug.
   - `transfer_ownership(ws, new_owner)` (owner only), `leave_workspace(ws)` (owner can't leave without transferring).
   - `slug_available(slug)` returns boolean.
7. **RLS rewrite:** replace the "everyone signed in can read all tasks/pages/repos" policies with workspace-scoped ones:
   - workspaces: read if member (or super-admin); update if `is_ws_admin`; delete only owner; insert only through `create_workspace`.
   - workspace_members: read if member of that workspace; insert only via RPCs or by workspace admins; update role by admins (never to/from `owner` outside `transfer_ownership`); delete by admins or self (leaving).
   - workspace_invites: admins (or members when `who_can_invite = 'members'`) read/create/revoke; nobody else reads codes.
   - tasks: read if member; insert if admin, or member when `members_can_create_tasks`; update/delete if admin or creator; assignees keep updating their own `task_assignees` row as today, now also requiring membership.
   - task_assignees, task_updates, task_links, task_checklist_items, task_comments, task_labels: scoped through `task_ws(task_id)`; comments insert requires write access (or viewer with `viewers_can_comment`); authors edit/delete their own comments; admins delete any.
   - pages: keep the Phase 5 rules (`can_view_page` / `can_edit_page`) but scope "team" visibility and admin access to the page's workspace (`is_ws_admin(workspace_id)` instead of global admin, plus super-admin).
   - repos and labels: read if member, write if workspace admin.
   - notifications, user_preferences, favorites, focus_sessions: own rows only. Notifications are inserted by triggers (security definer), not by clients.
   - Keep `daily_checkins` personal and unchanged.
8. **Notification triggers:** on new `task_assignees` row (notify the assignee unless they assigned themselves), on `task_comments` insert (notify task assignees and creator, and anyone `@mentioned`; parse mentions as `@[Name](user-uuid)` tokens and only notify uuids who are members), and on `workspace_invites` with an email matching an existing profile.
9. **Storage:** create buckets `workspace-media` and `avatars` (public read) with policies: `avatars/{uid}/...` writable by that user; `workspace-media/{workspace_id}/...` writable by that workspace's admins. If creating buckets in SQL isn't possible on their plan, tell Monty the 3 clicks to create them in **Storage → New bucket** instead.
10. **Grants and Realtime:** grant table privileges to `authenticated`, revoke from `anon`. Add `notifications` and `tasks` to the `supabase_realtime` publication so the inbox badge and board update live (subscribe in client components with the browser client; RLS applies to Realtime).

11. **Spaces and tables (section 5A)**, in the same migration so Monty still pastes SQL only once:
    - `spaces`: `id`, `workspace_id`, `name`, `icon`, `icon_url`, `cover_url`, `color`, `description`, `access` (`open`|`closed`|`private`), `position`, `created_by`, `archived_at`, `deleted_at`, timestamps.
    - `space_members`: `space_id`, `user_id`, `role` (`owner`|`editor`|`commenter`|`viewer`), PK `(space_id, user_id)`.
    - `pages` gets: `space_id` (nullable for now, backfilled), `parent_page_id` (self reference, `on delete cascade`), `parent_table_row_id` (a row's page body; nullable), `icon`, `cover_url`, `position`, `full_width`, `small_text`, `locked`, `content_json jsonb` (Tiptap), `search tsvector` (generated from title + content), `deleted_at`. Change `visibility` to also allow `space` (inherits from the space). Backfill: create a "General" space (access `open`) in the home workspace and put every existing page in it, keeping their current private/team/shared behaviour.
    - `page_versions`: `id`, `page_id`, `title`, `content`, `content_json`, `edited_by`, `created_at`; keep the newest 30 per page with a trigger.
    - `db_tables`: `id`, `workspace_id`, `space_id` (null for tables that live in the Tasks area), `parent_page_id`, `kind` (`custom`|`tasks`; one `tasks` row per workspace for the task column definitions), `name`, `icon`, `description`, `locked`, `next_row_number`, `position`, `created_by`, `deleted_at`, timestamps.
    - `db_columns`: `id`, `table_id`, `name`, `type` (the list in 5A.4, as a check constraint), `config jsonb` (options and colours, number format, relation target and two-way partner, rollup settings, formula text, ID prefix), `is_builtin`, `position`, timestamps. Unique `(table_id, lower(name))`.
    - `db_rows`: `id`, `table_id`, `values jsonb` (keyed by column id; never by name, so renames are free), `position double precision`, `row_number`, `created_by`, `updated_by`, timestamps, `deleted_at`, `search tsvector`. GIN index on `values` and on `search`.
    - `db_relations`: `from_row`, `column_id`, `to_row`, PK on all three (relations live here, not in `values`, so they stay consistent and can be queried both ways).
    - `db_views`: `id`, `table_id`, `name`, `type` (`table`|`board`|`calendar`|`timeline`|`gallery`|`list`|`chart`|`form`), `config jsonb` (filters, sorts, group by, visible columns, widths, frozen columns, card fields, form settings), `owner_id` (null = shared view), `position`.
    - `db_automations`: `id`, `table_id`, `trigger jsonb`, `action jsonb`, `enabled`, `created_by`.
    - `tasks` gets `properties jsonb not null default '{}'` for custom task columns, and each workspace gets its `kind = 'tasks'` table with the built-in columns marked `is_builtin`.
    - `comments` generalised: either add `page_id` and `row_id` to `task_comments` (rename it to `comments` with a check that exactly one target is set) or make a separate `item_comments` table. Pick one, note it under Decisions.
    - Helpers (security definer, stable): `space_role(space uuid)`, `can_view_space(space)`, `can_edit_space(space)`, `can_comment_space(space)`, `table_space(table uuid)`, and update `can_view_page` / `can_edit_page` to follow: explicit page shares → the page's space access → workspace admin → super-admin. Nested pages inherit from the space; page shares only add access, never remove it.
    - RLS: `spaces` readable if `access <> 'private'` and you're a workspace member, or you're a space member, or workspace admin. `db_tables`, `db_columns`, `db_views`, `db_rows`, `db_relations`, `db_automations` read with `can_view_space(table_space(table_id))` (Tasks-area tables: workspace members), write with `can_edit_space(...)`. Personal views (`owner_id` set) are read and written only by their owner. Changing columns on a `locked` table needs space owner or workspace admin. Exclude rows with `deleted_at` from normal reads in the app, not in RLS (Trash needs them).
    - Add `db_rows`, `db_columns` and `pages` to the Realtime publication.
    - Storage bucket `table-files` with path `table-files/{workspace_id}/{table_id}/...`, readable by members of that workspace (private bucket with signed URLs), writable by space editors.

12. **Personal workspaces, sub-spaces and admin-only spaces (section 5B):**
    - `workspaces.kind` (`personal`|`team`, default `team`) and a partial unique index so each user owns at most one `personal` workspace. `workspaces.members_can_create_spaces` bool default true.
    - Backfill: create a personal workspace for every existing profile (owner = that user, `auto_join = false`). Update `handle_new_user()` to create one for each new sign-up as well.
    - Guards: invites, `accept_invite` and adding `workspace_members` are refused for `kind = 'personal'` (only the owner is ever a member). `transfer_ownership` and `leave_workspace` are refused for personal workspaces. Deleting an account deletes its personal workspace.
    - In personal workspaces, the site super-admin gets **no** special read access in RLS (`is_admin()` doesn't apply); write the helpers so `is_ws_admin()` only counts the super-admin for team workspaces.
    - `spaces.parent_space_id` (self reference) plus a trigger that rejects cycles and rejects a child whose access is looser than its parent's. Index on `(workspace_id, parent_space_id, position)`.
    - `spaces.access` now allows `admins` as well. `can_view_space()` walks up the parent chain (a recursive CTE inside the security definer function) and returns false if any ancestor is `admins` and the caller isn't a workspace owner/admin, or any ancestor is `private` and the caller isn't a member of it. Keep it fast: also store `spaces.effective_access` and `spaces.path uuid[]`, maintained by a trigger when a space or its ancestors change, and use those in policies.
    - Tasks and table rows that live in a space get `space_id`; their policies also require `can_view_space(space_id)`. A trigger refuses assigning a task in an admins-only space to a non-admin.
    - `db_columns.config` gets a `show_on_home` boolean for date columns.
    - `user_day_plans`: `user_id`, `day date`, `task_ids uuid[]`, `row_ids uuid[]`, PK `(user_id, day)`. Own rows only.
    - `saved_quotes` is not needed (they go into a personal table), but `user_preferences` gets `home_layout jsonb`, `quote_categories text[]`, `show_quote` bool, `custom_quotes jsonb`.

After writing it, also write `supabase/tests/0004_check.sql`: a set of `select` statements Monty can run to confirm it worked (row counts per workspace, every user has a membership, no task without a workspace, every page in a space, one `tasks` table per workspace, exactly one personal workspace per user with no other members, no space whose effective access is looser than its parent's, RLS enabled on every table).

---

## 8. Phases

### Phase R0: Preflight and audit

1. Read everything listed in rules 1 and 2. Write versions (next, react, tailwind, @supabase/ssr, node) in `REDESIGN-PROGRESS.md`.
2. `git status` must be clean (commit or ask if not). Create branch `redesign`.
3. Write an **audit** in `REDESIGN-PROGRESS.md`: every route, what's on it, what's inconsistent (spacing, colours, font sizes, components duplicated), and which components each page uses. This guides the restyle.
4. Install the allowed packages you'll need, `npx shadcn@latest init`.

Done when: build passes on the branch and the audit is written.

### Phase R1: Design system foundation

1. Tokens (2.3) for light and dark and all accents, fonts via `next/font`, density and font-size variables, `scripts/check-contrast.mjs` (must pass).
2. `ThemeProvider` (`next-themes`, `attribute="class"`, `defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange`), keep `suppressHydrationWarning` on `<html>`.
3. shadcn components (2.4) mapped to tokens; the app components (2.4); `src/lib/motion.ts` and `<MotionConfig>`.
4. A hidden route `/dev/ui` (only in development, `notFound()` in production) that shows every component in every state in both themes. This is your visual test bench.

Done when: build and lint pass; `/dev/ui` renders; contrast script passes.

### Phase R2: App shell, navigation and global UI

1. New sidebar, top bar, mobile tab bar and drawer (2.5). Page transitions. `loading.tsx` skeletons matching the new layouts. Restyled `error.tsx` and `not-found.tsx` (friendly illustration, "Go home", "Try again").
2. Toasts with `sonner` (bottom-right desktop, top on mobile). Replace every old "Saved" text with toasts or inline states.
3. Command palette (`cmdk`) on `Ctrl/⌘ K`: navigate to any page, search tasks/pages/members (server action search, debounced), quick actions (New task, New page, New workspace, Switch workspace, Toggle theme, Start focus timer, Open settings). Recent items on open.
4. Keyboard shortcuts with a `?` cheat-sheet dialog: `C` new task, `G then D/T/P/M/I` go to dashboard/tasks/pages/members/inbox, `[` toggle sidebar, `/` focus search, `Esc` close, `J/K` move in lists, `X` select. Ignore shortcuts while typing in inputs.

For now the shell links to the existing routes; workspace routes come in R4. Done when: build passes and every existing page renders inside the new shell.

### Phase R3: Database (🛑 one SQL stop)

1. Write `0004_workspaces.sql` and `supabase/tests/0004_check.sql` (section 7). Re-read it once specifically hunting for: RLS recursion (use the helpers), a policy that lets a non-member read anything, the backfill order (create workspace → memberships → set columns → `not null`), and anything that would break the live `main` code.
2. Update `src/lib/types.ts` for every new table and column.
3. Write the server-side data helpers you'll need (`src/lib/workspaces.ts`: `getWorkspaceBySlug`, `requireWorkspaceMember(slug)`, `requireWorkspaceAdmin(slug)`, `getMyWorkspaces`, `getLastWorkspace`) before stopping, so the stop comes once.
4. **🛑 MONTY: apply the migration.** If the Supabase CLI is linked (see BUILD.md Phase 2), run `npx supabase db push` yourself. Otherwise tell Monty:
   1. Open https://supabase.com/dashboard → your project → **SQL Editor** → **New query**.
   2. Open `supabase/migrations/0004_workspaces.sql` in VS Code, press `Ctrl A`, `Ctrl C`, paste into the editor, click **Run**. It should say "Success. No rows returned". If there's an error, copy the whole error text back to Claude and don't run anything else.
   3. New query: paste `supabase/tests/0004_check.sql`, click **Run**, and copy the results back to Claude.
   4. Open the live site and click around for 30 seconds. It should still work exactly as before.
   5. If Storage buckets couldn't be made in SQL: **Storage → New bucket** → name `workspace-media`, tick **Public bucket**, **Save**; repeat for `avatars`.
   6. Type `done`.

Done when: Monty's check results look right (one home workspace, every user a member, zero tasks without a workspace).

### Phase R4: Workspaces

1. Move workspace-scoped routes under `src/app/(app)/w/[slug]/` with a layout that calls `requireWorkspaceMember(slug)` (404 if not a member) and remembers `last_workspace_id`. Add redirects from old routes (2.5). Every query and action now filters by `workspace_id` and checks the role.
2. `/workspaces` gallery (3.3), workspace switcher, **New workspace dialog** (3.5), workspace Overview with the **profile header** (3.4).
3. Invites: invite dialog (emails + role, sends email through the existing Nodemailer setup if configured, otherwise just shows the link), shareable link, `/join/[code]` page (shows workspace header, "Join {name}" button → `accept_invite`; signed-out users go through login and come back via `next`).
4. Workspace settings (section 6, workspace part), including members management, transfer, leave, archive, delete.

Done when: build passes; you can create a second workspace, its tasks/pages are invisible from the home workspace, invite links work, and a non-member gets a 404. Add two-account checks to "Please test".

### Phase R5: Templates

Write all templates and page templates with real content (section 5), the template step in the dialog, "Add from template" in workspace settings, "New from template" for pages. Done when: creating a workspace from each template produces exactly the listed labels, pages and tasks, with correct due dates.

### Phase R5a: Spaces

Section 5A.1 to 5A.3 and the sidebar tree from 5A.7: create/edit/delete spaces, the space dialog and home page, space members and access, nested pages with breadcrumbs, move and reorder by drag, Trash with restore. Existing pages show up in the "General" space. Done when: build passes; a Private space is invisible to a non-member (check by RLS, not just UI); a Closed space is visible but read-only to non-members; moving a page moves its sub-pages too. Add the two-account checks to "Please test".

### Phase R5a+: Personal workspace, sub-spaces and admin-only spaces

Section 5B.1 to 5B.4: personal workspace in the switcher and sidebar ("Private" heading), nested sub-spaces with "Create several", drag to nest, breadcrumbs, roll-ups on parent spaces, the Admins only access level with its confirmation and badges. Done when: build passes; a user's personal workspace is invisible to everyone else (including another admin account, checked by a forged request); a member account can't see an Admins only space anywhere (sidebar, search, Home, a direct URL, Realtime) and can't be assigned a task inside it; making School → 5 subject sub-spaces with the "Create several" option works in one go. Add the two-account checks to "Please test".

### Phase R5b: Tables

Section 5A.4 and 5A.5, in this order so each step is usable: (1) table with Title, Text, Number, Select, Multi-select, Status, Date, Person, Checkbox, URL columns and the grid with keyboard editing, add/rename/delete/reorder/resize columns and rows; (2) filters, sorts, grouping, footer calculations, saved views; (3) Board, Calendar, Gallery, List views; (4) rows as pages with the side peek; (5) Relation, Rollup, Formula (with unit tests for the evaluator), Files, Rating, Progress, automatic columns, Unique ID; (6) Timeline and Chart views; (7) CSV import/export, copy-paste with Sheets, undo/redo, Realtime updates and presence; (8) forms and simple automations; (9) custom columns and views on Tasks, "+ New table" on the Tasks page, "Convert to task"; (10) space and table templates from 5A.6 with real example rows. Commit after each step.

Done when: build passes; you can create a table with 20 columns of different types and 1,000 generated rows and it scrolls smoothly (generate them with a dev-only seed script, then delete them); a change made in one browser tab appears in another within a couple of seconds; a viewer can't edit a cell (RLS rejects a forged request); deleting a column can be undone.

### Phase R5c: Block editor and page extras

The Tiptap editor with slash menu and embeds, page versions, backlinks, `@` mentions, `[[` page links, comments on pages and rows, full-text search across spaces, pages, rows and tasks in `Ctrl K`. Migrate Markdown pages on first open without losing content (keep the Markdown column as a backup). Done when: build passes and every old page still opens and reads the same.

### Phase R6: Restyle and upgrade every screen

Build the **Home dashboard** (5B.6) first, since it's where everyone lands, and add the personal templates from 5B.5 to the template gallery. Then do every fix in section 3.0, then work page by page through the rest of section 3 (dashboard, tasks list/board/calendar and task sheet with subtasks/comments/labels, my day with focus timer, pages, members, radar, admin). Use optimistic updates (`useOptimistic`) for progress, status changes, board moves, checklist ticks and comments, with rollback and an error toast on failure. Wire notifications: `/inbox` page (All / Unread / Mentions, mark read, mark all read, grouped by day) and the bell popover with a live badge (Realtime).

Done when: every page in the audit is on the new components, nothing uses old styles, build passes, and no page has a hydration warning.

### Phase R7: Settings centre

Everything in section 6 (personal side), `user_preferences` read in the root layout for flash-free theme/accent/density/font size, data export, sign out everywhere, notification matrix (extend the Phase 8 cron route to respect it and the pause setting). Done when: every setting persists across reloads and devices, and changing theme/accent/density applies instantly without a reload.

### Phase R8: Onboarding and empty states

1. First sign-in: a short welcome (3 slides max: name and photo check, pick theme, create or join a workspace). Skippable, shown once (flag in preferences).
2. "Getting started" checklist on a new workspace's Overview (invite a teammate, create a task, write a page, try the board, set your reminder time); ticks itself from real data; dismissible.
3. Review every empty state (rule 2.2).

### Phase R9: Landing and sign-in

Build 3.1 and 3.2. Add proper metadata: title template `%s · Team Workspace`, description, Open Graph image generated with `next/og` (`opengraph-image.tsx`) in the brand style, favicon and app icons (SVG + PNG sizes), `manifest.webmanifest` theme colours for light and dark.

### Phase R10: Polish, quality gate and launch (🛑)

1. **Motion pass:** walk through section 4 and make sure each item exists and respects reduced motion.
2. **Accessibility pass:** keyboard-only run of every flow (create workspace, board drag has keyboard alternative via dnd-kit sensors and a "Move to…" menu), labels on all inputs, `aria-live` for toasts and save states, dialogs trap focus and return it, colour is never the only signal.
3. **Performance pass:** server components by default, `"use client"` only where needed, lazy-load heavy client bits (calendar, confetti, command palette, emoji picker) with `next/dynamic`, `next/image` for uploads, no layout shift. Target Lighthouse 90+ on Performance, Accessibility, Best Practices on `/` and `/login` (Monty can run it; list under "Please look at").
4. **Regression pass:** re-check BUILD.md section 6 security checklist plus the new tables. Confirm reminders cron, radar, sharing and check-ins still work.
5. Update `README.md` (new features, screenshots placeholders, migration order now includes 0004) and `CHANGELOG.md` ("v2.0").
6. **🛑 MONTY: check the preview, then go live.**
   1. Supabase → **Authentication → URL Configuration → Redirect URLs** → **Add URL**: `https://team-workspace-*.vercel.app/**` (so Google sign-in works on preview links). **Save**.
   2. Open https://vercel.com → your project → **Deployments** → the newest one from the `redesign` branch → **Visit**. Sign in and go through the "Please look at" and "Please test" lists in `REDESIGN-PROGRESS.md`. Tell Claude anything that looks off; Claude fixes it and pushes again.
   3. When you're happy, type `ship it`. Claude then runs `git checkout main`, `git merge --no-ff redesign`, `npm run build`, and `git push`. Vercel deploys it to https://team-workspace-steel.vercel.app in about a minute.
   4. Open the live site, sign in, and confirm it works. Type `done`.

Done when: Monty confirms the live site. Tick everything in `REDESIGN-PROGRESS.md`.

---

## 9. `REDESIGN-PROGRESS.md` template

```markdown
# Redesign progress

## Phases
- [ ] R0 Preflight + audit
- [ ] R1 Design system
- [ ] R2 App shell, command palette, shortcuts
- [ ] R3 Database                       (🛑 Monty: run 0004 SQL + check)
- [ ] R4 Workspaces + invites
- [ ] R5 Templates
- [ ] R5a Spaces (Notion-style sidebar tree, nested pages, trash)
- [ ] R5a+ Personal workspace, sub-spaces, admin-only spaces
- [ ] R5b Tables (any rows/columns, column types, views, forms, tasks custom columns)
- [ ] R5c Block editor + page extras
- [ ] R6 Restyle every screen + inbox
- [ ] R7 Settings centre
- [ ] R8 Onboarding + empty states
- [ ] R9 Landing + sign-in
- [ ] R10 Polish + launch               (🛑 Monty: preview check, "ship it")

## Versions

## Audit

## Decisions

## Please look at (visual checks in a real browser, both themes, phone and desktop)
- [ ] ...

## Please test (needs a second Google account)
- [ ] ...

## Notes
```
