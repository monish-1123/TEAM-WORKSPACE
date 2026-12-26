import type { WorkspaceRole } from "@/lib/types";

// Pure helpers safe for client components (workspaces.ts imports server-only code).

/** The slug of everyone's own personal workspace: /w/me. A team's slug has at least 3 letters, so they never clash. */
export const PERSONAL = "me";

export const ROLE_RANK: Record<WorkspaceRole, number> = { viewer: 0, member: 1, admin: 2, owner: 3 };
export const hasRole = (role: string | null | undefined, min: WorkspaceRole) =>
  !!role && role in ROLE_RANK && ROLE_RANK[role as WorkspaceRole] >= ROLE_RANK[min];
