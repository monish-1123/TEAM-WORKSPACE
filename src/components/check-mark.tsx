// A check that draws itself (stroke) with a faint drop shadow for depth. CSS only.
export function CheckMark({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path className="check-draw" pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
