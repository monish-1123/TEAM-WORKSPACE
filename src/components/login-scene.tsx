"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ease } from "./motion";

const chips = [
  { t: "Fix the bug", p: 70, pos: "left-[6%] top-[14%]", d: 5.2 },
  { t: "Reply to sponsor", p: 35, pos: "left-[12%] top-[62%]", d: 6.4 },
  { t: "Demo in 5 minutes", p: 90, pos: "right-[7%] top-[18%]", d: 5.8 },
  { t: "Who broke main?", p: 10, pos: "right-[10%] top-[58%]", d: 6.9 },
  { t: "Sleep (optional)", p: 0, pos: "left-[34%] bottom-[7%]", d: 7.3 },
  { t: "Update the README", p: 55, pos: "right-[30%] top-[6%]", d: 6.1 },
];

const story = ["Oh! A new teammate.", "I'm Tick. I check things off.", "Sign in and I'll start with you."];
const pokes = ["Hey! I have 14 tasks.", "Careful. I'm 80% done with being poked.", "Is that a deadline? Please say no.", "Boop received. Logged as a task.", "I was in the middle of procrastinating."];

function Eye({ mx, my }: { mx: ReturnType<typeof useSpring>; my: ReturnType<typeof useSpring> }) {
  return (
    <span className="blink relative grid size-4 place-items-center rounded-full bg-white">
      <motion.span style={{ x: mx, y: my }} className="size-2 rounded-full bg-[#10201a]" />
    </span>
  );
}

function Tick() {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useSpring(useMotionValue(0), { stiffness: 200, damping: 20 });
  const my = useSpring(useMotionValue(0), { stiffness: 200, damping: 20 });
  const [line, setLine] = useState(-1);
  const [poke, setPoke] = useState<string | null>(null);
  const [hop, setHop] = useState(0);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      mx.set((dx / d) * 3);
      my.set((dy / d) * 3);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [mx, my]);

  useEffect(() => {
    const timers = story.map((_, i) => setTimeout(() => setLine(i), 1500 + i * 2600));
    return () => timers.forEach(clearTimeout);
  }, []);

  const onPoke = () => {
    setHop((h) => h + 1);
    setPoke(pokes[Math.floor(Math.random() * pokes.length)]);
  };
  useEffect(() => {
    if (!poke) return;
    const id = setTimeout(() => setPoke(null), 2600);
    return () => clearTimeout(id);
  }, [poke]);

  const text = poke ?? (line >= 0 ? story[line] : null);
  return (
    <div className="relative flex flex-col items-center">
      <div className="h-14 w-full">
        <AnimatePresence mode="wait">
          {text && (
            <motion.p
              key={text}
              initial={{ opacity: 0, y: 8, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.3, ease }}
              className="relative mx-auto w-fit max-w-[18rem] rounded-2xl border border-line bg-surface px-4 py-2 text-center text-sm shadow-sm"
            >
              {text}
              <span className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 border-b border-r border-line bg-surface" />
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      {/* Drop in, squash on landing, settle. Each poke triggers a hop. */}
      <motion.div
        initial={{ y: -420, scaleX: 0.8, scaleY: 1.3 }}
        animate={{ y: 0, scaleX: [0.8, 1.3, 0.9, 1.05, 1], scaleY: [1.3, 0.65, 1.12, 0.96, 1] }}
        transition={{ duration: 1, ease: "easeOut", times: [0, 0.55, 0.72, 0.88, 1] }}
        style={{ originY: 1 }}
      >
        <motion.div
          key={hop}
          ref={ref}
          onClick={onPoke}
          role="button"
          aria-label="Poke Tick"
          tabIndex={0}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onPoke()}
          animate={hop ? { y: [0, -46, 0], rotate: [0, -8, 8, 0], scaleY: [1, 1.12, 0.84, 1] } : { y: [0, -5, 0] }}
          transition={hop ? { duration: 0.6, ease } : { duration: 3.2, repeat: Infinity, ease: "easeInOut", delay: 1.2 }}
          whileHover={{ scale: 1.06 }}
          className="relative grid size-20 cursor-pointer place-items-center rounded-[1.4rem] bg-accent shadow-[0_14px_24px_-12px_rgb(0_0_0/0.45)]"
        >
          <div className="flex gap-3"><Eye mx={mx} my={my} /><Eye mx={mx} my={my} /></div>
          <span className="absolute bottom-5 h-2.5 w-6 rounded-b-full border-b-[3px] border-[#10201a]" />
        </motion.div>
        <div className="mx-auto mt-2 h-2 w-16 rounded-full bg-black/10 blur-[2px]" />
      </motion.div>
    </div>
  );
}

function Chip({ t, p, pos, d, i }: (typeof chips)[number] & { i: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.8, rotate: i % 2 ? 6 : -6 }}
      animate={{ opacity: 1, y: 0, scale: 1, rotate: i % 2 ? 2 : -2 }}
      transition={{ duration: 0.7, delay: 0.5 + i * 0.12, ease }}
      className={`absolute hidden w-44 lg:block ${pos}`}
    >
      <motion.div
        animate={{ y: [0, -12, 0] }} transition={{ duration: d, repeat: Infinity, ease: "easeInOut", delay: i * 0.4 }}
        className="rounded-xl border border-line bg-surface/90 p-3 shadow-[0_12px_28px_-18px_rgb(0_0_0/0.35)] backdrop-blur-sm"
      >
        <div className="flex items-center gap-2">
          <span className={`grid size-4 shrink-0 place-items-center rounded border ${p === 100 ? "border-accent bg-accent" : "border-line"}`} />
          <span className="truncate text-xs font-medium">{t}</span>
        </div>
        <div className="mt-2.5 flex items-center gap-2">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-sunken">
            <motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${p}%` }} transition={{ duration: 1.4, delay: 1.2 + i * 0.12, ease }} />
          </div>
          <span className="font-mono text-[10px] tabular-nums text-ink-3">{p}%</span>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function LoginScene({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden px-6 py-12">
      <div
        aria-hidden
        className="absolute inset-0 [background-image:radial-gradient(var(--ink-3)_1px,transparent_1.2px)] opacity-25 [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
      />
      <div aria-hidden>{chips.map((c, i) => <Chip key={c.t} {...c} i={i} />)}</div>
      <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-6">
        <Tick />
        <motion.div
          className="w-full"
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 1.1, ease }}
        >
          {children}
        </motion.div>
      </div>
    </main>
  );
}
