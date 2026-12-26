import type { Status } from "@/lib/types";

const map: Record<Status, { label: string; dot: string; pill: string }> = {
  todo: { label: "To do", dot: "bg-dot-grey", pill: "bg-tag-grey text-tag-grey-fg" },
  in_progress: { label: "In progress", dot: "bg-dot-blue", pill: "bg-tag-blue text-tag-blue-fg" },
  blocked: { label: "Blocked", dot: "bg-dot-red", pill: "bg-tag-red text-tag-red-fg" },
  done: { label: "Done", dot: "bg-dot-green", pill: "bg-tag-green text-tag-green-fg" },
};

export function StatusBadge({ status }: { status: Status }) {
  const s = map[status];
  return (
    <span className={`inline-flex h-5 items-center gap-1.5 rounded-sm px-1.5 text-xs ${s.pill}`}>
      <span className={`size-2 rounded-full ${s.dot}`} aria-hidden /> {s.label}
    </span>
  );
}
