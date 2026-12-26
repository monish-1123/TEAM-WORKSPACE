"use client";

import { FormMessage } from "@/components/form-message";
import { FieldTick } from "@/components/field-tick";
import { flyToSidebar } from "@/components/fly";
import { StickyBar } from "@/components/sticky-bar";
import { SubmitButton } from "@/components/submit-button";
import { btnQuiet } from "@/components/ui";
import { REPEATS } from "@/lib/repeat";
import type { ActionResult, Task } from "@/lib/types";
import { useFormAction } from "@/lib/use-form-action";

const field = "w-full rounded-lg border border-line bg-surface px-3 text-sm";

type Person = { id: string; full_name: string };
type Action = (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;

export function TaskForm({ action, slug, task, people, assigned = [], onlyMe, spaces = [], space }: {
  action: Action; slug: string; task?: Task; people: Person[]; assigned?: string[]; onlyMe?: string; // your id, in your personal space
  spaces?: { id: string; name: string }[]; space?: string; // the ones to pick from, and the one picked at the start
}) {
  const { state, pending, form } = useFormAction(action, !task);
  const failed = state?.ok === false ? state : null;
  const picked = task?.space_id ?? space ?? "";
  return (
    <form action={form.action} className="max-w-2xl space-y-5"
      onSubmit={(e) => { if (!task) { const f = e.currentTarget; flyToSidebar(f.querySelector("button[type=submit]") ?? f, String(new FormData(f).get("title") ?? ""), [`/w/${slug}/tasks`, `/w/${slug}`]); } form.onSubmit(e); }}>
      <input type="hidden" name="slug" value={slug} />
      {task && failed?.conflict && <button type="submit" disabled hidden />}{/* the first button is the one Enter presses, and Enter must not replace someone's work */}
      {task && <input type="hidden" name="id" value={task.id} />}
      {task && <input type="hidden" name="version" value={failed?.version ?? task.updated_at} />}
      {task && assigned.map((id) => <input key={id} type="hidden" name="had" value={id} />)}
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Title</span>
        <div className="relative"><input name="title" defaultValue={task?.title} required maxLength={200} className={`${field} h-8 pr-9`} /><FieldTick /></div>
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Description <span className="font-normal text-ink-3">(Markdown)</span></span>
        <textarea name="description" defaultValue={task?.description} rows={6} maxLength={20000} className={`${field} p-3 font-mono`} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Priority</span>
          <select name="priority" defaultValue={task?.priority ?? "medium"} className={`${field} h-8`}>
            {["low", "medium", "high", "urgent"].map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Due date</span>
          <input type="date" name="due_date" defaultValue={task?.due_date ?? ""} className={`${field} h-8`} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Repeat</span>
          <select name="repeat" defaultValue={task?.repeat ?? ""} className={`${field} h-8`}>
            <option value="">Does not repeat</option>
            {Object.entries(REPEATS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {(spaces.length > 0 || picked) && (
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Space</span>
            <select name="space_id" defaultValue={picked} className={`${field} h-8`}>
              <option value="">No space</option>
              {spaces.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              {picked && !spaces.some((s) => s.id === picked) && <option value={picked}>Its current space</option>}
            </select>
            <span className="block text-xs text-ink-3">In a space, only people who can see it and those assigned below see the task.</span>
          </label>
        )}
      </div>
      {onlyMe ? <input type="hidden" name="assignees" value={onlyMe} /> : <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Assignees</legend>
        <div className="grid gap-1 sm:grid-cols-2">
          {people.map((p) => (
            <label key={p.id} className="flex h-8 items-center gap-2 rounded-lg px-2 text-sm hover:bg-sunken">
              <input type="checkbox" name="assignees" value={p.id} defaultChecked={assigned.includes(p.id)} className="accent-[var(--primary)]" />
              <span className="truncate">{p.full_name}</span>
            </label>
          ))}
        </div>
      </fieldset>}
      {!task && (
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Links <span className="font-normal text-ink-3">(one https URL per line, optional)</span></span>
          <textarea name="links" rows={3} className={`${field} p-3 font-mono`} placeholder="https://meet.google.com/..." />
        </label>
      )}
      <StickyBar>
        {task && failed?.conflict ? (
          <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <p><span className="font-medium">Someone else changed this task while you were editing it.</span> <span className="text-ink-2">Your changes are still here, but they are not saved.</span></p>
            <a href={`/w/${slug}/tasks/${task.id}`} target="_blank" className={btnQuiet}>Look at theirs in a new tab</a>
            <button type="submit" name="force" value="1" disabled={pending} className={btnQuiet}>Save mine over theirs</button>
          </div>
        ) : <><SubmitButton>{task ? "Save changes" : "Create task"}</SubmitButton><FormMessage state={failed} /></>}
      </StickyBar>
    </form>
  );
}
