// Small original marks: the arch logo and the gold diamond.
export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 48" className={className} fill="none" stroke="var(--gold)" strokeWidth="1.75" aria-hidden>
      <path d="M2 46V16a14 14 0 0 1 28 0v30Z" /><path d="M10 46V22a7 7 0 0 1 12 0" /><circle cx="19" cy="12" r="3.5" fill="var(--gold)" stroke="none" />
    </svg>
  );
}

export function Ornament({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="var(--gold)" strokeWidth="1" aria-hidden>
      <path d="M12 2 22 12 12 22 2 12Z" /><path d="m7 7 10 10M17 7 7 17" />
    </svg>
  );
}
