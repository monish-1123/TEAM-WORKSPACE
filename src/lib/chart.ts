export type Point = { label: string; value: number };

/** Parses the body of a ```chart block: one "Label: number" per line. Other lines are ignored. */
export function parseChart(source: string): Point[] {
  return source.split("\n").flatMap((line) => {
    const m = /^\s*(.+?)\s*:\s*(-?\d+(?:\.\d+)?)\s*$/.exec(line);
    return m ? [{ label: m[1], value: Number(m[2]) }] : [];
  });
}

/** Rows counted (or `sumKey` summed) per value of `key`, in first-seen order. */
export function countBy(rows: Record<string, unknown>[], key: string, sumKey?: string): Point[] {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const v = row[key];
    const label = v === true ? "Checked" : v === false ? "Unchecked" : String(v ?? "") || "Empty";
    totals.set(label, (totals.get(label) ?? 0) + (sumKey ? Number(row[sumKey]) || 0 : 1));
  }
  return [...totals].map(([label, value]) => ({ label, value }));
}
