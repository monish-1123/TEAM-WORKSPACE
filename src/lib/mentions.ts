export type Person = { id: string; name: string };

// In a saved comment a mention is @[Name](id); notify_comment() in the database reads the same form.
const TOKEN = /@\[([^\]]*)\]\(([\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})\)/gi;

/** The name someone is typing after an @, or null. Names have spaces, so the rest of the line counts. */
export function typing(text: string, caret: number) {
  const m = /(?:^|[\s(])@([^\n@]{0,40})$/.exec(text.slice(0, caret));
  return m && { from: caret - m[1].length - 1, query: m[1].toLowerCase() };
}

/** Turns "@Name" into the saved form. `picked` decides between people who share a name. */
export function toSaved(text: string, people: Person[], picked: ReadonlyMap<string, string> = new Map()) {
  const ids = new Map([...people.map((p) => [p.name, p.id] as const), ...picked]);
  const names = [...ids.keys()].filter(Boolean).sort((a, b) => b.length - a.length); // "Ann Lee" before "Ann"
  if (!names.length) return text;
  const any = new RegExp(`(^|[\\s(])@(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\p{L}\\p{N}])`, "gu");
  return text.replace(any, (_, before, name) => `${before}@[${name.replace(/[[\]]/g, "")}](${ids.get(name)})`);
}

/** A saved comment in pieces: plain text, and the names in it. */
export function pieces(body: string): (string | { name: string })[] {
  const out: (string | { name: string })[] = [];
  let at = 0;
  for (const m of body.matchAll(TOKEN)) {
    if (m.index > at) out.push(body.slice(at, m.index));
    out.push({ name: m[1] });
    at = m.index + m[0].length;
  }
  if (at < body.length) out.push(body.slice(at));
  return out;
}
