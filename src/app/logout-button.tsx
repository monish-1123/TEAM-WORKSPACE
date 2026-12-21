"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LogoutButton() {
  const router = useRouter();
  const logout = async () => {
    await createClient().auth.signOut();
    router.push("/login");
  };
  return (
    <button onClick={logout} className="rounded-full border px-5 py-2">
      Log out
    </button>
  );
}
