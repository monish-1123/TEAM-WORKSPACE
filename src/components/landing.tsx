import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Check, Columns3, List, Repeat } from "lucide-react";
import { mainNav, workspaceNav } from "@/lib/nav";
import { Avatar } from "./avatar";
import { GoogleButton } from "./google-button";
import { ProgressBar } from "./progress-bar";
import { btnPrimary, btnQuiet } from "./ui";
import { APP_NAME } from "@/lib/names";

const repo = "https://github.com/monish-1123/TEAM-WORKSPACE";
const h2 = "text-3xl font-medium leading-tight tracking-tight sm:text-4xl";

const rows = [
  { t: "Hackathon landing page", due: "Fri", people: [["Aditi", 100], ["Rohan", 60]] },
  { t: "Workshop: intro to Git", due: "Mon", people: [["Karthik", 70], ["Sana", 40]] },
  { t: "Sponsor deck v2", due: "Wed", people: [["Meera", 100], ["Dev", 20], ["Aditi", 0]] },
  { t: "Club inventory sheet", due: "Done", repeat: true, people: [["Sana", 100]] },
].map((r) => {
  const parts = (r.people as [string, number][]).map(([name, progress]) => ({ name, progress }));
  return { ...r, parts, value: Math.round(parts.reduce((sum, p) => sum + p.progress, 0) / parts.length) };
});

const stall = [
  { name: "Aditi", progress: 100, note: "Stall booked" },
  { name: "Rohan", progress: 100, note: "Posters printed" },
  { name: "Meera", progress: 60, note: "Waiting for the shirts" },
  { name: "Dev", progress: 10, note: "Making the volunteer list" },
];

const features = [
  ["List, board or calendar", "See the same tasks by date, by status or on a month. A task can come back every day, week or month."],
  ["What to do next", "Home lists your own tasks and the ones your teams gave you, with what is due at the top."],
  ["A summary at the time you pick", "By email or push: what is overdue, due today and in progress."],
  ["Pages stay private until you share", "Write notes for yourself, then let a teammate view or edit them. You can bring back any of the last 30 versions."],
  ["A one-minute check-in", "Write what you plan to do, then what got done."],
  ["A space of your own", "Personal tasks and pages live apart from your teams. Only you can open them."],
];

const steps = [
  ["1", "Sign in with Google", "There is no new password. Your first sign-in creates your profile."],
  ["2", "Add a task", "Name it, pick who is on it and set a due date. Add the Meet or Docs link."],
  ["3", "Update your part", "Move your piece of the bar as you go. The others see it without asking."],
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold">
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
  const [tasks, pages] = workspaceNav("sample");
  const side = "flex h-8 items-center gap-2 rounded-md px-2 text-xs text-ink-2";
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface text-left shadow-lg" aria-hidden>
      <div className="grid sm:grid-cols-[180px_1fr] lg:grid-cols-[180px_1fr_168px]">
        <div className="hidden flex-col gap-0.5 border-r border-line bg-sidebar p-3 sm:flex">
          {mainNav.slice(0, 3).map(({ icon: Icon, label }) => <div key={label} className={side}><Icon className="size-4" strokeWidth={1.5} /> {label}</div>)}
          <p className="section-label mt-5 px-2 pb-1">Coding society</p>
          <div className={`${side} bg-selected font-medium text-ink`}><tasks.icon className="size-4" strokeWidth={1.5} /> {tasks.label}</div>
          <div className={side}><pages.icon className="size-4" strokeWidth={1.5} /> {pages.label}</div>
          {["Events", "Sponsors"].map((x) => <div key={x} className={side}><span className="w-4 text-center">#</span> {x}</div>)}
        </div>
        <div className="p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-2xl font-medium">Tasks</p>
            <div className="flex gap-1 text-xs text-ink-2">
              {([["List", List], ["Board", Columns3], ["Calendar", CalendarDays]] as const).map(([label, Icon], i) => (
                <span key={label} className={`flex h-7 items-center gap-1.5 rounded-md px-2 ${i === 0 ? "bg-selected font-medium text-ink" : ""}`}><Icon className="size-3.5" strokeWidth={1.5} /> {label}</span>
              ))}
            </div>
          </div>
          <p className="mt-1 text-xs text-ink-3">Sample list · 3 open, 1 done</p>
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {rows.map((r) => (
              <li key={r.t} className="space-y-2 py-3">
                <div className="flex items-center gap-3">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{r.t}</span>
                  {r.repeat && <Repeat className="size-3.5 text-ink-3" strokeWidth={1.5} />}
                  <span className="flex -space-x-1.5">{r.parts.map((p) => <span key={p.name} className="rounded-full ring-2 ring-surface"><Avatar name={p.name} url={null} size={20} /></span>)}</span>
                  <span className="w-9 text-right text-xs text-ink-2">{r.due}</span>
                </div>
                <ProgressBar value={r.value} parts={r.parts} />
              </li>
            ))}
          </ul>
        </div>
        <div className="hidden border-l border-line bg-sidebar p-3 lg:block">
          <p className="section-label px-2 pb-1">Members</p>
          {["Aditi", "Rohan", "Karthik", "Meera", "Sana", "Dev"].map((n, i) => (
            <div key={n} className={side}>
              <span className="relative"><Avatar name={n} url={null} size={20} />{i % 2 === 0 && <span className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-sidebar bg-[#178045] dark:bg-[#3ecf6e]" />}</span>
              {n}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** One shared task, with each person under their own piece of the bar: what this app does that a plain list does not. */
function SharedTask() {
  return (
    <figure className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-medium">Set up the fest stall</span>
        <span className="text-xs text-ink-2">2 of 4 done</span>
      </figcaption>
      <ul className="mt-6 grid grid-cols-2 gap-x-1 gap-y-6 sm:grid-cols-4">
        {stall.map((p) => (
          <li key={p.name}>
            <div className="h-2 overflow-hidden rounded-full bg-track"><div className={`h-full rounded-full ${p.progress === 100 ? "bg-success" : "bg-primary"}`} style={{ width: `${p.progress}%` }} /></div>
            <div className="mt-3 flex items-center gap-2 text-sm font-medium"><Avatar name={p.name} url={null} size={24} /> {p.name}</div>
            <p className="mt-1 pr-3 text-xs text-ink-2">{p.note}</p>
            <p className="mt-1 font-mono text-xs tabular-nums text-ink-3">{p.progress}%</p>
          </li>
        ))}
      </ul>
    </figure>
  );
}

// The photo does not change with the theme, so the text colours over it are fixed.
export function Hero() {
  return (
    <section className="relative overflow-hidden bg-linear-to-r from-[#8190a8] to-[#99a8be] text-[#15142a]">
      <Image src="/octopus.jpg" alt="A frazzled cartoon octopus juggling two phones, two laptops and coffee" width={2400} height={1600} preload sizes="(max-width: 640px) 160vw, 100vw" className="absolute bottom-0 left-[-30%] h-auto w-[160%] max-w-none [mask-image:linear-gradient(transparent,black_22%)] sm:left-0 sm:w-full" />
      <div className="relative mx-auto max-w-4xl px-6 pt-14 pb-[82vw] text-center sm:pb-[50vw]">
        <p className="rise text-sm font-medium">Free and open source, for college societies</p>
        <h1 className="rise mt-3 text-balance text-5xl font-semibold leading-[1.05] tracking-tight sm:text-7xl" style={{ animationDelay: "120ms" }}>
          Your society is not an octopus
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
      <div className="grid items-center gap-10 lg:grid-cols-[2fr_3fr]">
        <div>
          <h2 className={h2}>One task, several people, no guessing</h2>
          <p className="mt-4 max-w-md text-ink-2">Everyone on a task gets their own piece of its bar. You see who is done and who needs a hand, and not only an average.</p>
        </div>
        <SharedTask />
      </div>
      <dl className="mt-16 divide-y divide-line border-y border-line">
        {features.map(([title, body]) => (
          <div key={title} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[18rem_1fr]">
            <dt className="font-medium">{title}</dt>
            <dd className="text-sm leading-6 text-ink-2">{body}</dd>
          </div>
        ))}
      </dl>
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
            <span className="grid size-6 place-items-center rounded-md bg-sunken text-xs font-medium">{n}</span>
            <h3 className="mt-4 text-base font-medium">{t}</h3>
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
