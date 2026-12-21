import { Suspense } from "react";
import { GoogleButton } from "@/components/google-button";

export const metadata = { title: "Sign in · Team Workspace" };

async function LoginForm({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/dashboard";
  const failed = typeof sp.error === "string";
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">Team Workspace</h1>
      <p className="max-w-sm text-zinc-600 dark:text-zinc-400">
        Tasks, daily plans and shared notes for your computer society.
      </p>
      {failed && (
        <p role="alert" className="text-sm text-red-600">Sign-in failed. Please try again.</p>
      )}
      <GoogleButton next={next} />
    </main>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense>
      <LoginForm searchParams={searchParams} />
    </Suspense>
  );
}
