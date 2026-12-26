import { hash } from "@/lib/colors";

// Initials fall back to a colour derived from the name, so the same person always looks the same.
const tints = ["blue", "orange", "purple", "green", "red", "yellow", "brown"];

export function Avatar({ name, url, size = 32 }: { name: string; url: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.4 };
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt="" referrerPolicy="no-referrer" style={style} className="shrink-0 rounded-full object-cover" />;
  const c = tints[hash(name || "?") % tints.length];
  return (
    <span style={{ ...style, background: `var(--tag-${c})`, color: `var(--tag-${c}-fg)` }} className="grid shrink-0 place-items-center rounded-full font-medium">
      {(name || "?").charAt(0).toUpperCase()}
    </span>
  );
}
