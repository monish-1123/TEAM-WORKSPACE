import type { Status, TaskOverview } from "./types.ts";

// One response from Supabase holds 1,000 rows at most, and a repeating task leaves a finished one behind every time.
// So lists ask for what is current, and what only grows (Done, Archived) comes a page at a time.

/** What a list of tasks asks `task_overview` for: each task with the people on it. */
export const LISTED = "*, task_assignees(user_id, status, progress, note, profiles(full_name, avatar_url))";
export type ListedTask = TaskOverview & { task_assignees: { user_id: string; status: Status; progress: number; note: string; profiles: { full_name: string; avatar_url: string | null } | null }[] };

/** For `.or()`: open tasks, and finished ones that someone worked on in the last 30 days. */
export const currentTasks = () => `finished.is.false,worked_at.gte.${new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10)}`;

/** Finished tasks last, or a repeating one would bury the rest; then the soonest first, and no date after those. */
export const soonestFirst = (a: Pick<TaskOverview, "finished" | "due_date">, b: Pick<TaskOverview, "finished" | "due_date">) =>
  Number(a.finished) - Number(b.finished) || (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999");

export const facesOf = (tasks: ListedTask[]) => new Map(tasks.map((t) => [t.id, t.task_assignees.map((r) => ({ id: r.user_id, name: r.profiles?.full_name ?? "?", url: r.profiles?.avatar_url ?? null, progress: r.progress }))]));

/** Only what this person ticked or unticked, so that people a teammate added meanwhile stay on the task with their progress. */
export const assigneeChanges = (had: readonly string[], want: readonly string[]) => ({ add: want.filter((x) => !had.includes(x)), drop: had.filter((x) => !want.includes(x)) });
