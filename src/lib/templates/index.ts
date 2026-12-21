// Workspace templates: plain data, applied by applyTemplate() right after a workspace is created.
export type TemplateTask = { title: string; description?: string; priority: "low" | "medium" | "high" | "urgent"; dueInDays?: number; label?: string };
export type TemplatePage = { title: string; content: string; space?: string };
export type WorkspaceTemplate = {
  id: string;
  name: string;
  blurb: string;
  icon: string;
  labels: { name: string; color: string }[];
  spaces: { name: string; icon: string; color: string; access?: "open" | "closed" | "private" | "admins"; children?: string[] }[];
  pages: TemplatePage[];
  tasks: TemplateTask[];
};

export const TEMPLATES: WorkspaceTemplate[] = [
  { id: "blank", name: "Blank", blurb: "Start empty. Add things as you go.", icon: "✨", labels: [], spaces: [], pages: [], tasks: [] },
  {
    id: "society", name: "College society", blurb: "Events, outreach and a core team to run them.", icon: "🏛️",
    labels: [{ name: "Event", color: "#2563eb" }, { name: "Outreach", color: "#7c3aed" }, { name: "Finance", color: "#15803d" }, { name: "Design", color: "#be123c" }],
    spaces: [
      { name: "Events", icon: "📅", color: "#2563eb" },
      { name: "Outreach", icon: "📣", color: "#7c3aed" },
      { name: "Core team", icon: "🛡️", color: "#475569", access: "admins" },
    ],
    pages: [
      { title: "Welcome to the society", space: "Events", content: "# Welcome\n\nThis is our shared home. Tasks live under **Tasks**, plans live in pages like this one.\n\n- Check **My day** each morning\n- Update progress on your tasks\n- Put meeting notes in a page" },
      { title: "Meeting notes", content: "# Meeting notes\n\n**Date:**\n\n## Agenda\n- \n\n## Decisions\n- \n\n## Action items\n- [ ] " },
      { title: "Event checklist", space: "Events", content: "# Event checklist\n\n- [ ] Pick date and venue\n- [ ] Book the room\n- [ ] Design the poster\n- [ ] Announce on social media\n- [ ] Registration form\n- [ ] Day-of volunteers\n- [ ] Feedback form" },
    ],
    tasks: [
      { title: "Plan the first event", priority: "high", dueInDays: 14, label: "Event" },
      { title: "Design the poster", priority: "medium", dueInDays: 7, label: "Design" },
      { title: "Collect sponsor contacts", priority: "medium", dueInDays: 10, label: "Outreach" },
      { title: "Set up the budget sheet", priority: "low", dueInDays: 5, label: "Finance" },
    ],
  },
  {
    id: "project", name: "Software project", blurb: "Backlog, sprint planning and docs.", icon: "🚀",
    labels: [{ name: "Bug", color: "#be123c" }, { name: "Feature", color: "#2563eb" }, { name: "Docs", color: "#475569" }, { name: "Chore", color: "#c2410c" }],
    spaces: [{ name: "Engineering", icon: "🛠️", color: "#4f46e5", children: ["Frontend", "Backend"] }, { name: "Docs", icon: "📚", color: "#0f766e" }],
    pages: [
      { title: "Project overview", space: "Docs", content: "# Project overview\n\n## Goal\n\n## Stack\n\n## How to run it\n\n```\nnpm install\nnpm run dev\n```" },
      { title: "Sprint planning", content: "# Sprint planning\n\n## Sprint goal\n\n## Committed tasks\n- \n\n## Risks\n- " },
    ],
    tasks: [
      { title: "Set up the repository and CI", priority: "high", dueInDays: 3, label: "Chore" },
      { title: "Write the README", priority: "medium", dueInDays: 5, label: "Docs" },
      { title: "Build the first feature", priority: "high", dueInDays: 14, label: "Feature" },
      { title: "Triage open bugs", priority: "medium", dueInDays: 7, label: "Bug" },
    ],
  },
  {
    id: "class", name: "Class or study group", blurb: "One space per subject, deadlines and notes.", icon: "📚",
    labels: [{ name: "Assignment", color: "#2563eb" }, { name: "Exam", color: "#be123c" }, { name: "Reading", color: "#7c3aed" }],
    spaces: [{ name: "Subjects", icon: "📖", color: "#0f766e", children: ["Maths", "Physics", "Chemistry"] }],
    pages: [
      { title: "Syllabus and exam dates", content: "# Syllabus and exam dates\n\n| Subject | Exam date | Topics |\n|---|---|---|\n| | | |" },
      { title: "Study plan", content: "# Study plan\n\n- Mon: \n- Tue: \n- Wed: \n- Thu: \n- Fri: " },
    ],
    tasks: [
      { title: "List all upcoming deadlines", priority: "high", dueInDays: 2, label: "Assignment" },
      { title: "Share lecture notes", priority: "low", dueInDays: 7, label: "Reading" },
      { title: "Plan revision before exams", priority: "medium", dueInDays: 21, label: "Exam" },
    ],
  },
  {
    id: "event", name: "One-off event", blurb: "Run a fest or workshop from kickoff to wrap-up.", icon: "🎉",
    labels: [{ name: "Logistics", color: "#c2410c" }, { name: "Publicity", color: "#7c3aed" }, { name: "Budget", color: "#15803d" }],
    spaces: [{ name: "Planning", icon: "🗓️", color: "#2563eb" }, { name: "On the day", icon: "🎤", color: "#be123c" }],
    pages: [{ title: "Run of show", space: "On the day", content: "# Run of show\n\n| Time | What | Who |\n|---|---|---|\n| | | |" }, { title: "Budget notes", content: "# Budget notes\n\n- Income:\n- Expenses:" }],
    tasks: [
      { title: "Fix the date and venue", priority: "urgent", dueInDays: 3, label: "Logistics" },
      { title: "Open registrations", priority: "high", dueInDays: 10, label: "Publicity" },
      { title: "Approve the budget", priority: "medium", dueInDays: 7, label: "Budget" },
    ],
  },
];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
