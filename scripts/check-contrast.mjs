// Computes WCAG contrast for the token pairs in src/app/globals.css (OKLCH -> sRGB).
// Run: node scripts/check-contrast.mjs   Exit code 1 if any pair fails.
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8")
  // comments and at-rule lines would otherwise become part of the next selector
  .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^@(import|custom-variant)[^\n]*$/gm, "");

function blocks() {
  const out = {};
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) out[m[1].trim()] = (out[m[1].trim()] ?? "") + m[2]; // a selector can appear twice
  return out;
}
const B = blocks();
const vars = (b) => Object.fromEntries([...(b ?? "").matchAll(/--([\w-]+):\s*([^;]+);/g)].map((x) => [x[1], x[2].trim()]));

function colour(str) {
  const hex = str.match(/^#([0-9a-f]{6})$/i);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const m = str.match(/oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\)/);
  if (!m) return null;
  const [L, C, h] = [+m[1], +m[2], (+m[3] * Math.PI) / 180];
  const a = C * Math.cos(h), b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const [l, mm, s] = [l_ ** 3, m_ ** 3, s_ ** 3];
  const lin = [4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s];
  return lin.map((v) => Math.min(1, Math.max(0, v)));
}
const lum = (rgb) => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

function resolve(map, name, depth = 0) {
  let v = map[name];
  if (v == null || depth > 5) return null;
  const ref = v.match(/^var\(--([\w-]+)\)$/);
  return ref ? resolve(map, ref[1], depth + 1) : v;
}

const root = vars(B[":root"]);
const dark = { ...root, ...vars(B[".dark"]) };
const accents = ["indigo", "blue", "violet", "rose", "orange", "graphite"];
let fail = 0;

function check(label, map, fg, bg, min) {
  const f = colour(resolve(map, fg) ?? ""), b = colour(resolve(map, bg) ?? "");
  if (!f || !b) { console.log(`FAIL  ${label}: cannot read ${fg} or ${bg}`); fail++; return; }
  const r = ratio(f, b);
  const ok = r >= min;
  if (!ok) fail++;
  console.log(`${ok ? "pass" : "FAIL"}  ${label.padEnd(34)} ${fg} on ${bg}: ${r.toFixed(2)} (need ${min})`);
}

function suite(name, map) {
  check(`${name} body`, map, "foreground", "background", 4.5);
  check(`${name} card text`, map, "card-foreground", "card", 4.5);
  check(`${name} muted text`, map, "muted-foreground", "background", 4.5);
  check(`${name} subtle text`, map, "subtle-foreground", "background", 4.5);
  check(`${name} subtle on card`, map, "subtle-foreground", "card", 4.5);
  check(`${name} primary button`, map, "primary-foreground", "primary", 4.5);
  check(`${name} links`, map, name.endsWith("default") ? "link" : "primary", "background", 4.5);
  check(`${name} ring on bg (UI 3:1)`, map, "ring", "background", 3);
  for (const bg of ["sidebar", "card", "raised", "panel", "input"]) for (const fg of ["text", "text-2", "text-3"]) check(`${name} ${fg} on ${bg}`, map, fg, bg, 4.5);
  check(`${name} text on selected item`, map, "text", "selected", 4.5);
  check(`${name} danger on card`, map, "danger", "card", 4.5);
  check(`${name} link on card`, map, name.endsWith("default") ? "link" : "primary", "card", 4.5);
  check(`${name} success`, map, "success", "background", 4.5);
  check(`${name} warning`, map, "warning", "background", 4.5);
  check(`${name} danger`, map, "danger", "background", 4.5);
  check(`${name} info`, map, "info", "background", 4.5);
  check(`${name} text on selected`, map, "foreground", "primary-soft", 4.5);
  for (const c of ["grey", "blue", "red", "green"]) for (const fg of ["text", "text-2"]) check(`${name} board column`, map, fg, `column-${c}`, 4.5);
  for (const c of ["blue", "orange", "green"]) for (const bg of ["card", "background"]) check(`${name} dots and bars (UI 3:1)`, map, `dot-${c}`, bg, 3);
  check(`${name} steps band`, map, "text-2", "tag-blue", 4.5);
  check(`${name} closing band`, map, "dusk-ink", "dusk-amber", 4.5);
  check(`${name} app band`, map, "on-color", "dusk-indigo", 4.5);
  check(`${name} hero headline`, map, "dusk-amber", "dusk-night", 4.5);
  const hues = ["grey", "blue", "brown", "yellow", "red", "purple", "green", "orange"];
  for (const c of hues) check(`${name} ${c} tag`, map, `tag-${c}-fg`, `tag-${c}`, 4.5);
  for (const bg of ["background", "card", ...hues.map((c) => `doc-${c}-bg`)]) for (const fg of ["text", ...hues.map((c) => `doc-${c}`)]) check(`${name} page text`, map, fg, bg, 4.5);
}

suite("light/default", root);
suite("dark/default", dark);
for (const a of accents) {
  suite(`light/${a}`, { ...root, ...vars(B[`html[data-accent="${a}"]`]) });
  suite(`dark/${a}`, { ...dark, ...vars(B[`html[data-accent="${a}"].dark`]) });
}
console.log(fail ? `\n${fail} pair(s) failed` : "\nAll pairs pass");
process.exit(fail ? 1 : 0);
