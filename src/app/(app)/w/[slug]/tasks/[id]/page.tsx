import Link from "next/link";
import { notFound } from "next/navigation";
import { format, formatDistanceToNow } from "date-fns";
import { ExternalLink, Folder, Pencil, Repeat, Video } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Markdown } from "@/components/markdown";
import { PriorityBadge } from "@/components/priority-badge";
import { ProgressBar } from "@/components/progress-bar";
import { ProgressEditor } from "@/components/progress-editor";
import { StarButton } from "@/components/star-button";
import { StatusBadge } from "@/components/status-badge";
import { btnPrimary, btnQuiet, card } from "@/components/ui";
import { hasRole, requireWs } from "@/lib/workspaces";
import { daysUntil } from "@/lib/dates";
import { LINK_ICONS, LINK_LABELS } from "@/lib/links";
import { REPEATS } from "@/lib/repeat";
import { createClient } from "@/lib/supabase/server";
import type { Profile, TaskAssignee, TaskLink, TaskOverview, TaskUpdate } from "@/lib/types";
import { AddLinkForm, RemoveLinkButton } from "../link-forms";
import { Checklist, Comments, type ChecklistItem, type Comment } from "./checklist-comments";

export const metadata = { title: "Task" };

type Person = Pick<Profile, "id" | "full_name" | "avatar_url">;

export default async function TaskPage({ params }: PageProps<"/w/[slug]/tasks/[id]">) {
  const { id, slug } = await params;
  const { user, profile, workspace, role } = await requireWs(slug);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [t, a, l, u, p, star, list, talk, place, mem] = await Promise.all([
    supabase.from("task_overview").select("*").eq("id", id).maybeSingle(),
    supabase.from("task_assignees").select("*").eq("task_id", id).order("user_id"),
    supabase.from("task_links").select("*").eq("task_id", id).order("created_at"),
    supabase.from("task_updates").select("*").eq("task_id", id).order("created_at", { ascending: false }).limit(30),
    supabase.from("profiles").select("id, full_name, avatar_url"),
    supabase.from("favorites").select("item_id").eq("user_id", user.id).eq("kind", "task").eq("item_id", id).maybeSingle(),
    supabase.from("task_checklist_items").select("id, text, done").eq("task_id", id).order("created_at"),
    supabase.from("comments").select("id, body, author_id, created_at, profiles(full_name, avatar_url)").eq("task_id", id).order("created_at"),
    supabase.from("tasks").select("spaces(id, name, effective_access, space_members(user_id))").eq("id", id).maybeSingle(),
    supabase.from("workspace_members").select("user_id, role").eq("workspace_id", workspace.id),
  ]);
  const space = place.data?.spaces as unknown as { id: string; name: string; effective_access: string; space_members: { user_id: string }[] } | null | undefined;
  const task = t.data as TaskOverview | null;
  if (!task || task.workspace_id !== workspace.id) notFound();
  const isAdmin = hasRole(role, "admin");
  const canEdit = isAdmin || task.created_by === user.id;
  const personal = workspace.kind === "personal";
  const assignees = (a.data ?? []) as TaskAssignee[];
  const links = (l.data ?? []) as TaskLink[];
  const updates = (u.data ?? []) as TaskUpdate[];
  const people = new Map(((p.data ?? []) as Person[]).map((x) => [x.id, x]));
  // offer only people who can open this task; the database tells nobody else, whatever is typed
  const inside = new Set([...(space?.space_members ?? []).map((m) => m.user_id), ...assignees.map((r) => r.user_id), task.created_by]);
  const closed = !!space && ["private", "admins"].includes(space.effective_access);
  const mentionable = personal ? [] : (mem.data ?? []).filter((m) => m.user_id !== user.id && (!closed || inside.has(m.user_id) || hasRole(m.role as string, "admin")))
    .map((m) => ({ id: m.user_id as string, name: people.get(m.user_id)?.full_name ?? "" })).filter((m) => m.name).sort((x, y) => x.name.localeCompare(y.name));
  const name = (uid: string | null) => (uid && people.get(uid)?.full_name) || "Someone";
  const isAssignee = assignees.some((r) => r.user_id === user.id);
  const meet = links.find((k) => k.kind === "meet");
  const due = task.due_date ? daysUntil(task.due_date, profile.timezone) : null;
  const finished = task.assignee_count > 0 && task.done_count === task.assignee_count;
  const dueTone = finished || due === null ? "text-ink-2" : due < 0 ? "text-bad" : due <= 2 ? "text-warn" : "text-ink-2";

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="page-title">{task.title}</h1>
          <div className="flex gap-2">
            <StarButton kind="task" id={id} starred={!!star.data} />
            {meet && <a href={meet.url} target="_blank" rel="noopener noreferrer" className={btnPrimary}><Video className="size-4" strokeWidth={1.5} /> Join Meet</a>}
            {canEdit && <Link href={`/w/${slug}/tasks/${id}/edit`} className={btnQuiet}><Pencil className="size-4" strokeWidth={1.5} /> Edit</Link>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <PriorityBadge priority={task.priority} />
          {task.due_date && <span className={`font-mono text-xs ${dueTone}`}>due {format(new Date(task.due_date + "T00:00:00"), "d MMM yyyy")}</span>}
          {task.repeat && <span className="inline-flex items-center gap-1 text-xs text-ink-2"><Repeat className="size-3.5" strokeWidth={1.5} aria-hidden />{REPEATS[task.repeat]}</span>}
          {space && <Link href={`/w/${slug}/s/${space.id}`} className="inline-flex items-center gap-1 text-xs text-ink-2 hover:underline"><Folder className="size-3.5" strokeWidth={1.5} aria-hidden />{space.name}</Link>}
          {task.archived && <span className="text-xs text-ink-3">archived</span>}
        </div>
        <ProgressBar value={task.overall_progress} parts={assignees.map((r) => ({ name: name(r.user_id), progress: r.progress }))} />
      </header>

      {task.description && <section className={`${card} p-5`}><Markdown>{task.description}</Markdown></section>}

      <Checklist taskId={id} items={(list.data ?? []) as ChecklistItem[]} canWrite={role !== "viewer"} />

      <section className="space-y-3">
        <h2 className="text-sm font-medium">{personal ? "Progress" : "Progress by person"}</h2>
        {assignees.length === 0 ? <p className="text-sm text-ink-2">Nobody assigned yet.</p> : (
          <ul className="grid gap-3 md:grid-cols-2">
            {assignees.map((r) => {
              const mine = r.user_id === user.id;
              const who = people.get(r.user_id);
              return (
                <li key={r.user_id} className={`${card} space-y-3 p-4`}>
                  <div className="flex items-center gap-3">
                    {!personal && <>
                      <Avatar name={who?.full_name ?? "?"} url={who?.avatar_url ?? null} />
                      <Link href={`/w/${slug}/members/${r.user_id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">{who?.full_name ?? "Unknown"}{mine && " (you)"}</Link>
                    </>}
                    <StatusBadge status={r.status} />
                  </div>
                  {mine || isAdmin
                    ? <ProgressEditor taskId={id} userId={r.user_id} progress={r.progress} status={r.status} note={r.note} />
                    : <><ProgressBar value={r.progress} />{r.note && <p className="text-sm text-ink-2">{r.note}</p>}</>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Links</h2>
        {links.length > 0 && (
          <ul className={`divide-y divide-line border-y border-line`}>
            {links.map((k) => {
              const Icon = LINK_ICONS[k.kind];
              return (
                <li key={k.id} className="flex items-center gap-3 px-4 py-2.5">
                  <Icon className="size-4 shrink-0 text-ink-2" strokeWidth={1.5} aria-hidden />
                  <a href={k.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 items-center gap-2 text-sm hover:underline">
                    <span className="truncate">{k.label || LINK_LABELS[k.kind]}</span>
                    <ExternalLink className="size-3 shrink-0 text-ink-3" aria-hidden />
                  </a>
                  {(isAdmin || k.created_by === user.id) && <RemoveLinkButton id={k.id} taskId={id} />}
                </li>
              );
            })}
          </ul>
        )}
        {(isAdmin || isAssignee) && <AddLinkForm taskId={id} />}
      </section>

      <Comments taskId={id} people={mentionable} comments={(talk.data ?? []) as unknown as Comment[]} me={user.id} isAdmin={isAdmin} canComment={role !== "viewer" || workspace.viewers_can_comment} />

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Activity</h2>
        {updates.length === 0 ? <p className="text-sm text-ink-2">No updates yet.</p> : (
          <ul className={`divide-y divide-line border-y border-line`}>
            {updates.map((x) => (
              <li key={x.id} className="flex items-start justify-between gap-4 px-2 py-2 text-sm">
                <p className="min-w-0">
                  <span className="font-medium">{name(x.actor_id)}</span>
                  <span className="text-ink-2"> set {x.actor_id === x.user_id ? "their" : `${name(x.user_id)}'s`} progress to </span>
                  <span className="font-mono tabular-nums">{x.progress}%</span>
                  <span className="text-ink-2"> · {x.status?.replace("_", " ")}</span>
                  {x.note && <span className="block text-ink-2">{x.note}</span>}
                </p>
                <time className="shrink-0 font-mono text-xs text-ink-3" dateTime={x.created_at}>{formatDistanceToNow(new Date(x.created_at), { addSuffix: true })}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
