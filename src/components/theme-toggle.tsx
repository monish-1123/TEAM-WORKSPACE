"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group";

const subscribe = () => () => {};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return (
    <ToggleGroup value={[mounted ? (theme ?? "system") : "system"]} onValueChange={(v) => v[0] && setTheme(v[0])} aria-label="Theme" variant="outline" size="sm">
      <ToggleGroupItem value="light" aria-label="Light"><Sun className="size-4" strokeWidth={1.75} /></ToggleGroupItem>
      <ToggleGroupItem value="system" aria-label="System"><Monitor className="size-4" strokeWidth={1.75} /></ToggleGroupItem>
      <ToggleGroupItem value="dark" aria-label="Dark"><Moon className="size-4" strokeWidth={1.75} /></ToggleGroupItem>
    </ToggleGroup>
  );
}
