import Image from "next/image";
import Link from "next/link";
import { BellRing, CalendarCheck, Check, CheckSquare, FileText, LayoutDashboard, User } from "lucide-react";
import { GoogleButton } from "./google-button";
import { btnPrimary, btnQuiet } from "./ui";
import { APP_NAME } from "@/lib/names";

const repo = "https://github.com/monish-1123/TEAM-WORKSPACE";
const h2 = "text-3xl font-bold leading-tight tracking-tight sm:text-4xl";

const rows = [
  { t: "Hackathon landing page", who: "Aditi, Rohan", pct: 80, due: "Fri" },
  { t: "Workshop: intro to Git", who: "Karthik", pct: 55, due: "Mon" },
  { t: "Sponsor deck v2", who: "Meera, Dev", pct: 30, due: "Wed" },
  { t: "Club inventory sheet", who: "Sana", pct: 100, due: "Done" },
];

const features = [
  { icon: CheckSquare, title: "Tasks several people can share", body: "Put more than one person on a task. Each sets their own progress, and the task shows the average." },
  { icon: CalendarCheck, title: "A one-minute check-in", body: "Write what you plan to do, then what got done. Keep your streak going." },
  { icon: FileText, title: "Pages stay private until you share", body: "Write notes for yourself. Let a teammate view or edit a page when you want to." },
  { icon: LayoutDashboard, title: "See what is due", body: "Home lists your own tasks and the ones your teams gave you, soonest first." },
  { icon: BellRing, title: "Reminders before the deadline", body: "Get a morning summary by email or push, and a nudge when something is due soon." },
  { icon: User, title: "A space of your own", body: "Personal tasks and pages live apart from your teams. Only you can open them." },
];

const steps = [
  ["1", "Sign in with Google", "There is no new password. Your first sign-in creates your profile."],
  ["2", "Add a task", "Name it, pick who is on it and set a due date. Add the Meet or Docs link."],
  ["3", "Update your part", "Move your progress as you go. The task shows everyone's average."],
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
      <span className="grid size-6 place-items-center rounded-md bg-foreground text-background"><Check className="size-3.5" strokeWidth={3} aria-hidden /></span>
      {APP_NAME}
    </Link>
  );
}

export function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
        <Logo />
        <nav className="hidden items-center gap-7 text-sm text-ink-2 sm:flex" aria-label="Sections">
          <a href="#features" className="hover:text-ink">Features</a>
          <a href="#how" className="hover:text-ink">How it works</a>
          <a href={repo} className="hover:text-ink">Open source</a>
        </nav>
        <Link href="/login" className={`${btnQuiet} h-8 px-3.5`}>Sign in</Link>
      </div>
    </header>
  );
}

function Mockup() {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface text-left shadow-lg" aria-hidden>
      <div className="grid sm:grid-cols-[180px_1fr]">
        <div className="hidden flex-col gap-0.5 border-r border-line bg-sidebar p-3 sm:flex">
          {features.slice(0, 4).map(({ icon: Icon }, i) => (
            <div key={i} className={`flex h-8 items-center gap-2 rounded-md px-2 text-xs ${i === 0 ? "bg-selected font-medium text-ink" : "text-ink-2"}`}>
              <Icon className="size-3.5" strokeWidth={1.5} /> {["Tasks", "My day", "Pages", "Dashboard"][i]}
            </div>
          ))}
        </div>
        <div className="p-5 sm:p-8">
          <p className="text-2xl font-bold tracking-tight">Tasks</p>
          <p className="mt-1 text-xs text-ink-3">Sample list · 3 open, 1 done</p>
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {rows.map((r) => (
              <li key={r.t} className="grid grid-cols-[1fr_auto] items-center gap-4 py-3 sm:grid-cols-[1fr_8rem_3rem]">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{r.t}</p>
                  <p className="text-xs text-ink-3">{r.who}</p>
                </div>
                <div className="hidden h-1 overflow-hidden rounded-full bg-track sm:block">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${r.pct}%` }} />
                </div>
                <span className="text-right text-xs text-ink-2">{r.due}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

// The photo does not change with the theme, so the text colours over it are fixed.
export function Hero() {
  return (
    <section className="relative overflow-hidden bg-linear-to-r from-[#8190a8] to-[#99a8be] text-[#15142a]">
      <Image src="/octopus.jpg" alt="A frazzled cartoon octopus juggling two phones, two laptops and coffee" width={2400} height={1600} preload sizes="(max-width: 640px) 160vw, 100vw" className="absolute bottom-0 left-[-30%] h-auto w-[160%] max-w-none [mask-image:linear-gradient(transparent,black_22%)] sm:left-0 sm:w-full" />
      <div className="relative mx-auto max-w-4xl px-6 pt-14 pb-[82vw] text-center sm:pb-[50vw]">
        <p className="rise text-sm font-medium">Free and open source, for college societies</p>
        <h1 className="rise mt-3 text-balance text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-7xl" style={{ animationDelay: "120ms" }}>
          Your society is not an octopus.
        </h1>
        <p className="rise mx-auto mt-5 max-w-xl text-base font-medium sm:text-lg" style={{ animationDelay: "240ms" }}>
          Give every task a name and a date. See who is doing what, without another status meeting.
        </p>
        <div className="rise mt-7 flex justify-center [&_button]:bg-[#15142a]! [&_button]:text-white!" style={{ animationDelay: "360ms" }}><GoogleButton /></div>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <>
    <section className="mx-auto max-w-5xl px-6 py-20"><Mockup /></section>
    <section id="features" className="mx-auto max-w-5xl scroll-mt-14 border-t border-line px-6 py-20">
      <h2 className={`${h2} max-w-xl`}>What you get</h2>
      <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, body }) => (
          <li key={title} className="rounded-lg border border-line p-5">
            <Icon className="size-5" strokeWidth={1.5} aria-hidden />
            <h3 className="mt-4 text-base font-semibold">{title}</h3>
            <p className="mt-1.5 text-sm text-ink-2">{body}</p>
          </li>
        ))}
      </ul>
    </section>
    </>
  );
}

export function Steps() {
  return (
    <section id="how" className="mx-auto max-w-5xl scroll-mt-14 border-t border-line px-6 py-20">
      <h2 className={h2}>How to start</h2>
      <ol className="mt-10 grid gap-8 md:grid-cols-3">
        {steps.map(([n, t, b]) => (
          <li key={n}>
            <span className="grid size-6 place-items-center rounded-md bg-sunken text-xs font-semibold">{n}</span>
            <h3 className="mt-4 text-base font-semibold">{t}</h3>
            <p className="mt-1.5 text-sm text-ink-2">{b}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Cta() {
  return (
    <section className="border-t border-line bg-sidebar px-6 py-20 text-center">
      <h2 className={`${h2} mx-auto max-w-xl`}>Put your next event on one list</h2>
      <p className="mt-4 text-sm text-ink-2">Sign in with Google and add your first task.</p>
      <Link href="/login" className={`${btnPrimary} mt-8 inline-flex h-11 items-center px-6`}>Sign in</Link>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-ink-3 sm:flex-row">
        <span>{APP_NAME} · MIT licensed</span>
        <a href={repo} className="hover:text-ink">GitHub</a>
      </div>
    </footer>
  );
}
