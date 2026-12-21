import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Old/global link to a task: find its workspace and send the visitor there.
export default async function TaskRedirect({ params }: PageProps<"/tasks/[id]">) {
  const { id } = await params;
  await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("tasks").select("workspaces(slug)").eq("id", id).maybeSingle();
  const slug = (data?.workspaces as unknown as { slug: string } | null)?.slug;
  if (!slug) notFound();
  redirect(`/w/${slug}/tasks/${id}`);
}
