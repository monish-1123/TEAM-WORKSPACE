import { FileText, GitBranch, HardDrive, Link as LinkIcon, Presentation, Table, Video, type LucideIcon } from "lucide-react";
import type { TaskLink } from "@/lib/types";

export type LinkKind = TaskLink["kind"];

export function detectKind(url: string): LinkKind {
  try {
    const u = new URL(url);
    const h = u.hostname;
    if (h === "meet.google.com") return "meet";
    if (h === "docs.google.com") {
      if (u.pathname.startsWith("/document")) return "doc";
      if (u.pathname.startsWith("/spreadsheets")) return "sheet";
      if (u.pathname.startsWith("/presentation")) return "slides";
    }
    if (h === "drive.google.com") return "drive";
    if (h === "github.com" || h.endsWith(".github.com")) return "github";
  } catch {
    /* not a URL */
  }
  return "other";
}

export const LINK_ICONS: Record<LinkKind, LucideIcon> = {
  meet: Video, doc: FileText, sheet: Table, slides: Presentation, drive: HardDrive, github: GitBranch, other: LinkIcon,
};

export const LINK_LABELS: Record<LinkKind, string> = {
  meet: "Meet", doc: "Doc", sheet: "Sheet", slides: "Slides", drive: "Drive", github: "GitHub", other: "Link",
};
