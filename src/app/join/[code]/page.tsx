import { Suspense } from "react";
import { Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { JoinButton } from "./join-button";

export const metadata = { title: "Join a workspace · Team Workspace" };

async function Join({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  await requireUser(); // signed-out visitors are sent to /login and come back here
  return (
    <main className="grid min-h-screen place-items-center bg-background p-6">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-8 text-center shadow-xs">
        <span className="mx-auto grid size-12 place-items-center rounded-xl bg-tag-grey text-tag-grey-fg"><Users className="size-6" aria-hidden /></span>
        <h1 className="mt-4 text-2xl font-bold">You have been invited</h1>
        <p className="mt-1 text-sm text-muted-foreground">Join the workspace to see its tasks, pages and people.</p>
        <JoinButton code={code} />
      </div>
    </main>
  );
}

export default function JoinPage({ params }: PageProps<"/join/[code]">) {
  return <Suspense><Join params={params} /></Suspense>;
}
