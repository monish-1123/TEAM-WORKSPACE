import type { Status } from "@/lib/types";

// Status and progress move together, following the database trigger guard_assignee_update, so the form shows what will be saved.

/** The colour of a progress bar: orange when barely started, green when done. */
export const barColor = (progress: number) => (progress >= 100 ? "bg-success" : progress < 25 ? "bg-dot-orange" : "bg-primary");

/** The status after the slider moved to `progress`. */
export function statusFor(progress: number, status: Status): Status {
  if (progress === 100) return status === "blocked" ? status : "done";
  if (status === "done" || (status === "todo" && progress > 0)) return "in_progress";
  return status;
}

/** The progress after `status` was picked. A reopened task cannot stay at 100, or the trigger marks it done again. */
export function progressFor(status: Status, progress: number): number {
  if (status === "done") return 100;
  if (status === "todo") return 0;
  return progress === 100 ? 75 : progress;
}
