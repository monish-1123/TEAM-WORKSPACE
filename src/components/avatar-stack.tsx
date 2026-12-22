import { Avatar } from "./avatar";

// Hover or tap (focus) fans the stack out to the right; transform only.
const FAN = "rounded-full ring-2 ring-card transition-transform duration-[var(--dur-menu)] ease-[var(--ease-out)] group-hover/stack:translate-x-[calc(var(--i)*8px)] group-focus/stack:translate-x-[calc(var(--i)*8px)]";

export function AvatarStack({ people, max = 4, size = 24 }: { people: { name: string; url: string | null }[]; max?: number; size?: number }) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <span tabIndex={0} className="group/stack relative inline-flex items-center rounded-full outline-none hover:z-10 focus:z-10 focus-visible:ring-2 focus-visible:ring-ring" title={people.map((p) => p.name).join(", ")}>
      {shown.map((p, i) => (
        <span key={`${p.name}-${i}`} className={FAN} style={{ marginLeft: i ? -size * 0.3 : 0, "--i": i } as React.CSSProperties}>
          <Avatar name={p.name} url={p.url} size={size} />
        </span>
      ))}
      {rest > 0 && (
        <span className={`grid place-items-center rounded-full bg-surface-sunken font-mono text-muted-foreground ${FAN}`} style={{ width: size, height: size, marginLeft: -size * 0.3, fontSize: size * 0.4, "--i": shown.length } as React.CSSProperties}>
          +{rest}
        </span>
      )}
    </span>
  );
}
