import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getMyWorkspaces } from "@/lib/workspaces";

// Global link to a person: open them in the first workspace we both belong to.
export default async function MemberRedirect({ params }: PageProps<"/members/[id]">) {
  const { id } = await params;
  const { user } = await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const mine = await getMyWorkspaces(user.id);
  const home = mine.find((m) => m.workspace.is_home) ?? mine[0];
  if (!home) notFound();
  redirect(`/w/${home.workspace.slug}/members/${id}`);
}
