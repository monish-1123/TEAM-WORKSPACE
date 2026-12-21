"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { btnPrimary } from "./ui";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="currentColor" d="M21.35 11.1H12v3.2h5.35c-.5 2.4-2.5 3.8-5.35 3.8a5.9 5.9 0 1 1 0-11.8c1.5 0 2.8.55 3.8 1.45l2.3-2.3A9.1 9.1 0 0 0 12 3a9 9 0 1 0 0 18c5.2 0 8.6-3.65 8.6-8.8 0-.4-.05-.75-.1-1.1Z" />
    </svg>
  );
}

export function GoogleButton({ next = "/dashboard" }: { next?: string }) {
  const [error, setError] = useState("");
  const signIn = async () => {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) setError(error.message);
  };
  return (
    <div className="flex flex-col items-start gap-3">
      <button onClick={signIn} className={`${btnPrimary} h-11 px-5`}>
        <GoogleMark /> Continue with Google
      </button>
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
    </div>
  );
}
