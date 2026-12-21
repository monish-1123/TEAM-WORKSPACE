// Static product preview for the landing page. Plausible sample data, not real records.
const rows = [
  { t: "Hackathon landing page", who: "Aditi, Rohan", pct: 80, due: "Fri" },
  { t: "Workshop: intro to Git", who: "Karthik", pct: 55, due: "Mon" },
  { t: "Sponsor deck v2", who: "Meera, Dev", pct: 30, due: "Wed" },
  { t: "Club inventory sheet", who: "Sana", pct: 100, due: "Done" },
];

export function TaskPreview() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.04),0_24px_48px_-24px_rgb(0_0_0/0.18)]" aria-hidden>
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <span className="text-sm font-medium">Tasks</span>
        <span className="font-mono text-xs text-ink-3">4 open · 1 done</span>
      </div>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.t} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 px-5 py-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{r.t}</p>
              <p className="text-xs text-ink-3">{r.who}</p>
            </div>
            <span className="text-right font-mono text-xs tabular-nums text-ink-2">{r.due}</span>
            <div className="col-span-2 flex items-center gap-3">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-sunken">
                <div className="h-full rounded-full bg-accent" style={{ width: `${r.pct}%` }} />
              </div>
              <span className="w-9 text-right font-mono text-xs tabular-nums text-ink-2">{r.pct}%</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
