"use client";

import { useActionState, useState } from "react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { btnQuiet } from "@/components/ui";
import { updateProgress } from "@/app/(app)/w/[slug]/tasks/actions";
import type { Status } from "@/lib/types";

export function ProgressEditor({ taskId, userId, progress, status, note, compact = false }: {
  taskId: string; userId: string; progress: number; status: Status; note: string; compact?: boolean;
}) {
  const [state, action] = useActionState(updateProgress, null);
  const [value, setValue] = useState(progress);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="task_id" value={taskId} />
      <input type="hidden" name="user_id" value={userId} />
      <div className="flex items-center gap-3">
        <input type="range" name="progress" min={0} max={100} step={5} value={value} onChange={(e) => setValue(Number(e.target.value))} aria-label="Progress" className="h-1 flex-1 accent-[var(--primary)]" />
        <span className="w-10 text-right font-mono text-sm tabular-nums">{value}%</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {[0, 25, 50, 75, 100].map((n) => (
          <button key={n} type="button" onClick={() => setValue(n)} className="h-7 rounded-md border border-line px-2 font-mono text-xs text-ink-2 transition-colors hover:bg-sunken">{n}</button>
        ))}
        <select name="status" defaultValue={status} aria-label="Status" className="ml-auto h-7 rounded-lg border border-line bg-surface px-2 text-xs">
          <option value="todo">To do</option>
          <option value="in_progress">In progress</option>
          <option value="blocked">Blocked</option>
          <option value="done">Done</option>
        </select>
      </div>
      {compact
        ? <input type="hidden" name="note" value={note} />
        : <textarea name="note" defaultValue={note} maxLength={2000} rows={2} placeholder="Note" aria-label="Note" className="w-full rounded-lg border border-line bg-surface p-3 text-sm" />}
      <div className="flex items-center gap-3">
        <SubmitButton className={btnQuiet}>Save</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
