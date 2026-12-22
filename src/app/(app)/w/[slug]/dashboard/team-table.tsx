"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Avatar } from "@/components/avatar";
import type { MemberStat } from "@/lib/stats";

type Key = "name" | "open" | "done30" | "avgProgress" | "updates7" | "streak";
const cols: [Key, string][] = [["name", "Member"], ["open", "Open"], ["done30", "Done, 30 d"], ["avgProgress", "Avg progress"], ["updates7", "Updates, 7 d"], ["streak", "Streak"]];

export function TeamTable({ slug, members }: { slug: string; members: MemberStat[] }) {
  const [key, setKey] = useState<Key>("open");
  const [desc, setDesc] = useState(true);
  const sorted = [...members].sort((a, b) => {
    const x = a[key] ?? -1, y = b[key] ?? -1;
    const r = typeof x === "string" ? x.localeCompare(String(y)) : (x as number) - (y as number);
    return desc ? -r : r;
  });
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="h-[35px] border-y border-line text-left text-sm text-ink-2">
            {cols.map(([k, label]) => (
              <th key={k} scope="col" aria-sort={key === k ? (desc ? "descending" : "ascending") : "none"} className={`px-4 py-2 font-normal ${k === "name" ? "" : "text-right"}`}>
                <button onClick={() => { if (key === k) setDesc(!desc); else { setKey(k); setDesc(k !== "name"); } }} className="inline-flex items-center gap-1 hover:text-ink">
                  {label}{key === k && (desc ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {sorted.map((m) => (
            <tr key={m.id} className="h-[var(--row-h)]">
              <td className="px-2.5 py-1">
                <Link href={`/w/${slug}/members/${m.id}`} className="flex items-center gap-2 hover:underline"><Avatar name={m.name} url={m.avatar_url} size={24} />{m.name}</Link>
              </td>
              {([m.open, m.done30, `${m.avgProgress}%`, m.updates7, m.streak === null ? "-" : `${m.streak} d`] as (string | number)[]).map((v, i) => (
                <td key={i} className="px-2.5 py-1 text-right font-mono tabular-nums">{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
