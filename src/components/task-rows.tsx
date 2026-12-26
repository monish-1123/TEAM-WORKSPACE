import Link from "next/link";
import { format } from "date-fns";
import { Repeat } from "lucide-react";
import { daysUntil } from "@/lib/dates";
import { REPEATS } from "@/lib/repeat";
import { finished } from "@/lib/task-column";
import type { TaskOverview } from "@/lib/types";
import { Avatar } from "./avatar";
import { PriorityBadge } from "./priority-badge";
import { ProgressBar } from "./progress-bar";

export type Face = { id: string; name: string; url: string | null; progress: number };

/** Tasks as rows of a list; `faces` are the people on each task, `spaces` the names of their spaces. */
export function TaskRows({ slug, tasks, tz, faces, spaces }: { slug: string; tasks: TaskOverview[]; tz: string; faces?: Map<string, Face[]>; spaces?: Map<string, string> }) {
  return tasks.map((x) => {
    const due = x.due_date ? daysUntil(x.due_date, tz) : null;
    const tone = finished(x) || due === null ? "text-ink-2" : due < 0 ? "text-bad" : due <= 2 ? "text-warn" : "text-ink-2";
    const space = x.space_id && spaces?.get(x.space_id);
    return (
      <li key={x.id}>
        <Link href={`/w/${slug}/tasks/${x.id}`} className="grid gap-x-6 gap-y-1.5 px-2.5 py-2.5 transition-colors hover:bg-sunken sm:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{x.title}</p>
            <div className="mt-1 flex items-center gap-3">
              <PriorityBadge priority={x.priority} />
              {x.due_date && <span className={`font-mono text-xs ${tone}`}>{format(new Date(x.due_date + "T00:00:00"), "d MMM")}</span>}
              {x.repeat && <Repeat className="size-3.5 text-ink-3" role="img" aria-label={REPEATS[x.repeat]} />}
              {space && <span className="truncate text-xs text-ink-2">{space}</span>}
            </div>
          </div>
          <div className="flex -space-x-1.5 sm:justify-end">
            {(faces?.get(x.id) ?? []).slice(0, 5).map((p) => <span key={p.id} className="rounded-full ring-2 ring-surface"><Avatar name={p.name} url={p.url} size={24} /></span>)}
          </div>
          <div className="sm:col-span-2"><ProgressBar value={x.overall_progress} parts={faces?.get(x.id)} /></div>
        </Link>
      </li>
    );
  });
}
