"use client";

import { Frown, Laugh, Meh, Smile, SmilePlus } from "lucide-react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { DailyCheckin } from "@/lib/types";
import { useFormAction } from "@/lib/use-form-action";
import { saveCheckin } from "./actions";

const moods = [[Frown, "text-danger"], [Meh, "text-dot-orange"], [Smile, "text-dot-grey"], [SmilePlus, "text-dot-blue"], [Laugh, "text-dot-green"]] as const;
const area = "w-full rounded-lg border border-line bg-surface p-3 text-sm";

export function CheckinForm({ checkin }: { checkin: DailyCheckin | null }) {
  const { state, form } = useFormAction(saveCheckin);
  return (
    <form {...form} className="space-y-4">
      {([["plan", "Plan"], ["done", "Done"], ["blockers", "Blockers"]] as const).map(([k, label]) => (
        <label key={k} className="block space-y-1.5">
          <span className="text-sm font-medium">{label}</span>
          <textarea name={k} defaultValue={checkin?.[k] ?? ""} rows={2} maxLength={5000} className={area} />
        </label>
      ))}
      <div className="flex flex-wrap items-end gap-6">
        <label className="space-y-1.5">
          <span className="block text-sm font-medium">Focus minutes</span>
          <input type="number" name="focus_minutes" min={0} max={1440} defaultValue={checkin?.focus_minutes ?? 0} className="h-8 w-28 rounded-lg border border-line bg-surface px-3 font-mono text-sm tabular-nums" />
        </label>
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium">Mood</legend>
          <div className="flex gap-1">
            <input type="radio" name="mood" value="" defaultChecked={!checkin?.mood} className="sr-only" aria-label="No mood" />
            {moods.map(([Icon, tint], i) => (
              <label key={i} className="cursor-pointer">
                <input type="radio" name="mood" value={i + 1} defaultChecked={checkin?.mood === i + 1} className="peer sr-only" aria-label={`Mood ${i + 1} of 5`} />
                <span className={`grid size-9 place-items-center rounded-lg transition-colors hover:bg-sunken peer-checked:bg-primary-soft peer-focus-visible:outline-2 peer-focus-visible:outline-primary ${tint}`}>
                  <Icon className="size-5" strokeWidth={1.5} />
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="flex items-center gap-4">
        <SubmitButton>{checkin ? "Update check-in" : "Save check-in"}</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
