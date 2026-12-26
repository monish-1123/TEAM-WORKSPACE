import type { Point } from "@/lib/chart";

// Horizontal bars in plain CSS; the numbers are text, so screen readers and print get them too.
export function BarChart({ data }: { data: Point[] }) {
  if (!data.length) return <p className="text-sm text-muted-foreground">No data to chart. Use one &quot;Label: number&quot; per line.</p>;
  const max = Math.max(...data.map((d) => Math.abs(d.value)), 1);
  return (
    <ul className="space-y-1.5 rounded-lg border border-border p-3">
      {data.map((d, i) => (
        <li key={i} className="grid grid-cols-[minmax(0,8rem)_1fr_auto] items-center gap-2 text-sm">
          <span className="truncate" title={d.label}>{d.label}</span>
          <span className="h-4" aria-hidden><span className={`block h-full rounded-sm ${d.value < 0 ? "bg-danger" : "bg-primary"}`} style={{ width: `${(Math.abs(d.value) / max) * 100}%` }} /></span>
          <span className="text-right font-mono text-xs tabular-nums">{Number(d.value.toFixed(2))}</span>
        </li>
      ))}
    </ul>
  );
}
