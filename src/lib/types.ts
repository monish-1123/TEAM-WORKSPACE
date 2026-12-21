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

export type Task = {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  due_date: string | null;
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
  owner_id: string;
  visibility: "private" | "team";
  created_at: string;
  updated_at: string;
};

export type PageShare = {
  page_id: string;
  user_id: string;
  can_edit: boolean;
  created_at: string;
};

export type ActionResult = { ok: true } | { ok: false; error: string };
