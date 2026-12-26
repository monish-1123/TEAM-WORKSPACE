type Values = Record<string, unknown>;
export type Sort = { id: string; desc: boolean } | null;

/** Rows with `query` in any visible cell, sorted by one column. Empty cells always go last. */
export function arrangeRows<R extends { values: Values }>(rows: R[], columns: { id: string; type: string }[], query: string, sort: Sort): R[] {
  const q = query.trim().toLowerCase();
  const hits = q ? rows.filter((r) => columns.some((c) => c.type !== "checkbox" && String(r.values[c.id] ?? "").toLowerCase().includes(q))) : rows;
  const col = columns.find((c) => c.id === sort?.id);
  if (!sort || !col) return hits;
  const read = (r: R) => (col.type === "checkbox" ? Number(r.values[col.id] === true) : (r.values[col.id] ?? ""));
  return [...hits].sort((a, b) => {
    const x = read(a), y = read(b);
    if (x === "" || y === "") return Number(x === "") - Number(y === "");
    const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: "base" });
    return sort.desc ? -c : c;
  });
}
