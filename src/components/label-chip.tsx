const tones = {
  neutral: "bg-tag-grey text-tag-grey-fg",
  primary: "bg-tag-blue text-tag-blue-fg",
  success: "bg-tag-green text-tag-green-fg",
  warning: "bg-tag-orange text-tag-orange-fg",
  danger: "bg-tag-red text-tag-red-fg",
  info: "bg-tag-purple text-tag-purple-fg",
} as const;

export function LabelChip({ children, tone = "neutral" }: { children: React.ReactNode; tone?: keyof typeof tones }) {
  return <span className={`inline-flex h-5 items-center rounded-sm px-1.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}
