"use client";

import { useEffect, useRef } from "react";

/** The app in use. It loads and plays, without sound, only while it is on screen; with reduced motion it waits for the play button. */
export function DemoVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let resume = true; // stays false after someone pauses it, so scrolling back does not start it again
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting && !v.paused) { resume = true; v.pause(); }
      else if (e.isIntersecting && resume) { resume = false; v.play().catch(() => {}); } // blocked: the poster and the play button stay
    }, { threshold: 0.3 });
    seen.observe(v);
    return () => seen.disconnect();
  }, []);
  return (
    <video ref={ref} src="/teamspace.mp4" poster="/teamspace.jpg" width={1920} height={1080} muted loop playsInline controls preload="none"
      aria-label="Teamspace in use: loose tasks get a name and a date, four people fill in their part of one task, and the same tasks show as a list, a board and a calendar"
      className="h-auto w-full rounded-xl border border-white/20 shadow-lg" />
  );
}
