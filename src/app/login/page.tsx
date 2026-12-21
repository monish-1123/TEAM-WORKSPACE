import { Suspense } from "react";
import { GoogleButton } from "@/components/google-button";

export const metadata = { title: "Sign in · Team Workspace" };

async function LoginForm({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/dashboard";
  const failed = typeof sp.error === "string";
  return (
    <div className="w-full max-w-sm rise rounded-2xl border border-line bg-surface p-8 shadow-[0_24px_48px_-28px_rgb(0_0_0/0.25)]">
      <h1 className="font-display text-3xl tracking-normal">Welcome back</h1>
      <p className="mt-1 text-sm text-ink-2">Use the Google account your society knows you by.</p>
      {failed && <p role="alert" className="mt-4 text-sm text-bad">Sign-in failed. Try again.</p>}
      <div className="mt-6"><GoogleButton next={next} /></div>
    </div>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Suspense>
        <LoginForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
