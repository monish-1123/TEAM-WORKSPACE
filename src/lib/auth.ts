import { cache } from "react";
import { redirect } from "next/navigation";
import type { Profile } from "@/lib/types";
import { createClient } from "@/lib/supabase/server";

/** One auth round trip per request; everything else reuses it. */
export const getAuthUser = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
});

export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const user = await getAuthUser();
  if (!user) return null;
  // profiles table arrives in Phase 2; until then fall back to Google metadata.
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  const meta = user.user_metadata ?? {};
  const profile: Profile = data ?? {
    id: user.id,
    email: user.email ?? null,
    full_name: meta.full_name ?? meta.name ?? user.email?.split("@")[0] ?? "",
    avatar_url: meta.avatar_url ?? meta.picture ?? null,
    club_position: null,
    joined_on: user.created_at.slice(0, 10),
    role: "member",
    github_username: null,
    timezone: "UTC",
    created_at: user.created_at,
    updated_at: user.created_at,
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
