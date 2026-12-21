import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentProfile = {
  id: string;
  email: string | null;
  full_name: string;
  avatar_url: string | null;
  role: "admin" | "member";
  timezone: string;
};

export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  // profiles table arrives in Phase 2; until then fall back to Google metadata.
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  const meta = user.user_metadata ?? {};
  const profile: CurrentProfile = data ?? {
    id: user.id,
    email: user.email ?? null,
    full_name: meta.full_name ?? meta.name ?? user.email?.split("@")[0] ?? "",
    avatar_url: meta.avatar_url ?? meta.picture ?? null,
    role: "member",
    timezone: "UTC",
  };
  return { user, profile };
});

export async function requireUser() {
  const cur = await getCurrentUser();
  if (!cur) redirect("/login");
  return cur;
}

export async function requireAdmin() {
  const cur = await requireUser();
  if (cur.profile.role !== "admin") redirect("/dashboard");
  return cur;
}
