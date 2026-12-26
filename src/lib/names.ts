export const APP_NAME = "Teamspace"; // also in public/manifest.webmanifest and public/sw.js

/** What to call someone: "K MEERA 21ABC1234" is "Meera". Skips initials and roll numbers, and does not shout. */
export function firstName(full: string | null | undefined): string {
  const words = (full ?? "").trim().split(/\s+/).filter(Boolean);
  const name = words.find((w) => !/\d/.test(w) && w.replace(/[^\p{L}\p{M}]/gu, "").length > 1) ?? words[0] ?? "there";
  return name.length > 2 && name === name.toUpperCase() ? name[0] + name.slice(1).toLowerCase() : name;
}
