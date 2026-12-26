import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Global link to a person: open them in a team we both belong to. RLS shows only memberships of my own workspaces.
export default async function MemberRedirect({ params }: PageProps<"/members/[id]">) {
  const { id } = await params;
  await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("workspace_members").select("workspaces!inner(slug)").eq("user_id", id).eq("workspaces.kind", "team").is("workspaces.archived_at", null).limit(1).maybeSingle();
  const slug = (data?.workspaces as unknown as { slug: string } | null)?.slug;
  if (!slug) notFound();
  redirect(`/w/${slug}/members/${id}`);
}
