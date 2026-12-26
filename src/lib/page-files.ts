import type { SupabaseClient } from "@supabase/supabase-js";
import { UUID } from "./page-doc.ts";

const BATCH = 100; // well under the 1,000 rows Supabase returns at most: a page missing from a cut-off list would lose its files

/** Removes stored files whose page no longer exists; their folder is the page's id. Needs the admin client. Never throws. */
export async function removeOrphans(db: SupabaseClient): Promise<{ removed: number; error?: string }> {
  let removed = 0;
  try {
    const bucket = db.storage.from("page-files");
    const gone: string[] = [];
    for (let offset = 0; ; offset += BATCH) {
      const { data, error } = await bucket.list("", { limit: BATCH, offset });
      if (error) throw error;
      const ids = data.map((f) => f.name).filter((n) => UUID.test(n));
      if (ids.length) {
        const pages = await db.from("pages").select("id").in("id", ids);
        if (pages.error) throw pages.error;
        const alive = new Set(pages.data.map((p) => p.id));
        gone.push(...ids.filter((i) => !alive.has(i.toLowerCase())));
      }
      if (data.length < BATCH) break;
    }
    for (const id of gone) {
      const { data, error } = await bucket.list(id, { limit: 1000 });
      if (error) throw error;
      const r = await bucket.remove(data.map((f) => `${id}/${f.name}`));
      if (r.error) throw r.error;
      removed += r.data.length;
    }
  } catch (e) {
    return { removed, error: `files: ${(e as Error).message}` };
  }
  return { removed };
}

/** Removes files that were taken off their page over a week ago and that no page, older version, task or table mentions any more. Never throws. */
export async function removeUnused(db: SupabaseClient): Promise<{ removed: number; error?: string }> {
  try {
    const { data, error } = await db.rpc("unused_page_files");
    if (error) throw error;
    if (!data.length) return { removed: 0 };
    const r = await db.storage.from("page-files").remove(data);
    if (r.error) throw r.error;
    return { removed: r.data.length };
  } catch (e) {
    return { removed: 0, error: `unused files: ${(e as Error).message}` };
  }
}
