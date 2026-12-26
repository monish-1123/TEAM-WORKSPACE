import type { Status } from "./types.ts";

/** Everyone on it is done. */
export const finished = (t: { assignee_count: number; done_count: number }) => t.assignee_count > 0 && t.done_count === t.assignee_count;
/** For sorting: finished tasks go to the end, or a repeating one would bury the rest. */
export const openFirst = (a: Parameters<typeof finished>[0], b: Parameters<typeof finished>[0]) => Number(finished(a)) - Number(finished(b));

export const COLUMNS: [Status, string][] = [["todo", "To do"], ["in_progress", "In progress"], ["blocked", "Blocked"], ["done", "Done"]];

/** Where a shared task stands, from how each person on it is doing: one blocked person blocks it, and it is done when all are. */
export function columnOf(people: Status[]): Status {
  if (!people.length) return "todo";
  if (people.every((s) => s === "done")) return "done";
  if (people.includes("blocked")) return "blocked";
  return people.some((s) => s !== "todo") ? "in_progress" : "todo";
}
