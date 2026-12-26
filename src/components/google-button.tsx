"use client";

import { Google_Sans } from "next/font/google";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const googleSans = Google_Sans({ weight: "500", subsets: ["latin"], preload: false, adjustFontFallback: false });

// Logo, colours and font follow developers.google.com/identity/branding-guidelines; Google checks them when it verifies an app.
// So on hover only the outside moves: the button lifts and an amber ring grows around it.
function GoogleMark() {
  return (
    <svg viewBox="10 10 20 20" className="size-5 shrink-0" aria-hidden>
      <path fill="#4285F4" d="M29.6 20.2273C29.6 19.5182 29.5364 18.8364 29.4182 18.1818H20V22.05H25.3818C25.15 23.3 24.4455 24.3591 23.3864 25.0682V27.5773H26.6182C28.5091 25.8364 29.6 23.2727 29.6 20.2273Z" />
      <path fill="#34A853" d="M20 30C22.7 30 24.9636 29.1045 26.6181 27.5773L23.3863 25.0682C22.4909 25.6682 21.3454 26.0227 20 26.0227C17.3954 26.0227 15.1909 24.2636 14.4045 21.9H11.0636V24.4909C12.7091 27.7591 16.0909 30 20 30Z" />
      <path fill="#FBBC04" d="M14.4045 21.9C14.2045 21.3 14.0909 20.6591 14.0909 20C14.0909 19.3409 14.2045 18.7 14.4045 18.1V15.5091H11.0636C10.3864 16.8591 10 18.3864 10 20C10 21.6136 10.3864 23.1409 11.0636 24.4909L14.4045 21.9Z" />
      <path fill="#E94235" d="M20 13.9773C21.4681 13.9773 22.7863 14.4818 23.8227 15.4727L26.6909 12.6045C24.9591 10.9909 22.6954 10 20 10C16.0909 10 12.7091 12.2409 11.0636 15.5091L14.4045 18.1C15.1909 15.7364 17.3954 13.9773 20 13.9773Z" />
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
      <button onClick={signIn} className={`${googleSans.className} inline-flex h-12 items-center gap-3 rounded-full border border-[#747775] bg-white pr-6 pl-5 text-base text-[#1f1f1f] shadow-[0_0_0_0_var(--dusk-amber),0_0_0_0_transparent] transition-[box-shadow,transform] duration-300 ease-[var(--ease-out)] hover:-translate-y-1 hover:shadow-[0_0_0_4px_var(--dusk-amber),0_16px_28px_-10px_rgb(28_23_48/0.7)] active:translate-y-0 active:scale-[0.98]`}>
        <GoogleMark /> Continue with Google
      </button>
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
    </div>
  );
}
