"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group";

const subscribe = () => () => {};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  // The new theme wipes out from the button you pressed (View Transitions); other browsers just switch.
  const change = (next: string, e: React.MouseEvent<HTMLElement>) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return setTheme(next);
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    doc.startViewTransition(() => flushSync(() => setTheme(next))).ready.then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    ).catch(() => {});
  };

  return (
    <ToggleGroup value={[mounted ? (theme ?? "system") : "system"]} aria-label="Theme" variant="outline" size="sm">
      {([["light", "Light", Sun], ["system", "System", Monitor], ["dark", "Dark", Moon]] as const).map(([value, label, Icon]) => (
        <ToggleGroupItem key={value} value={value} aria-label={label} onClick={(e) => change(value, e)}><Icon className="size-4" strokeWidth={1.75} /></ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
