import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PERSONAL } from "@/lib/workspaces";

// Old/global link to a page: find its workspace and send the visitor there.
export default async function PageRedirect({ params, searchParams }: PageProps<"/pages/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("pages").select("workspaces(slug, kind)").eq("id", id).maybeSingle();
  const w = data?.workspaces as unknown as { slug: string; kind: string } | null;
  const slug = w?.kind === "personal" ? PERSONAL : w?.slug;
  if (!slug) notFound();
  redirect(`/w/${slug}/pages/${id}${sp.edit === "1" ? "?edit=1" : ""}`);
}
