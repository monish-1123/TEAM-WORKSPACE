import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, Bell, Check, House, Repeat, SunMedium, User } from "lucide-react";
import { Avatar } from "./avatar";
import { DemoVideo } from "./demo-video";
import { GoogleButton } from "./google-button";
import { RichText } from "./rich-text";
import { btn, btnQuiet } from "./ui";
import { APP_NAME } from "@/lib/names";
import { fromMarkdown } from "@/lib/page-store";

const repo = "https://github.com/monish-1123/TEAM-WORKSPACE";
const h2 = "font-display text-balance text-[2rem] font-semibold leading-[1.1] tracking-tight sm:text-[2.75rem]";

const notes = `Everyone is in for Saturday. Before then:

- [x] Book the hall
- [x] Confirm the sound system
- [ ] Send the sponsors their stall numbers

| Time | What | Who |
| --- | --- | --- |
| 9:30 | Set up the stalls | Dev, Sana |
| 11:00 | Opening | Aditi |
| 16:00 | Prizes | Rohan |`;

const features = [
  [House, "bg-tag-orange text-tag-orange-fg", "What to do next", "Home lists your own tasks and the ones your teams gave you, with what is due at the top."],
  [Bell, "bg-tag-red text-tag-red-fg", "A summary at the time you pick", "By email or push: what is overdue, due today and in progress."],
  [Repeat, "bg-tag-blue text-tag-blue-fg", "Tasks that come back", "Every day, on weekdays, every week or every month. The next one appears when everyone on it is done."],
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
        <Link href="/login" className={`${btnQuiet} h-8 px-3.5 transition-[color,background-color,border-color,transform]! duration-200! hover:border-dusk-indigo hover:bg-dusk-indigo! hover:text-white!`}>Sign in</Link>
      </div>
    </header>
  );
}

/** A page as the app shows it, with made-up notes. */
function SamplePage() {
  return (
    <figure className="rounded-xl border border-line bg-surface p-5 sm:p-7">
      <figcaption>
        <span className="block text-2xl font-semibold tracking-tight">Fest meeting notes</span>
        <span className="mt-1 block font-mono text-xs text-ink-3">Last edited 2 hours ago</span>
      </figcaption>
      <div className="mt-4 border-t border-line pt-4 [&>div]:text-sm"><RichText doc={fromMarkdown(notes)} /></div>
      <p className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-sm"><Avatar name="Meera" url={null} size={24} /> Shared with Meera <span className="ml-auto font-mono text-xs text-ink-3">can edit</span></p>
    </figure>
  );
}

// The photo does not change with the theme, so the text colours over it are fixed.
export function Hero() {
  return (
    <section className="relative overflow-hidden bg-linear-to-r from-[#8190a8] to-[#99a8be] text-white">
      <Image src="/octopus.jpg" alt="A frazzled cartoon octopus juggling two phones, two laptops and coffee" width={2400} height={1600} preload sizes="(max-width: 640px) 160vw, 100vw" className="absolute bottom-0 left-[-30%] h-auto w-[160%] max-w-none [mask-image:linear-gradient(transparent,black_22%)] sm:left-0 sm:w-full" />
      <div className="absolute inset-0 bg-[linear-gradient(var(--dusk-night)_240px,transparent_620px)]" aria-hidden />
      <div className="relative mx-auto max-w-4xl px-6 pt-14 pb-[82vw] text-center sm:pb-[50vw]">
        <p className="rise text-[15px] font-medium sm:text-base">Free and open source, for college societies</p>
        <h1 className="rise mt-3 text-balance font-display text-5xl font-semibold leading-[1.02] tracking-tight sm:text-7xl" style={{ animationDelay: "120ms" }}>
          Run your fest without <span className="text-dusk-amber">eight arms</span>
        </h1>
        <p className="rise mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-white/90 sm:text-lg" style={{ animationDelay: "240ms" }}>
          Split the work into tasks, pick who does each one and set a date. Everyone can see what is done and what is stuck.
        </p>
        <div className="rise mt-8 flex flex-wrap items-start justify-center gap-3" style={{ animationDelay: "360ms" }}>
          <GoogleButton />
          {/* amber spreads from behind the arrow, and a new arrow drops in */}
          <a href="#video" className="group relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-full border border-white/50 bg-dusk-night/40 px-6 text-base font-medium transition-[color,border-color,transform] duration-300 ease-[var(--ease-out)] hover:-translate-y-1 hover:border-dusk-amber hover:text-dusk-ink active:translate-y-0 active:scale-[0.98]">
            <span className="absolute right-6 size-4 scale-0 rounded-full bg-dusk-amber transition-transform duration-500 ease-in-out group-hover:scale-[20]" aria-hidden />
            <span className="relative text-white transition-colors duration-150 group-hover:text-dusk-ink group-hover:delay-150">Watch it work</span>
            <span className="relative size-4 overflow-hidden" aria-hidden>
              <ArrowDown className="size-4 transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-y-full" strokeWidth={2} />
              <ArrowDown className="absolute inset-0 size-4 -translate-y-full transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-y-0" strokeWidth={2} />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <>
    <section id="video" className="scroll-mt-14 bg-dusk-indigo py-16 sm:py-24"><div className="mx-auto max-w-5xl px-6"><DemoVideo /></div></section>
    <section id="features" className="mx-auto max-w-5xl scroll-mt-14 px-6 py-20 sm:py-28">
      <div className="grid items-center gap-10 lg:grid-cols-[2fr_3fr] [&>*]:min-w-0">
        <div>
          <h2 className={h2}>Notes that stay yours until you share them</h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-ink-2">Write meeting notes, plans and checklists. Share a page with a teammate to view or edit, and bring back any of the last 30 versions.</p>
        </div>
        <SamplePage />
      </div>
      <dl className="mt-16 divide-y divide-line border-y border-line">
        {features.map(([Icon, tint, title, body]) => (
          <div key={title} className="grid items-center gap-x-8 gap-y-2 py-4 sm:grid-cols-[21rem_1fr]">
            <dt className="flex items-center gap-3 text-base font-medium"><span className={`grid size-9 shrink-0 place-items-center rounded-md ${tint}`}><Icon className="size-[18px]" strokeWidth={1.75} aria-hidden /></span>{title}</dt>
            <dd className="text-base leading-relaxed text-ink-2">{body}</dd>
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
            <h3 className="mt-4 text-lg font-medium">{t}</h3>
            <p className="mt-1.5 text-base leading-relaxed text-ink-2">{b}</p>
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
      <p className="mt-4 text-base">Sign in with Google and add your first task.</p>
      <Link href="/login" className={`${btn} group mt-8 h-12 gap-0! rounded-full! bg-dusk-indigo px-7 text-base text-white shadow-[0_0_0_0_transparent] transition-[box-shadow,transform]! duration-300! hover:-translate-y-1 hover:shadow-[0_16px_28px_-10px_rgb(28_23_48/0.7)]`}>
        Sign in
        <span className="grid w-0 justify-items-end overflow-hidden transition-[width] duration-300 ease-[var(--ease-out)] group-hover:w-6" aria-hidden><ArrowRight className="size-4" strokeWidth={2} /></span>
      </Link>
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
