import type { Status } from "./types.ts";

export const COLUMNS: [Status, string][] = [["todo", "To do"], ["in_progress", "In progress"], ["blocked", "Blocked"], ["done", "Done"]];

/** Where a shared task stands, from how each person on it is doing: one blocked person blocks it, and it is done when all are. */
export function columnOf(people: Status[]): Status {
  if (!people.length) return "todo";
  if (people.every((s) => s === "done")) return "done";
  if (people.includes("blocked")) return "blocked";
  return people.some((s) => s !== "todo") ? "in_progress" : "todo";
}
