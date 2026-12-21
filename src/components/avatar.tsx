export function Avatar({ name, url, size = 32 }: { name: string; url: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.4 };
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt="" referrerPolicy="no-referrer" style={style} className="shrink-0 rounded-full" />;
  return (
    <span style={style} className="grid shrink-0 place-items-center rounded-full bg-accent-soft font-medium text-accent">
      {(name || "?").charAt(0).toUpperCase()}
    </span>
  );
}
