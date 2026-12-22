"use client";

import Link from "next/link";
import { useState } from "react";
import { format } from "date-fns";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/empty-state";
import { card } from "@/components/ui";

export type MemberCard = {
  id: string; full_name: string; avatar_url: string | null; club_position: string | null;
  role: "admin" | "member" | "viewer"; joined_on: string; active: number;
};

export function MembersGrid({ slug, members }: { slug: string; members: MemberCard[] }) {
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const shown = members.filter(
    (m) => (role === "all" || m.role === role) && m.full_name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const input = "h-9 rounded-lg border border-line bg-surface px-3 text-sm";
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search members" className={`${input} w-full max-w-xs`} />
        <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role" className={input}>
          <option value="all">All roles</option>
          <option value="admin">Admins</option>
          <option value="member">Members</option>
        </select>
      </div>
      {shown.length === 0 ? <EmptyState title="No members match" /> : (
        <ul className="stagger grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((m) => (
            <li key={m.id}>
              <Link href={`/w/${slug}/members/${m.id}`} className={`${card} flex items-center gap-3 p-4 transition-colors hover:bg-sunken`}>
                <Avatar name={m.full_name} url={m.avatar_url} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{m.full_name}</p>
                  <p className="truncate text-xs text-ink-2">{m.club_position ?? "No position yet"}</p>
                  <p className="mt-1 font-mono text-xs text-ink-3">
                    since {format(new Date(m.joined_on + "T00:00:00"), "MMM yyyy")} · {m.active} active
                  </p>
                </div>
                {m.role === "admin" && <span className="rounded-md bg-tag-grey px-2 py-0.5 text-xs text-tag-grey-fg">admin</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
