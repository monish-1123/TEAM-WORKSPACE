import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Who has the app open, per workspace id: everyone joins one private channel for each of their teams.
 * Supabase lets only members in, see supabase/migrations/0007_online.sql. Until that has run, nobody shows as online.
 * shortcut: a member could show a teammate as online by faking their id, sign the presence on the server if that ever matters
 */
export function useOnline(me: string, workspaceIds: string[]) {
  const [online, setOnline] = useState<ReadonlyMap<string, ReadonlySet<string>>>(new Map());
  const ids = workspaceIds.join();
  useEffect(() => {
    if (!me || !ids) return;
    const supabase = createClient();
    const channels = ids.split(",").map((id) => {
      const channel = supabase.channel(`online:${id}`, { config: { private: true, presence: { key: me } } });
      return channel.on("presence", { event: "sync" }, () => setOnline((o) => new Map(o).set(id, new Set(Object.keys(channel.presenceState())))));
    });
    let left = false;
    supabase.realtime.setAuth().then(() => {
      if (!left) for (const c of channels) c.subscribe((status) => { if (status === "SUBSCRIBED") c.track({}); });
    });
    return () => { left = true; for (const c of channels) supabase.removeChannel(c); };
  }, [me, ids]);
  return online;
}
