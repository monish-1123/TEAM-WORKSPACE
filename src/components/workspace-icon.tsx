// Square tile in the workspace colour showing its emoji, or its initial when it has none.
export function WorkspaceIcon({ name, icon, color, size = 40, className = "" }: { name: string; icon?: string; color: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, background: color, fontSize: size * 0.46, borderRadius: size * 0.28 }}
      className={`grid shrink-0 place-items-center font-medium leading-none text-on-color ${className}`}
    >
      {icon || name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
