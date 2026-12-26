/** Colours people can give a workspace or a space. White text is readable on every one (rules.check.mjs). */
export const COLORS = [
  ["#4338a8", "Indigo"], ["#c2410c", "Terracotta"], ["#2563eb", "Blue"], ["#15803d", "Green"],
  ["#b45309", "Amber"], ["#be123c", "Rose"], ["#0e7490", "Teal"], ["#7c3aed", "Violet"],
] as const;

export function hash(text: string) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

// What was saved when nobody picked a colour. Those get one from their name, so neighbours do not all look the same.
const UNPICKED = ["#0f766e", "#64748b"];
export const colorOf = (name: string, saved = UNPICKED[0]) => (UNPICKED.includes(saved) ? COLORS[hash(name) % COLORS.length][0] : saved);
