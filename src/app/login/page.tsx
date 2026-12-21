"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [error, setError] = useState("");

  const signIn = async () => {
    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${location.origin}/auth/callback` },
      });
      if (error) setError(error.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4">
      <button
        onClick={signIn}
        className="rounded-full bg-foreground px-6 py-3 text-background"
      >
        Sign in with Google
      </button>
      {error && <p className="text-red-600">{error}</p>}
    </main>
  );
}
