// "Today" always comes from the user's timezone, never the server clock (Vercel runs in UTC).
export function todayIn(tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
}

export function daysUntil(due: string, tz: string): number {
  const ms = Date.parse(due + "T00:00:00Z") - Date.parse(todayIn(tz) + "T00:00:00Z");
  return Math.round(ms / 86_400_000);
}

/** The LabelChip tone of a due date: red when late, orange when close, blue this week. */
export const dueTone = (days: number) => (days < 0 ? "danger" : days <= 2 ? "warning" : days <= 7 ? "primary" : "neutral");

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

/** "2026-12" plus or minus some months. */
export const addMonths = (month: string, n: number) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + n, 1)).toISOString().slice(0, 7);

/** The days of a month page: whole weeks from Monday to Sunday. */
export function monthDays(month: string): string[] {
  const back = (new Date(month + "-01T00:00:00Z").getUTCDay() + 6) % 7;
  const out: string[] = [];
  for (let d = addDays(month + "-01", -back); out.length % 7 || d.slice(0, 7) <= month; d = addDays(d, 1)) out.push(d);
  return out;
}
