import type { Priority } from "./types.ts";

export const RANK: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

type Work = { days: number | null; priority: Priority }; // days until it is due; below 0 is overdue
const group = ({ days, priority }: Work) => (days !== null && days <= 0 ? 0 : days === 1 || RANK[priority] <= RANK.high ? 1 : 2);

/** What to do first: overdue and due today, then due tomorrow or important, then the rest. Within each by date, and by priority where that is equal; no date comes last. */
export const workOrder = (a: Work, b: Work) => group(a) - group(b) || (a.days ?? 1e6) - (b.days ?? 1e6) || RANK[a.priority] - RANK[b.priority];
