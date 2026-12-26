"use client";

import { ThemeProvider } from "next-themes";
import { MotionProvider } from "./motion";
import { TooltipProvider } from "./ui/tooltip";
import { Toaster } from "./ui/sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <MotionProvider>
        <TooltipProvider delay={300}>{children}</TooltipProvider>
        <Toaster position="bottom-right" />
      </MotionProvider>
    </ThemeProvider>
  );
}
