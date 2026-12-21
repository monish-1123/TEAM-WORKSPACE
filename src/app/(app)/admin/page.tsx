import { EmptyState } from "@/components/empty-state";
import { card } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { MemberRow } from "./member-row";

export const metadata = { title: "Admin · Team Workspace" };

export default async function AdminPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("*").order("full_name");
  if (error) return <EmptyState title="Couldn't load profiles" hint={error.message} />;
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-medium tracking-tight">Admin</h1>
      <p className="text-sm text-ink-2">Roles, club positions and join dates. New sign-ups start as members.</p>
      <div className={`${card} divide-y divide-line`}>
        {(data as Profile[]).map((p) => <MemberRow key={p.id} p={p} />)}
      </div>
    </div>
  );
}
