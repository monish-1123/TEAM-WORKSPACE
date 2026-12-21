import { Suspense } from "react";
import { redirect } from "next/navigation";
import { GoogleButton } from "@/components/google-button";
import { TaskPreview } from "@/components/task-preview";
import { getCurrentUser } from "@/lib/auth";

async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/dashboard");
  return null;
}

export default function Home() {
  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-12 md:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
      <Suspense><RedirectIfSignedIn /></Suspense>
      <div className="rise">
        <p className="font-mono text-sm text-ink-3">Team Workspace</p>
        <h1 className="mt-4 text-4xl font-medium leading-[1.1] tracking-tight sm:text-5xl">
          Know who is doing what, and how far along it is
        </h1>
        <p className="mt-5 max-w-md text-base text-ink-2">
          Admins assign tasks. Members update their own progress, plan the day and keep notes.
          Everyone sees how the society is doing.
        </p>
        <div className="mt-8"><GoogleButton /></div>
      </div>
      <div className="rise [animation-delay:80ms]"><TaskPreview /></div>
    </main>
  );
}
