import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { GoogleButton } from "@/components/google-button";
import { getCurrentUser } from "@/lib/auth";

async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/dashboard");
  return null;
}

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 p-6 text-center">
      <Suspense><RedirectIfSignedIn /></Suspense>
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">Team Workspace</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          A free workspace for your college computer society.
        </p>
      </div>
      <ul className="space-y-2 text-left">
        {["Tasks with per-person progress", "A daily plan and check-in", "Private, shareable notes"].map((t) => (
          <li key={t} className="flex items-center gap-2">
            <Check className="size-4 text-indigo-600" aria-hidden /> {t}
          </li>
        ))}
      </ul>
      <GoogleButton />
    </main>
  );
}
