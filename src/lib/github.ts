import "server-only";

export type PR = {
  number: number; title: string; url: string; author: string; avatar: string;
  files: { path: string; changes: number }[];
};
export type RepoRadar = {
  repo: string;
  error?: string;
  prs: PR[];
  conflicts: { path: string; prs: { pr: PR; changes: number }[] }[];
  hotZones: { folder: string; prs: PR[] }[];
};

async function gh<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
    },
    next: { revalidate: 300 },
  });
  if (res.status === 403 || res.status === 429) throw new Error("GitHub rate limit reached. Add a GITHUB_TOKEN or try again later.");
  if (res.status === 404) throw new Error("Repo not found, or it's private and needs a GITHUB_TOKEN.");
  if (!res.ok) throw new Error(`GitHub returned ${res.status}`);
  return res.json() as Promise<T>;
}

type RawPR = { number: number; title: string; html_url: string; user: { login: string; avatar_url: string } | null };
type RawFile = { filename: string; changes: number };

export async function loadRepo(owner: string, name: string): Promise<RepoRadar> {
  const repo = `${owner}/${name}`;
  try {
    const raw = await gh<RawPR[]>(`/repos/${owner}/${name}/pulls?state=open&per_page=50`);
    const prs: PR[] = await Promise.all(raw.map(async (p) => ({
      number: p.number, title: p.title, url: p.html_url, author: p.user?.login ?? "unknown", avatar: p.user?.avatar_url ?? "",
      files: (await gh<RawFile[]>(`/repos/${owner}/${name}/pulls/${p.number}/files?per_page=100`)).map((f) => ({ path: f.filename, changes: f.changes })),
    })));

    const byFile = new Map<string, { pr: PR; changes: number }[]>();
    const byFolder = new Map<string, Set<PR>>();
    for (const pr of prs) {
      for (const f of pr.files) {
        byFile.set(f.path, [...(byFile.get(f.path) ?? []), { pr, changes: f.changes }]);
        const folder = f.path.includes("/") ? f.path.split("/")[0] : ".";
        byFolder.set(folder, (byFolder.get(folder) ?? new Set()).add(pr));
      }
    }
    return {
      repo, prs,
      conflicts: [...byFile].filter(([, v]) => v.length >= 2).map(([path, v]) => ({ path, prs: v })).sort((a, b) => b.prs.length - a.prs.length),
      hotZones: [...byFolder].filter(([, v]) => v.size >= 3).map(([folder, v]) => ({ folder, prs: [...v] })).sort((a, b) => b.prs.length - a.prs.length),
    };
  } catch (e) {
    return { repo, error: e instanceof Error ? e.message : "Failed to load", prs: [], conflicts: [], hotZones: [] };
  }
}

// "owner/name" or a github.com URL
export function parseRepo(input: string): { owner: string; name: string } | null {
  const m = input.trim().replace(/\.git$/, "").match(/^(?:https?:\/\/github\.com\/)?([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)\/?$/);
  return m ? { owner: m[1], name: m[2] } : null;
}
