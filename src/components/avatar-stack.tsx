import { Avatar } from "./avatar";

export function AvatarStack({ people, max = 4, size = 24 }: { people: { name: string; url: string | null }[]; max?: number; size?: number }) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <span className="inline-flex items-center" title={people.map((p) => p.name).join(", ")}>
      {shown.map((p, i) => (
        <span key={`${p.name}-${i}`} className="rounded-full ring-2 ring-card" style={{ marginLeft: i ? -size * 0.3 : 0 }}>
          <Avatar name={p.name} url={p.url} size={size} />
        </span>
      ))}
      {rest > 0 && (
        <span className="grid place-items-center rounded-full bg-surface-sunken font-mono text-muted-foreground ring-2 ring-card" style={{ width: size, height: size, marginLeft: -size * 0.3, fontSize: size * 0.4 }}>
          +{rest}
        </span>
      )}
    </span>
  );
}
