const tones = {
  neutral: "bg-surface-sunken text-muted-foreground",
  primary: "bg-primary-soft text-primary",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
} as const;

export function LabelChip({ children, tone = "neutral" }: { children: React.ReactNode; tone?: keyof typeof tones }) {
  return <span className={`inline-flex h-5 items-center rounded-sm px-1.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}
