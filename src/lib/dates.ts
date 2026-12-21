// "Today" always comes from the user's timezone, never the server clock (Vercel runs in UTC).
export function todayIn(tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
}

export function daysUntil(due: string, tz: string): number {
  const ms = Date.parse(due + "T00:00:00Z") - Date.parse(todayIn(tz) + "T00:00:00Z");
  return Math.round(ms / 86_400_000);
}

export const isOverdue = (due: string | null, tz: string) => !!due && daysUntil(due, tz) < 0;
