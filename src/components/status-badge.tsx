import type { Status } from "@/lib/types";

const map: Record<Status, { label: string; dot: string }> = {
  todo: { label: "To do", dot: "bg-ink-3" },
  in_progress: { label: "In progress", dot: "bg-accent" },
  blocked: { label: "Blocked", dot: "bg-bad" },
  done: { label: "Done", dot: "bg-accent" },
};

export function StatusBadge({ status }: { status: Status }) {
  const s = map[status];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ink-2">
      <span className={`size-1.5 rounded-full ${s.dot}`} aria-hidden /> {s.label}
    </span>
  );
}
