// Action bar that stays at the bottom of the scrolling page, so Save is always reachable on long forms.
// -6 is the page's own padding (app-shell.tsx): with 0 the page shows through under the bar.
export function StickyBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky -bottom-6 z-20 -mx-3 mt-6 flex items-center gap-4 border-t border-border bg-background px-3 py-3 animate-in fade-in-0 slide-in-from-bottom-2 duration-[var(--dur-panel)]">
      {children}
    </div>
  );
}
