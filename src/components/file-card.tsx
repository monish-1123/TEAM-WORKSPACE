import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { fileHref, type PageFile } from "@/lib/page-doc";

const sizeText = (n: number) => (n < 1_000_000 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1_000_000).toFixed(1)} MB`);

/** An attached file. The whole card downloads it, or only the arrow while `editing`. Plain links, not <Link>: that one would fetch the file before anyone asks for it. */
export function FileCard({ file, editing }: { file: PageFile; editing?: boolean }) {
  const Icon = /\.(xlsx?|csv)$/i.test(file.name) ? FileSpreadsheet : FileText;
  const link = { href: fileHref(file), target: "_blank", rel: "noopener", draggable: false, title: `Download ${file.name}` };
  const card = "flex w-full max-w-md items-center gap-3 rounded-lg border border-border bg-sunken px-3 py-2 text-sm text-foreground! no-underline! hover:bg-accent";
  const arrow = <Download className="size-4 shrink-0 text-muted-foreground" aria-hidden />;
  const inside = (
    <>
      <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1 truncate font-medium">{file.name}</span>
      <span className="shrink-0 text-xs text-muted-foreground">{sizeText(file.size)}</span>
      {editing ? <a {...link} aria-label={link.title} className="-m-2 rounded-md p-2 hover:bg-accent">{arrow}</a> : arrow}
    </>
  );
  return editing ? <div className={card}>{inside}</div> : <a {...link} className={card}>{inside}</a>;
}
