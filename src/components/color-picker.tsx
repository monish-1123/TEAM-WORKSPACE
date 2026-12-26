import { COLORS } from "@/lib/colors";

export function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Colour">
      {COLORS.map(([c, name]) => (
        <button key={c} type="button" onClick={() => onChange(c)} aria-label={name} title={name} aria-pressed={value === c}
          style={{ background: c }} className={`size-7 rounded-full ring-offset-2 ring-offset-card transition pointer-coarse:size-10 ${value === c ? "ring-2 ring-foreground" : ""}`} />
      ))}
    </div>
  );
}
