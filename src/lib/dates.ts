// "Today" always comes from the user's timezone, never the server clock (Vercel runs in UTC).
export function todayIn(tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
}

export function daysUntil(due: string, tz: string): number {
  const ms = Date.parse(due + "T00:00:00Z") - Date.parse(todayIn(tz) + "T00:00:00Z");
  return Math.round(ms / 86_400_000);
}

export const isOverdue = (due: string | null, tz: string) => !!due && daysUntil(due, tz) < 0;

export function addDays(day: string, n: number): string {
  return new Date(Date.parse(day + "T00:00:00Z") + n * 86_400_000).toISOString().slice(0, 10);
}

// Consecutive days with a check-in, ending today (or yesterday if today isn't done yet).
export function checkinStreak(days: string[], today: string): number {
  const set = new Set(days);
  let d = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
