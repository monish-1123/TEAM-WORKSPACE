"use client";

import { FormMessage } from "@/components/form-message";
import { FieldTick } from "@/components/field-tick";
import { flyToSidebar } from "@/components/fly";
import { StickyBar } from "@/components/sticky-bar";
import { SubmitButton } from "@/components/submit-button";
import type { ActionResult, Task } from "@/lib/types";
import { useFormAction } from "@/lib/use-form-action";

const field = "w-full rounded-lg border border-line bg-surface px-3 text-sm";

type Person = { id: string; full_name: string };
type Action = (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;

export function TaskForm({ action, slug, task, people, assigned = [], onlyMe }: {
  action: Action; slug: string; task?: Task; people: Person[]; assigned?: string[]; onlyMe?: string; // your id, in your personal space
}) {
  const { state, form } = useFormAction(action, !task);
  return (
    <form action={form.action} className="max-w-2xl space-y-5"
      onSubmit={(e) => { if (!task) { const f = e.currentTarget; flyToSidebar(f.querySelector("button[type=submit]") ?? f, String(new FormData(f).get("title") ?? ""), [`/w/${slug}/tasks`, `/w/${slug}`]); } form.onSubmit(e); }}>
      <input type="hidden" name="slug" value={slug} />
      {task && <input type="hidden" name="id" value={task.id} />}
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
        <SubmitButton>{task ? "Save changes" : "Create task"}</SubmitButton>
        <FormMessage state={state?.ok ? null : state} />
      </StickyBar>
    </form>
  );
}
