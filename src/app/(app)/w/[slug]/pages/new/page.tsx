"use client";

import { useParams, useSearchParams } from "next/navigation";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { useFormAction } from "@/lib/use-form-action";
import { createPage } from "../actions";
import { APP_NAME } from "@/lib/names";

export default function NewPagePage() {
  const { state, form } = useFormAction(createPage, true);
  const { slug } = useParams<{ slug: string }>();
  const space = useSearchParams().get("space") ?? "";
  return (
    <div className="max-w-md space-y-6">
      <title>{`New page · ${APP_NAME}`}</title>
      <h1 className="page-title">New page</h1>
      <form {...form} className="space-y-4">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="space" value={space} />
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Title</span>
          <input name="title" maxLength={200} placeholder="Untitled" className="h-8 w-full rounded-lg border border-line bg-surface px-3 text-sm" />
        </label>
        <div className="flex items-center gap-4">
          <SubmitButton>Create page</SubmitButton>
          <FormMessage state={state?.ok ? null : state} />
        </div>
      </form>
    </div>
  );
}
