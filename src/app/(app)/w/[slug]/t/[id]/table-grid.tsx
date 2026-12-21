"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2, Download } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { addColumn, addRow, deleteColumn, deleteRow, deleteTable, setCell } from "../actions";

export type Col = { id: string; name: string; type: string; config: { options?: string[] }; is_builtin: boolean };
export type Row = { id: string; values: Record<string, string | number | boolean | null>; row_number: number };

const TYPES = [["text", "Text"], ["number", "Number"], ["select", "Select"], ["date", "Date"], ["checkbox", "Checkbox"], ["url", "URL"]] as const;
const cell = "h-9 w-full bg-transparent px-2.5 text-sm outline-none focus:bg-primary-soft";

function Cell({ col, value, disabled, onSave }: { col: Col; value: Row["values"][string]; disabled: boolean; onSave: (v: string | number | boolean | null) => void }) {
  const [v, setV] = useState(value ?? "");
  if (col.type === "checkbox") return <div className="grid h-9 place-items-center"><input type="checkbox" aria-label={col.name} disabled={disabled} checked={value === true} onChange={(e) => onSave(e.target.checked)} className="size-4 accent-[var(--primary)]" /></div>;
  if (col.type === "select") return (
    <select aria-label={col.name} disabled={disabled} className={cell} value={String(value ?? "")} onChange={(e) => onSave(e.target.value || null)}>
      <option value="" />{(col.config.options ?? []).map((o) => <option key={o}>{o}</option>)}
    </select>
  );
  const type = col.type === "number" ? "number" : col.type === "date" ? "date" : "text";
  return (
    <input aria-label={col.name} type={type} disabled={disabled} className={`${cell} ${col.type === "number" ? "text-right font-mono tabular-nums" : ""}`} value={String(v)}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => { if (String(v) !== String(value ?? "")) onSave(col.type === "number" ? (v === "" ? null : Number(v)) : String(v)); }}
      onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />
  );
}

export function TableGrid({ slug, tableId, name, canEdit, canDelete, columns, rows }: { slug: string; tableId: string; name: string; canEdit: boolean; canDelete: boolean; columns: Col[]; rows: Row[] }) {
  const [, start] = useTransition();
  const [adding, setAdding] = useState(false);
  const [cname, setCname] = useState("");
  const [ctype, setCtype] = useState("text");
  const [opts, setOpts] = useState("");
  const [del, setDel] = useState(false);
  const run = (p: Promise<{ ok: boolean; error?: string }>) => start(async () => { const r = await p; if (!r.ok) toast.error(r.error ?? "Failed"); });

  const exportCsv = () => {
    const esc = (s: unknown) => `"${String(s ?? "").replace(/"/g, '""')}"`;
    const csv = [columns.map((c) => esc(c.name)).join(","), ...rows.map((r) => columns.map((c) => esc(r.values[c.id])).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `${name}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {canEdit && <Button size="sm" onClick={() => run(addRow(slug, tableId))}><Plus className="size-4" aria-hidden />New row</Button>}
        {canEdit && <Button size="sm" variant="outline" onClick={() => setAdding(!adding)}>New column</Button>}
        <Button size="sm" variant="outline" onClick={exportCsv}><Download className="size-4" aria-hidden />Export CSV</Button>
        {canEdit && canDelete && <Button size="sm" variant="ghost" className="ml-auto text-danger" onClick={() => setDel(true)}><Trash2 className="size-4" aria-hidden />Delete table</Button>}
      </div>
      {adding && (
        <form className="flex flex-wrap items-end gap-2 rounded-lg border border-border p-3" onSubmit={(e) => { e.preventDefault(); run(addColumn(slug, tableId, cname, ctype, opts.split(",").map((o) => o.trim()).filter(Boolean))); setCname(""); setOpts(""); setAdding(false); }}>
          <label className="text-sm">Name<input required value={cname} onChange={(e) => setCname(e.target.value)} maxLength={80} className="mt-1 block h-8 rounded-md border border-input bg-transparent px-2" /></label>
          <label className="text-sm">Type<select value={ctype} onChange={(e) => setCtype(e.target.value)} className="mt-1 block h-8 rounded-md border border-input bg-transparent px-2">{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          {ctype === "select" && <label className="text-sm">Options (comma separated)<input value={opts} onChange={(e) => setOpts(e.target.value)} className="mt-1 block h-8 rounded-md border border-input bg-transparent px-2" /></label>}
          <Button type="submit" size="sm">Add column</Button>
        </form>
      )}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead>
            <tr className="bg-muted/50 text-left text-xs text-muted-foreground">
              <th className="w-10 border-b border-border px-2 py-2 font-medium">#</th>
              {columns.map((c) => (
                <th key={c.id} className="min-w-40 border-b border-l border-border px-2.5 py-2 font-medium">
                  <span className="flex items-center justify-between gap-2">{c.name}
                    {canEdit && !c.is_builtin && <button aria-label={`Delete column ${c.name}`} onClick={() => run(deleteColumn(slug, c.id))} className="rounded p-0.5 hover:bg-accent hover:text-danger"><Trash2 className="size-3" aria-hidden /></button>}
                  </span>
                </th>
              ))}
              <th className="w-8 border-b border-l border-border" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={columns.length + 2} className="px-4 py-8 text-center text-muted-foreground">No rows yet.{canEdit ? " Add the first one." : ""}</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="group border-b border-border last:border-b-0">
                <td className="px-2 text-center font-mono text-xs text-muted-foreground">{r.row_number}</td>
                {columns.map((c) => <td key={c.id} className="border-l border-border p-0"><Cell col={c} value={r.values[c.id]} disabled={!canEdit} onSave={(v) => run(setCell(slug, r.id, c.id, v))} /></td>)}
                <td className="border-l border-border text-center">{canEdit && <button aria-label="Delete row" onClick={() => run(deleteRow(slug, r.id))} className="rounded p-1 text-muted-foreground opacity-0 hover:text-danger focus:opacity-100 group-hover:opacity-100"><Trash2 className="size-3.5" aria-hidden /></button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ConfirmDialog open={del} onOpenChange={setDel} title={`Delete ${name}?`} description="The table and all its rows are removed for everyone." confirmLabel="Delete table" onConfirm={async () => { const r = await deleteTable(slug, tableId); if (r && !r.ok) toast.error(r.error); }} />
    </div>
  );
}
