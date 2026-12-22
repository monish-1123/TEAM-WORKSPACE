import Link from "next/link";
import { ChevronRight } from "lucide-react";

type Crumb = { label: string; href?: string };

// Same header on every page: breadcrumb, title (+ muted count), description, right-side actions.
export function PageHeader({ crumbs, title, count, description, actions }: {
  crumbs?: Crumb[]; title: string; count?: number; description?: string; actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-4">
      <div className="min-w-0">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-sm text-muted-foreground md:absolute md:left-4 md:top-0 md:mb-0 md:h-[var(--topbar-height)]">
            {crumbs.map((c, i) => (
              <span key={c.label} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3" strokeWidth={1.75} aria-hidden />}
                {c.href ? <Link href={c.href} className="rounded-sm transition-colors hover:text-foreground">{c.label}</Link> : <span>{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        <h1 className="page-title">
          {title}{count != null && <span className="ml-2 text-lg font-normal text-subtle-foreground">{count}</span>}
        </h1>
        {description && <p className="mt-1 max-w-prose text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
