"use client";

import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Check, CalendarCheck, CheckSquare, FileText, LayoutDashboard, Radar, BellRing } from "lucide-react";
import { CountUp, ease, Reveal } from "./motion";
import { GoogleButton } from "./google-button";
import { btnQuiet } from "./ui";

const rows = [
  { t: "Hackathon landing page", who: "Aditi, Rohan", pct: 80, due: "Fri" },
  { t: "Workshop: intro to Git", who: "Karthik", pct: 55, due: "Mon" },
  { t: "Sponsor deck v2", who: "Meera, Dev", pct: 30, due: "Wed" },
  { t: "Club inventory sheet", who: "Sana", pct: 100, due: "Done" },
];
const side = [
  [LayoutDashboard, "Dashboard"], [CalendarCheck, "My day"], [CheckSquare, "Tasks"], [FileText, "Pages"], [Radar, "Conflict radar"],
] as const;

export function Nav() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}
      className="sticky top-0 z-30 border-b border-line bg-canvas/80 backdrop-blur-md"
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2 text-[15px] font-medium tracking-tight">
          <span className="grid size-6 place-items-center rounded-md bg-primary text-primary-foreground"><Check className="size-3.5" strokeWidth={3} aria-hidden /></span>
          Team Workspace
        </Link>
        <nav className="hidden items-center gap-7 text-sm text-ink-2 sm:flex" aria-label="Sections">
          <a href="#features" className="transition-colors hover:text-ink">Features</a>
          <a href="#how" className="transition-colors hover:text-ink">How it works</a>
          <a href="https://github.com/monish-1123/TEAM-WORKSPACE" className="transition-colors hover:text-ink">Open source</a>
        </nav>
        <Link href="/login" className={`${btnQuiet} h-8 px-3.5`}>Sign in</Link>
      </div>
    </motion.header>
  );
}

function Mockup() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_2px_4px_rgb(0_0_0/0.04),0_40px_80px_-30px_rgb(0_0_0/0.28)]" aria-hidden>
      <div className="flex items-center gap-1.5 border-b border-line bg-sunken/60 px-4 py-2.5">
        {[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-line" />)}
        <span className="mx-auto font-mono text-[11px] text-ink-3">team-workspace / tasks</span>
      </div>
      <div className="grid grid-cols-[170px_1fr] max-sm:grid-cols-1">
        <div className="hidden flex-col gap-0.5 border-r border-line p-3 sm:flex">
          {side.map(([Icon, label], i) => (
            <div key={label} className={`flex h-8 items-center gap-2 rounded-md px-2 text-xs ${i === 2 ? "bg-sunken font-medium text-ink" : "text-ink-3"}`}>
              <Icon className="size-3.5" strokeWidth={1.5} /> {label}
            </div>
          ))}
        </div>
        <div>
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <span className="text-sm font-medium">Tasks</span>
            <span className="font-mono text-xs text-ink-3">4 open · 1 done</span>
          </div>
          <ul className="divide-y divide-line">
            {rows.map((r, i) => (
              <motion.li
                key={r.t}
                initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.5 + i * 0.1, ease }}
                className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 px-5 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{r.t}</p>
                  <p className="text-xs text-ink-3">{r.who}</p>
                </div>
                <span className="text-right font-mono text-xs tabular-nums text-ink-2">{r.due}</span>
                <div className="col-span-2 flex items-center gap-3">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-sunken">
                    <motion.div
                      className="h-full rounded-full bg-primary"
                      initial={{ width: 0 }} animate={{ width: `${r.pct}%` }}
                      transition={{ duration: 1.1, delay: 0.8 + i * 0.12, ease }}
                    />
                  </div>
                  <span className="w-9 text-right font-mono text-xs tabular-nums text-ink-2">{r.pct}%</span>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.96]);
  return (
    <section ref={ref} className="relative mx-auto max-w-6xl px-6 pb-24 pt-20 md:pt-28">
      <div className="mx-auto max-w-3xl text-center">
        <motion.p
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}
          className="mx-auto inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-2"
        >
          <span className="size-1.5 rounded-full bg-primary" /> Free and open source, built for college societies
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.08, ease }}
          className="mt-6 font-display text-5xl leading-[1.04] tracking-normal sm:text-7xl"
        >
          One calm place for everything your team is doing
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.18, ease }}
          className="mx-auto mt-6 max-w-xl text-base text-ink-2 sm:text-lg"
        >
          Assign tasks, track progress, plan the day and keep notes. Everyone sees how the society is doing, without a single status meeting.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.28, ease }}
          className="mt-9 flex justify-center"
        >
          <GoogleButton />
        </motion.div>
      </div>
      <motion.div
        style={{ y, scale }}
        initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.35, ease }}
        className="mx-auto mt-16 max-w-4xl"
      >
        <Mockup />
      </motion.div>
    </section>
  );
}

const features = [
  { icon: CheckSquare, title: "Tasks with real progress", body: "Assign one task to several people. Each updates their own share, and the overall percentage is the average.", span: "md:col-span-2" },
  { icon: CalendarCheck, title: "A daily check-in", body: "Plan the day, log what got done and keep a streak, in under a minute.", span: "" },
  { icon: FileText, title: "Private pages, shared on purpose", body: "Notes are private until you share them. Give a teammate view or edit access, nothing more.", span: "" },
  { icon: LayoutDashboard, title: "A dashboard that reads itself", body: "Who is on track, who is overdue and how the week is going, drawn from the work itself.", span: "md:col-span-2" },
  { icon: BellRing, title: "Reminders that reach you", body: "A morning digest by email and push, and a nudge before deadlines.", span: "" },
  { icon: Radar, title: "Conflict radar", body: "Spot open pull requests that touch the same files before they collide.", span: "md:col-span-2" },
];

export function Features() {
  return (
    <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-24">
      <Reveal className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-widest text-ink-3">Features</p>
        <h2 className="mt-3 font-display text-4xl leading-tight tracking-normal sm:text-5xl">Everything a society needs, nothing it does not</h2>
      </Reveal>
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {features.map(({ icon: Icon, title, body, span }, i) => (
          <Reveal key={title} delay={(i % 3) * 0.07} className={span}>
            <motion.div
              whileHover={{ y: -3 }} transition={{ duration: 0.25, ease }}
              className="h-full rounded-2xl border border-line bg-surface p-6 transition-shadow duration-300 hover:shadow-[0_20px_40px_-24px_rgb(0_0_0/0.25)]"
            >
              <span className="grid size-9 place-items-center rounded-lg bg-primary-soft text-primary"><Icon className="size-4.5" strokeWidth={1.5} /></span>
              <h3 className="mt-5 text-base font-medium tracking-tight">{title}</h3>
              <p className="mt-2 text-sm text-ink-2">{body}</p>
            </motion.div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function Stats() {
  const items = [
    { n: 8, label: "tables, every one locked by row-level security" },
    { n: 6, label: "tools in one place: tasks, day, pages, dashboard, reminders, radar" },
    { n: 100, suffix: "%", label: "free and open source under MIT" },
  ];
  return (
    <section className="border-y border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 sm:grid-cols-3">
        {items.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.08}>
            <p className="font-display text-6xl tracking-normal tabular-nums"><CountUp to={s.n} suffix={s.suffix} /></p>
            <p className="mt-2 max-w-[24ch] text-sm text-ink-2">{s.label}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const steps = [
  ["01", "Sign in with Google", "No passwords, no invites to chase. Your first sign-in creates your profile."],
  ["02", "Admins assign the work", "Create a task, pick the people, add the Meet and Docs links."],
  ["03", "Everyone updates their part", "Progress rolls up on its own, so the dashboard is always current."],
];

export function Steps() {
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-24">
      <Reveal className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-widest text-ink-3">How it works</p>
        <h2 className="mt-3 font-display text-4xl leading-tight tracking-normal sm:text-5xl">Set up in the time it takes to sign in</h2>
      </Reveal>
      <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
        {steps.map(([n, t, b], i) => (
          <Reveal key={n} delay={i * 0.09} className="bg-surface">
            <div className="h-full p-7">
              <span className="font-mono text-xs text-primary">{n}</span>
              <h3 className="mt-6 text-lg font-medium tracking-tight">{t}</h3>
              <p className="mt-2 text-sm text-ink-2">{b}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function Cta() {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-24">
      <Reveal>
        <div className="rounded-3xl bg-ink px-8 py-16 text-center text-canvas sm:py-20">
          <h2 className="mx-auto max-w-2xl font-display text-4xl leading-tight tracking-normal sm:text-5xl">Give your team a workspace it will actually use</h2>
          <p className="mx-auto mt-4 max-w-md text-sm text-canvas/70">Sign in with Google and your society is running in a minute.</p>
          <div className="mt-8 flex justify-center">
            <Link href="/login" className="inline-flex h-11 items-center rounded-lg bg-canvas px-6 text-sm font-medium text-ink transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98]">
              Get started
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-ink-3 sm:flex-row">
        <span>Team Workspace · MIT licensed</span>
        <a href="https://github.com/monish-1123/TEAM-WORKSPACE" className="transition-colors hover:text-ink">GitHub</a>
      </div>
    </footer>
  );
}
