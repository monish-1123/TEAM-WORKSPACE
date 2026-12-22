// Initials fall back to a colour derived from the name, so the same person always looks the same.
const tints = ["grey", "blue", "brown", "yellow", "red", "purple", "green", "orange"];
function tint(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return tints[h % tints.length];
}

export function Avatar({ name, url, size = 32 }: { name: string; url: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.4 };
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt="" referrerPolicy="no-referrer" style={style} className="shrink-0 rounded-full object-cover" />;
  const c = tint(name || "?");
  return (
    <span style={{ ...style, background: `var(--tag-${c})`, color: `var(--tag-${c}-fg)` }} className="grid shrink-0 place-items-center rounded-full font-medium">
      {(name || "?").charAt(0).toUpperCase()}
    </span>
  );
}
