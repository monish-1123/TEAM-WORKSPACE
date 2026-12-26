import Link from "next/link";
import { Avatar } from "./avatar";

export type Member = { slug: string; id: string; name: string; url: string | null; role: string };

const GROUPS = [["owner", "Owner"], ["admin", "Admins"], ["member", "Members"], ["viewer", "Viewers"]] as const;

/** Everyone in a team workspace by role, with a green dot on those who have the app open. */
export function MemberList({ slug, members, online }: { slug: string; members: Member[]; online?: ReadonlySet<string> }) {
  return (
    <div className="space-y-4">
      {GROUPS.map(([role, label]) => {
        const people = members.filter((m) => m.role === role);
        return people.length > 0 && (
          <section key={role} aria-label={label}>
            <h2 className="section-label px-2 pb-1">{label} <span className="tabular-nums">{people.length}</span></h2>
            <ul className="flex flex-col gap-px">
              {people.map((m) => (
                <li key={m.id}>
                  <Link href={`/w/${slug}/members/${m.id}`} className="flex h-10 items-center gap-2.5 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-selected hover:text-foreground">
                    <span className="relative shrink-0">
                      <Avatar name={m.name} url={m.url} size={28} />
                      {online?.has(m.id) && <span title="Online" className="absolute -right-1 -bottom-1 size-3.5 rounded-full border-2 border-sidebar bg-[#178045] dark:bg-[#3ecf6e]" />}
                    </span>
                    <span className="truncate">{m.name}</span>
                    {online?.has(m.id) && <span className="sr-only">, online</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
