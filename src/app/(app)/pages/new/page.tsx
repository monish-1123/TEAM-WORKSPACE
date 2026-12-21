"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { createPage } from "../actions";

export default function NewPagePage() {
  const [state, action] = useActionState(createPage, null);
  return (
    <div className="max-w-md space-y-6">
      <h1 className="text-xl font-medium tracking-tight">New page</h1>
      <form action={action} className="space-y-4">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Title</span>
          <input name="title" maxLength={200} placeholder="Untitled" className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm" />
        </label>
        <div className="flex items-center gap-4">
          <SubmitButton>Create page</SubmitButton>
          <FormMessage state={state?.ok ? null : state} />
        </div>
      </form>
    </div>
  );
}
