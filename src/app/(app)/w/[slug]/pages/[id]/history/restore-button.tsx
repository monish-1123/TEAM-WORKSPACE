"use client";

import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { useFormAction } from "@/lib/use-form-action";
import { restorePage } from "../../actions";

export function RestoreButton({ slug, pageId, versionId }: { slug: string; pageId: string; versionId: string }) {
  const { state, form } = useFormAction(restorePage);
  return (
    <form {...form} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="slug" value={slug} /><input type="hidden" name="page" value={pageId} /><input type="hidden" name="version" value={versionId} />
      <SubmitButton>Bring this version back</SubmitButton>
      <FormMessage state={state?.ok ? null : state} />
    </form>
  );
}
