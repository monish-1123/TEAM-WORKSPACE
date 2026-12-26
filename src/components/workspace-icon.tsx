import { colorOf } from "@/lib/colors";

// Square tile in the colour of a workspace or space showing its initial. An emoji sits on a pale tint, since it has colours of its own.
export function WorkspaceIcon({ name, icon, color, size = 40, className = "" }: { name: string; icon?: string; color: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, background: icon ? `color-mix(in srgb, ${colorOf(name, color)} 24%, white)` : colorOf(name, color), fontSize: size * 0.46, borderRadius: size * 0.28 }}
      className={`grid shrink-0 place-items-center font-medium leading-none text-on-color ${className}`}
    >
      {icon || name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

/** The name of a space in small text, with a dot in its colour. */
export function SpaceTag({ name, color }: { name: string; color?: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-ink-2">
      <span className="size-2 shrink-0 rounded-[2px]" style={{ background: colorOf(name, color) }} aria-hidden /><span className="truncate">{name}</span>
    </span>
  );
}
