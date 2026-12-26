"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Check, SendHorizontal } from "lucide-react";
import { ease } from "@/lib/motion";
import { barColor } from "@/lib/progress";
import { LabelChip } from "./label-chip";

type ChipData = { t: string; p: number; pos: string; d: number; tag?: string; tone?: React.ComponentProps<typeof LabelChip>["tone"] };
const chips: ChipData[] = [
  { t: "Fix the bug", p: 70, pos: "left-[2%] top-[10%]", d: 5.2 },
  { t: "Reply to sponsor", p: 35, pos: "left-[2%] top-[40%]", d: 6.4, tag: "Blocked", tone: "danger" },
  { t: "Sleep (optional)", p: 0, pos: "left-[2%] top-[70%]", d: 7.3 },
  { t: "Update the README", p: 55, pos: "left-[16%] top-[24%] max-xl:hidden", d: 6.1 },
  { t: "Learn Kubernetes", p: 3, pos: "left-[16%] top-[56%] max-xl:hidden", d: 6.8, tag: "Someday", tone: "primary" },
  { t: "Rename final_v2_REAL", p: 90, pos: "left-[16%] top-[82%] max-xl:hidden", d: 5.5 },
  { t: "Demo in 5 minutes", p: 90, pos: "right-[2%] top-[14%]", d: 5.8, tag: "Panic", tone: "warning" },
  { t: "Who broke main?", p: 10, pos: "right-[2%] top-[44%]", d: 6.9 },
  { t: "Buy snacks for meeting", p: 60, pos: "right-[2%] top-[72%]", d: 6.2 },
  { t: "Reply all (regret)", p: 20, pos: "right-[16%] top-[28%] max-xl:hidden", d: 7.1 },
  { t: "Make it pop", p: 40, pos: "right-[16%] top-[60%] max-xl:hidden", d: 5.9, tag: "Vague", tone: "info" },
  { t: "Fix typo in typo fix", p: 75, pos: "right-[16%] top-[84%] max-xl:hidden", d: 6.6 },
  { t: "Touch grass", p: 0, pos: "left-[41%] top-[2%] max-xl:hidden", d: 6.3, tag: "Overdue", tone: "danger" },
  { t: "Meeting that could be an email", p: 50, pos: "left-[36%] bottom-[9%] max-xl:hidden", d: 7.4 },
];

const excuses = [
  "Blocked by: someone's laptop update",
  "Estimated time: 2 hours (it will be 2 weeks)",
  "It works on my machine",
  "Currently online: 3 people pretending to work",
  "Mercury is in retrograde, deploy tomorrow",
  "Have you tried turning it off and on again?",
  "Per my last message",
  "The intern did it",
  "Coffee level: critical",
];

const story = ["Oh! A new teammate.", "I'm Tick. I check things off.", "Sign in and I'll start with you."];
const pokes = [
  "Please stop. I have a standup.",
  "I was told there would be no poking.","Hey! I have 14 tasks.", "Careful. I'm 80% done with being poked.", "Is that a deadline? Please say no.", "Boop received. Logged as a task.", "I was in the middle of procrastinating."];

function Eye({ mx, my }: { mx: ReturnType<typeof useSpring>; my: ReturnType<typeof useSpring> }) {
  return (
    <span className="blink relative grid size-4 place-items-center rounded-full bg-on-color">
      <motion.span style={{ x: mx, y: my }} className="size-2 rounded-full bg-foreground dark:bg-background" />
    </span>
  );
}

function Confetti() {
  const colors = ["bg-primary", "bg-gold", "bg-dot-blue", "bg-dot-green"];
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        const r = 110 + ((i * 37) % 90);
        return (
          <motion.span
            key={i}
            className={`absolute size-2 rounded-[2px] ${colors[i % 4]}`}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r + 60, opacity: 0, rotate: 360 + i * 20 }}
            transition={{ duration: 1.4, ease: "easeOut" }}
          />
        );
      })}
    </div>
  );
}

function Tick({ watching }: { watching: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useSpring(useMotionValue(0), { stiffness: 200, damping: 20 });
  const my = useSpring(useMotionValue(0), { stiffness: 200, damping: 20 });
  const [line, setLine] = useState(-1);
  const [poke, setPoke] = useState<string | null>(null);
  const [hop, setHop] = useState(0);
  const [boom, setBoom] = useState(0);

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
    const n = hop + 1;
    setHop(n);
    if (n === 5) setPoke("That's 5 pokes. HR has been notified.");
    else if (n === 10) {
      setPoke("Fine, you win. Party time!");
      setBoom((b) => b + 1);
    } else setPoke(pokes[Math.floor(Math.random() * pokes.length)]);
  };
  useEffect(() => {
    if (!poke) return;
    const id = setTimeout(() => setPoke(null), 2600);
    return () => clearTimeout(id);
  }, [poke]);

  const text = poke ?? (watching ? "Yes! That one! Click it!" : line >= 0 ? story[line] : null);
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
          animate={watching ? { y: [0, -14, 0], rotate: [-5, 5, -5] } : hop ? { y: [0, -46, 0], rotate: [0, -8, 8, 0], scaleY: [1, 1.12, 0.84, 1] } : { y: [0, -5, 0] }}
          transition={watching ? { duration: 0.5, repeat: Infinity, ease: "easeInOut" } : hop ? { duration: 0.6, ease } : { duration: 3.2, repeat: Infinity, ease: "easeInOut", delay: 1.2 }}
          whileHover={{ scale: 1.06 }}
          className="relative grid size-20 cursor-pointer place-items-center rounded-[1.4rem] bg-primary shadow-lg"
        >
          <div className="flex gap-3"><Eye mx={mx} my={my} /><Eye mx={mx} my={my} /></div>
          <span className="absolute bottom-5 h-2.5 w-6 rounded-b-full border-b-[3px] border-primary-foreground" />
        </motion.div>
        <div className="mx-auto mt-2 h-2 w-16 rounded-full bg-overlay blur-[2px]" />
        {boom > 0 && <Confetti key={boom} />}
      </motion.div>
    </div>
  );
}

function Chip({ t, p, pos, d, tag, tone, i }: ChipData & { i: number }) {
  const [done, setDone] = useState(false);
  // Every chip randomly finishes itself, gloats for a moment, then un-finishes.
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const cycle = (isDone: boolean) => {
      id = setTimeout(() => {
        setDone(!isDone);
        cycle(!isDone);
      }, isDone ? 2400 : 6000 + Math.random() * 12000);
    };
    cycle(false);
    return () => clearTimeout(id);
  }, []);
  const pct = done ? 100 : p;
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.8, rotate: i % 2 ? 6 : -6 }}
      animate={{ opacity: 1, y: 0, scale: 1, rotate: i % 2 ? 2 : -2 }}
      transition={{ duration: 0.7, delay: 0.4 + i * 0.08, ease }}
      className={`absolute hidden w-44 lg:block ${pos}`}
    >
      <motion.div
        animate={{ y: [0, -12, 0], scale: done ? [1, 1.08, 1] : 1 }}
        transition={{ y: { duration: d, repeat: Infinity, ease: "easeInOut", delay: i * 0.4 }, scale: { duration: 0.4, ease } }}
        className="rounded-xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur-sm"
      >
        <div className="flex items-center gap-2">
          <motion.span
            animate={{ backgroundColor: done ? "var(--success)" : "transparent" }}
            className={`grid size-4 shrink-0 place-items-center rounded border ${done ? "border-success" : "border-border-strong"}`}
          >
            {done && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 18 }}>
                <Check className="size-3 text-background" strokeWidth={3} />
              </motion.span>
            )}
          </motion.span>
          <span className={`truncate text-xs font-medium transition-colors ${done ? "text-ink-3 line-through" : ""}`}>{t}</span>
        </div>
        {tag && <div className="mt-2"><LabelChip tone={tone}>{tag}</LabelChip></div>}
        <div className="mt-2.5 flex items-center gap-2">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-sunken">
            <motion.div className={`h-full rounded-full ${barColor(pct)}`} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: done ? 0.5 : 1.4, ease }} />
          </div>
          <span className="font-mono text-[10px] tabular-nums text-ink-3">{pct}%</span>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Plane() {
  return (
    <motion.div
      aria-hidden
      className="absolute left-0 top-[34%] hidden items-center gap-2 lg:flex"
      initial={{ x: "-20vw", y: 0, rotate: -6, opacity: 0 }}
      animate={{ x: "115vw", y: [0, -50, 20, -30, 0], rotate: [-6, 4, -4, 5, -6], opacity: [0, 1, 1, 1, 0] }}
      transition={{ duration: 14, repeat: Infinity, repeatDelay: 6, ease: "linear", delay: 3 }}
    >
      <SendHorizontal className="size-5 text-ink-2" strokeWidth={1.5} />
      <span className="rounded-md border border-line bg-surface px-2 py-1 font-mono text-[10px] text-ink-2">URGENT (from last week)</span>
    </motion.div>
  );
}

function Marquee() {
  const row = excuses.map((e) => `${e}`);
  return (
    <div aria-hidden className="absolute inset-x-0 bottom-0 overflow-hidden border-t border-line bg-canvas/70 py-2 backdrop-blur-sm">
      <div className="marquee flex w-max gap-10 whitespace-nowrap font-mono text-[11px] text-ink-3">
        {[...row, ...row].map((e, i) => <span key={i}>{e} /</span>)}
      </div>
    </div>
  );
}

export function LoginScene({ children }: { children: React.ReactNode }) {
  const [watching, setWatching] = useState(false);
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-column-blue px-6 py-12">
      <div
        aria-hidden
        className="absolute inset-0 [background-image:radial-gradient(var(--subtle-foreground)_1px,transparent_1.2px)] opacity-25 [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
      />
      <Plane />
      <div aria-hidden>{chips.map((c, i) => <Chip key={c.t} {...c} i={i} />)}</div>
      <Marquee />
      <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-6">
        <Tick watching={watching} />
        <motion.div
          className="w-full"
          onPointerEnter={() => setWatching(true)}
          onPointerLeave={() => setWatching(false)}
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 1.1, ease }}
        >
          {children}
        </motion.div>
      </div>
    </main>
  );
}
