/** How often a task comes back; the database makes the next one when everyone on it is done (0008_teamspace.sql). */
export const REPEATS = { daily: "Every day", weekdays: "Every weekday", weekly: "Every week", monthly: "Every month" } as const;
export type Repeat = keyof typeof REPEATS;
