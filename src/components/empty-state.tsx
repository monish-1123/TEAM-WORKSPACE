// Knows who is looking: pass `action` only when the viewer can do something about it.
export function EmptyState({ title, hint, action, icon }: { title: string; hint?: string; action?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="border-y border-border px-2 py-6">
      <div className="flex max-w-sm flex-col items-start">
        {icon}
        <p className="text-sm font-medium">{title}</p>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}
