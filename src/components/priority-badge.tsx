import type { Priority } from "@/lib/types";

const tone: Record<Priority, string> = {
  low: "text-ink-3", medium: "text-ink-2", high: "text-warn", urgent: "text-bad",
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`font-mono text-xs ${tone[priority]}`}>{priority}</span>;
}
