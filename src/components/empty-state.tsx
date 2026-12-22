// Knows who is looking: pass `action` only when the viewer can do something about it.
export function EmptyState({ title, hint, action, icon }: { title: string; hint?: string; action?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="grid min-h-48 place-items-center px-6 py-12 text-center">
      <div className="flex max-w-sm flex-col items-center">
        <svg width="56" height="40" viewBox="0 0 56 40" fill="none" aria-hidden className="mb-4 text-border-strong">
          <rect x="1" y="6" width="54" height="30" rx="6" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10 16h20M10 24h34M10 30h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="46" cy="14" r="3.5" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.5" />
        </svg>
        {icon}
        <p className="text-sm font-medium">{title}</p>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}
