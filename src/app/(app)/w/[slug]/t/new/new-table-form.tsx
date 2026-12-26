"use client";

import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFormAction } from "@/lib/use-form-action";
import { createTable } from "../actions";

export function NewTableForm({ slug, space }: { slug: string; space: string }) {
  const { state, pending, form } = useFormAction(createTable, true);
  return (
    <form {...form} className="space-y-4">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="space" value={space} />
      <div className="space-y-1.5"><Label htmlFor="t-name">Name</Label><Input id="t-name" name="name" required maxLength={120} autoFocus placeholder="Sponsors" /></div>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create table"}</Button>
    </form>
  );
}
