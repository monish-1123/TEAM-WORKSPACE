import Image from "next/image";
import Link from "next/link";
import { Bell, Check, Columns3, House, LockKeyhole, SunMedium, User } from "lucide-react";
import { barColor } from "@/lib/progress";
import { Avatar } from "./avatar";
import { DemoVideo } from "./demo-video";
import { GoogleButton } from "./google-button";
import { btn, btnQuiet } from "./ui";
import { APP_NAME } from "@/lib/names";

const repo = "https://github.com/monish-1123/TEAM-WORKSPACE";
const h2 = "text-3xl font-medium leading-tight tracking-tight sm:text-4xl";

const stall = [
  { name: "Aditi", progress: 100, note: "Stall booked" },
  { name: "Rohan", progress: 100, note: "Posters printed" },
  { name: "Meera", progress: 60, note: "Waiting for the shirts" },
  { name: "Dev", progress: 10, note: "Making the volunteer list" },
];

const features = [
  [Columns3, "bg-tag-blue text-tag-blue-fg", "List, board or calendar", "See the same tasks by date, by status or on a month. A task can come back every day, week or month."],
  [House, "bg-tag-orange text-tag-orange-fg", "What to do next", "Home lists your own tasks and the ones your teams gave you, with what is due at the top."],
  [Bell, "bg-tag-red text-tag-red-fg", "A summary at the time you pick", "By email or push: what is overdue, due today and in progress."],
  [LockKeyhole, "bg-tag-purple text-tag-purple-fg", "Pages stay private until you share", "Write notes for yourself, then let a teammate view or edit them. You can bring back any of the last 30 versions."],
  [SunMedium, "bg-tag-yellow text-tag-yellow-fg", "A one-minute check-in", "Write what you plan to do, then what got done."],
  [User, "bg-tag-green text-tag-green-fg", "A space of your own", "Personal tasks and pages live apart from your teams. Only you can open them."],
] as const;

const steps = [
  ["1", "Sign in with Google", "There is no new password. Your first sign-in creates your profile."],
  ["2", "Add a task", "Name it, pick who is on it and set a due date. Add the Meet or Docs link."],
  ["3", "Update your part", "Move your piece of the bar as you go. The others see it without asking."],
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold">
      <span className="grid size-6 place-items-center rounded-md bg-dusk-indigo text-dusk-amber"><Check className="size-3.5" strokeWidth={3} aria-hidden /></span>
      {APP_NAME}
    </Link>
  );
}

export function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas">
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
            <div className="h-2 overflow-hidden rounded-full bg-track"><div className={`h-full rounded-full ${barColor(p.progress)}`} style={{ width: `${p.progress}%` }} /></div>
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
    <section className="relative overflow-hidden bg-linear-to-r from-[#8190a8] to-[#99a8be] text-dusk-ink">
      <Image src="/octopus.jpg" alt="A frazzled cartoon octopus juggling two phones, two laptops and coffee" width={2400} height={1600} preload sizes="(max-width: 640px) 160vw, 100vw" className="absolute bottom-0 left-[-30%] h-auto w-[160%] max-w-none [mask-image:linear-gradient(transparent,black_22%)] sm:left-0 sm:w-full" />
      <div className="relative mx-auto max-w-4xl px-6 pt-14 pb-[82vw] text-center sm:pb-[50vw]">
        <p className="rise text-sm font-medium">Free and open source, for college societies</p>
        <h1 className="rise mt-3 text-balance text-5xl font-semibold leading-[1.05] tracking-tight sm:text-7xl" style={{ animationDelay: "120ms" }}>
          Your society is not an octopus
        </h1>
        <p className="rise mx-auto mt-5 max-w-xl text-base font-medium sm:text-lg" style={{ animationDelay: "240ms" }}>
          Give every task a name and a date. See who is doing what, without another status meeting.
        </p>
        <div className="rise mt-7 flex justify-center [&_button]:bg-dusk-indigo! [&_button]:text-white!" style={{ animationDelay: "360ms" }}><GoogleButton /></div>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <>
    <section className="bg-dusk-indigo py-16 sm:py-24"><div className="mx-auto max-w-5xl px-6"><DemoVideo /></div></section>
    <section id="features" className="mx-auto max-w-5xl scroll-mt-14 px-6 py-20 sm:py-28">
      <div className="grid items-center gap-10 lg:grid-cols-[2fr_3fr]">
        <div>
          <h2 className={h2}>One task, several people, no guessing</h2>
          <p className="mt-4 max-w-md text-ink-2">Everyone on a task gets their own piece of its bar. You see who is done and who needs a hand, and not only an average.</p>
        </div>
        <SharedTask />
      </div>
      <dl className="mt-16 divide-y divide-line border-y border-line">
        {features.map(([Icon, tint, title, body]) => (
          <div key={title} className="grid items-center gap-x-8 gap-y-2 py-4 sm:grid-cols-[21rem_1fr]">
            <dt className="flex items-center gap-3 font-medium"><span className={`grid size-9 shrink-0 place-items-center rounded-md ${tint}`}><Icon className="size-[18px]" strokeWidth={1.75} aria-hidden /></span>{title}</dt>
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
    <section id="how" className="scroll-mt-14 bg-tag-blue py-20 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
      <h2 className={h2}>How to start</h2>
      <ol className="mt-10 grid gap-8 md:grid-cols-3">
        {steps.map(([n, t, b]) => (
          <li key={n}>
            <span className="grid size-8 place-items-center rounded-md bg-dusk-amber text-sm font-medium text-dusk-ink">{n}</span>
            <h3 className="mt-4 text-base font-medium">{t}</h3>
            <p className="mt-1.5 text-sm text-ink-2">{b}</p>
          </li>
        ))}
      </ol>
      </div>
    </section>
  );
}

export function Cta() {
  return (
    <section className="bg-dusk-amber px-6 py-20 text-center text-dusk-ink sm:py-24">
      <h2 className={`${h2} mx-auto max-w-xl`}>Put your next event on one list</h2>
      <p className="mt-4">Sign in with Google and add your first task.</p>
      <Link href="/login" className={`${btn} mt-8 h-11 bg-dusk-indigo px-6 text-white hover:bg-dusk-indigo/90`}>Sign in</Link>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bg-dusk-indigo text-white/80">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm sm:flex-row">
        <span>{APP_NAME} · MIT licensed</span>
        <a href={repo} className="hover:text-white hover:underline">GitHub</a>
      </div>
    </footer>
  );
}
