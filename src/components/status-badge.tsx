import type { Status } from "@/lib/types";

const map: Record<Status, { label: string; dot: string; text: string }> = {
  todo: { label: "To do", dot: "bg-subtle-foreground", text: "text-muted-foreground" },
  in_progress: { label: "In progress", dot: "bg-info", text: "text-info" },
  blocked: { label: "Blocked", dot: "bg-danger", text: "text-danger" },
  done: { label: "Done", dot: "bg-success", text: "text-success" },
};

export function StatusBadge({ status }: { status: Status }) {
  const s = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${s.text}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} aria-hidden /> {s.label}
    </span>
  );
}
