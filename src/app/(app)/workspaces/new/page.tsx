import { PageHeader } from "@/components/page-header";
import { NewWorkspaceForm } from "./new-workspace-form";

export const metadata = { title: "New workspace · Team Workspace" };

export default function NewWorkspacePage() {
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader crumbs={[{ label: "Workspaces" }]} title="Create a workspace" description="A workspace is a home for one team, club or class. You will be its owner." />
      <NewWorkspaceForm />
    </div>
  );
}
