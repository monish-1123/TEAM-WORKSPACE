// Initials fall back to a colour derived from the name, so the same person always looks the same.
const hues = [165, 245, 295, 12, 50, 200, 330, 120];
function hue(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return hues[h % hues.length];
}

export function Avatar({ name, url, size = 32 }: { name: string; url: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.4 };
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt="" referrerPolicy="no-referrer" style={style} className="shrink-0 rounded-full object-cover" />;
  const h = hue(name || "?");
  return (
    <span style={{ ...style, background: `oklch(0.92 0.05 ${h})`, color: `oklch(0.38 0.1 ${h})` }} className="grid shrink-0 place-items-center rounded-full font-medium">
      {(name || "?").charAt(0).toUpperCase()}
    </span>
  );
}
