"use client";

import { useState } from "react";
import { BarChart } from "@/components/bar-chart";
import { countBy } from "@/lib/chart";
import type { Col, Row } from "./table-grid";

const field = "mt-1 block h-8 rounded-md border border-input bg-transparent px-2";

/** Cards grouped by a select column; the dropdown on a card moves it (works with keyboard and touch). */
export function Board({ columns, rows, canEdit, onMove }: { columns: Col[]; rows: Row[]; canEdit: boolean; onMove: (rowId: string, columnId: string, value: string | null) => void }) {
  const selects = columns.filter((c) => c.type === "select");
  const [by, setBy] = useState("");
  const col = selects.find((c) => c.id === by) ?? selects[0];
  if (!col) return <p className="text-sm text-muted-foreground">Board view groups rows by a Select column. Add one in Table view.</p>;
  const title = columns.find((c) => c.type === "title") ?? columns[0];
  const options = col.config.options ?? [];
  const groups = ["", ...options];
  const of = (r: Row) => { const v = String(r.values[col.id] ?? ""); return options.includes(v) ? v : ""; };
  return (
    <div className="space-y-3">
      {selects.length > 1 && <label className="text-sm">Group by<select value={col.id} onChange={(e) => setBy(e.target.value)} className={field}>{selects.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
      <div className="flex gap-3 overflow-x-auto pb-2">
        {groups.map((g) => {
          const cards = rows.filter((r) => of(r) === g);
          return (
            <section key={g} className="w-64 shrink-0 rounded-lg bg-sunken p-2">
              <h2 className="mb-2 flex justify-between px-1 text-sm font-medium"><span className="truncate">{g || `No ${col.name}`}</span><span className="text-muted-foreground">{cards.length}</span></h2>
              <ul className="space-y-2">
                {cards.map((r) => (
                  <li key={r.id} className="space-y-2 rounded-md border border-border bg-surface p-2 text-sm">
                    <p className="break-words">{String(r.values[title.id] ?? "") || "Untitled"}</p>
                    {canEdit && <select aria-label={`Move to (${col.name})`} value={g} onChange={(e) => onMove(r.id, col.id, e.target.value || null)} className="h-7 w-full rounded border border-input bg-transparent px-1 text-xs pointer-coarse:h-10">{groups.map((o) => <option key={o} value={o}>{o || `No ${col.name}`}</option>)}</select>}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function TableChart({ columns, rows }: { columns: Col[]; rows: Row[] }) {
  const groupable = columns.filter((c) => c.type !== "number" && c.type !== "url");
  const numbers = columns.filter((c) => c.type === "number");
  const [by, setBy] = useState("");
  const [sum, setSum] = useState("");
  const group = groupable.find((c) => c.id === by) ?? groupable.find((c) => c.type === "select") ?? groupable[0];
  const num = numbers.find((c) => c.id === sum);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 text-sm">
        <label>Group by<select value={group?.id ?? ""} onChange={(e) => setBy(e.target.value)} className={field}>{groupable.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Show<select value={num?.id ?? ""} onChange={(e) => setSum(e.target.value)} className={field}><option value="">Number of rows</option>{numbers.map((c) => <option key={c.id} value={c.id}>Sum of {c.name}</option>)}</select></label>
      </div>
      {group && <BarChart data={countBy(rows.map((r) => r.values), group.id, num?.id)} />}
    </div>
  );
}
