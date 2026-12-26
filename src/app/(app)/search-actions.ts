"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getMyWorkspaces } from "@/lib/workspaces";

export type SearchHit = { kind: "task" | "page" | "member"; id: string; title: string; href: string; place?: string };

// Row-level security decides what each person can see; this only runs three small ilike queries.
export async function searchAll(q: string): Promise<SearchHit[]> {
  const { user } = await requireUser();
  const parsed = z.string().trim().min(2).max(80).safeParse(q);
  if (!parsed.success) return [];
  const like = `%${parsed.data.replace(/[\\%_]/g, "\\$&")}%`;
  const supabase = await createClient();
  const [tasks, pages, members, mine] = await Promise.all([
    supabase.from("tasks").select("id,title,workspace_id").ilike("title", like).eq("archived", false).limit(5),
    supabase.from("pages").select("id,title,workspace_id").ilike("title", like).limit(5),
    supabase.from("profiles").select("id,full_name").ilike("full_name", like).limit(5),
    getMyWorkspaces(user.id),
  ]);
  const place = new Map(mine.map((m) => [m.workspace.id, m.workspace.name]));
  return [
    ...(tasks.data ?? []).map((t) => ({ kind: "task" as const, id: t.id, title: t.title, href: `/tasks/${t.id}`, place: place.get(t.workspace_id) })),
    ...(pages.data ?? []).map((p) => ({ kind: "page" as const, id: p.id, title: p.title || "Untitled", href: `/pages/${p.id}`, place: place.get(p.workspace_id) })),
    ...(members.data ?? []).map((m) => ({ kind: "member" as const, id: m.id, title: m.full_name || "Member", href: `/members/${m.id}` })),
  ];
}
