import type { Priority } from "@/lib/types";

const bars: Record<Priority, number> = { low: 1, medium: 2, high: 3, urgent: 3 };
const tone: Record<Priority, string> = { low: "text-subtle-foreground", medium: "text-muted-foreground", high: "text-warning", urgent: "text-danger" };

// Three-bar signal like Linear: filled bars show priority, the word stays for screen readers.
export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${tone[priority]}`}>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
        {[0, 1, 2].map((i) => (
          <rect key={i} x={1 + i * 4.5} y={10 - i * 3.5} width="3" height={3 + i * 3.5} rx="0.75" fill="currentColor" opacity={i < bars[priority] ? 1 : 0.25} />
        ))}
      </svg>
      <span className="capitalize">{priority}</span>
    </span>
  );
}
