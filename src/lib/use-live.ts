import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const TABLES = ["tasks", "task_assignees", "task_checklist_items", "comments", "pages"];
// a refresh gives these forms fresh values, which would throw away what is being typed; the page editor looks after itself
const FORM = /\/(new|edit)$/;

/** Fetches the page again shortly after someone changes something. Supabase tells people only about rows they may read. */
export function useLive() {
  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined, waiting = false, left = false;
    const changed = () => {
      waiting = true;
      if (document.hidden || FORM.test(location.pathname)) return;
      clearTimeout(timer);
      // many changes at once make one refresh
      timer = setTimeout(() => { waiting = false; router.refresh(); }, 700);
    };
    const back = () => { if (waiting) changed(); };
    const channel = supabase.channel("live");
    for (const table of TABLES) channel.on("postgres_changes", { event: "*", schema: "public", table }, changed);
    channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, () => { window.dispatchEvent(new Event("tw-unread")); changed(); });
    supabase.realtime.setAuth().then(() => { if (!left) channel.subscribe(); });
    document.addEventListener("visibilitychange", back);
    return () => { left = true; clearTimeout(timer); document.removeEventListener("visibilitychange", back); supabase.removeChannel(channel); };
  }, [router]);
}
