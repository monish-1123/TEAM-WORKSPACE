// Shared class strings so buttons and cards stay identical everywhere.
export const btn =
  "inline-flex h-7 pointer-coarse:h-11 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-[background-color,transform] duration-[var(--dur-press)] ease-[var(--ease-out)] active:scale-[0.97]";
export const btnPrimary = `${btn} bg-primary text-primary-foreground hover:bg-primary/90`;
export const btnQuiet = `${btn} border border-line bg-surface text-ink hover:bg-sunken`;
export const card = "rounded-md border border-line bg-surface";
// View tabs: pills. The gliding background of the active one is drawn by components/view-tabs.tsx.
export const viewTab = (active: boolean) =>
  `relative inline-flex h-8 pointer-coarse:h-11 items-center gap-1.5 rounded-full px-3 text-sm transition-colors duration-[var(--dur-press)] ${active ? "font-medium text-foreground" : "text-muted-foreground hover:bg-view-tab"}`;
