import type { Repeat } from "./repeat.ts";

export type Role = "admin" | "member";
export type Status = "todo" | "in_progress" | "blocked" | "done";
export type Priority = "low" | "medium" | "high" | "urgent";

export type Profile = {
  id: string;
  email: string | null;
  full_name: string;
  avatar_url: string | null;
  club_position: string | null;
  joined_on: string;
  role: Role;
  github_username: string | null;
  timezone: string;
  created_at: string;
  updated_at: string;
};

export type TaskStatus = "backlog" | "todo" | "in_progress" | "review" | "done";

export type Task = {
  id: string;
  workspace_id: string;
  space_id: string | null;
  status: TaskStatus;
  position: number;
  properties: Record<string, unknown>;
  title: string;
  description: string;
  priority: Priority;
  due_date: string | null;
  repeat: Repeat | null;
  archived: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskOverview = Task & {
  overall_progress: number;
  assignee_count: number;
  done_count: number;
  blocked_count: number;
  finished: boolean; // everyone on it is done
  worked_at: string | null; // the last change to anyone's part
};

export type TaskAssignee = {
  task_id: string;
  user_id: string;
  progress: number;
  status: Status;
  note: string;
  updated_at: string;
};

export type TaskLink = {
  id: string;
  task_id: string;
  kind: "meet" | "doc" | "sheet" | "slides" | "drive" | "github" | "other";
  url: string;
  label: string;
  created_by: string | null;
  created_at: string;
};

export type TaskUpdate = {
  id: number;
  task_id: string;
  user_id: string;
  actor_id: string | null;
  progress: number | null;
  status: Status | null;
  note: string | null;
  created_at: string;
};

export type DailyCheckin = {
  user_id: string;
  day: string;
  plan: string;
  done: string;
  blockers: string;
  focus_minutes: number;
  mood: number | null;
  created_at: string;
  updated_at: string;
};

export type Page = {
  id: string;
  title: string;
  content: string;
  content_json: unknown; // read it with unpack (page-store.ts)
  owner_id: string;
  visibility: "private" | "team" | "space";
  workspace_id: string;
  space_id: string | null;
  parent_page_id: string | null;
  icon: string;
  locked: boolean;
  created_at: string;
  updated_at: string;
};

export type PageShare = {
  page_id: string;
  user_id: string;
  can_edit: boolean;
  created_at: string;
};

/** `conflict`: someone else saved it meanwhile. `version`: what the next try should be based on. */
export type ActionResult = { ok: true } | { ok: false; error: string; conflict?: boolean; version?: string };

export type WorkspaceRole = "owner" | "admin" | "member" | "viewer";
export type WorkspaceKind = "team" | "personal";

export type Workspace = {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  icon_url: string | null;
  cover_url: string | null;
  color: string;
  category: string;
  website: string | null;
  kind: WorkspaceKind;
  visibility: "invite" | "link";
  members_can_create_tasks: boolean;
  members_can_create_spaces: boolean;
  viewers_can_comment: boolean;
  who_can_invite: "admins" | "members";
  auto_join: boolean;
  is_home: boolean;
  archived_at: string | null;
  created_by: string | null;
  created_at: string;
};

export type WorkspaceMember = {
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  joined_at: string;
  last_seen_at: string | null;
};

export type SpaceAccess = "open" | "closed" | "private" | "admins";

export type Space = {
  id: string;
  workspace_id: string;
  parent_space_id: string | null;
  name: string;
  icon: string;
  color: string;
  description: string;
  access: SpaceAccess;
  effective_access: SpaceAccess;
  position: number;
  created_by: string | null;
  archived_at: string | null;
  deleted_at: string | null;
};

export type AppNotification = {
  id: string;
  user_id: string;
  workspace_id: string | null;
  kind: string;
  title: string;
  body: string;
  url: string;
  actor_id: string | null;
  read_at: string | null;
  created_at: string;
};
