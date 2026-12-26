"use client";

import { Avatar } from "@/components/avatar";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { btnQuiet } from "@/components/ui";
import type { Profile } from "@/lib/types";
import { useFormAction } from "@/lib/use-form-action";
import { updateMember } from "./actions";

const field = "h-8 rounded-lg border border-line bg-surface px-3 text-sm";

export function MemberRow({ p }: { p: Profile }) {
  const { state, form } = useFormAction(updateMember);
  return (
    <form {...form} className="flex flex-wrap items-center gap-3 p-4">
      <input type="hidden" name="id" value={p.id} />
      <div className="flex min-w-48 flex-1 items-center gap-3">
        <Avatar name={p.full_name} url={p.avatar_url} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{p.full_name || "Unnamed"}</p>
          <p className="truncate text-xs text-ink-3">{p.email}</p>
        </div>
      </div>
      <select name="role" defaultValue={p.role} aria-label="Role" className={field}>
        <option value="member">member</option>
        <option value="admin">admin</option>
      </select>
      <input name="club_position" defaultValue={p.club_position ?? ""} placeholder="Club position" aria-label="Club position" maxLength={80} className={`${field} w-44`} />
      <input type="date" name="joined_on" defaultValue={p.joined_on} aria-label="Join date" required className={field} />
      <SubmitButton className={btnQuiet}>Save</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
