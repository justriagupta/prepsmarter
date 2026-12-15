import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CalendarCheck,
  Flame,
  Layers,
  Sparkles,
  Timer,
} from "lucide-react";
import { getSession } from "@/lib/session";

const FEATURES = [
  {
    icon: CalendarCheck,
    title: "Everything that's due, in one place",
    body: "Add courses and assignments once. See what's overdue, due today, and coming up without opening five different portals.",
    tint: "bg-sky-100 text-sky-600",
  },
  {
    icon: Flame,
    title: "A streak that means something",
    body: "Your streak grows when you actually study — finish an assignment or review cards — not when you merely log in.",
    tint: "bg-orange-100 text-orange-600",
  },
  {
    icon: Layers,
    title: "Flashcards with instant quizzes",
    body: "Build decks as you go, then turn any deck into a multiple-choice quiz using your own cards as distractors.",
    tint: "bg-violet-100 text-violet-600",
  },
  {
    icon: Timer,
    title: "Built for short sessions",
    body: "A five-minute review still counts. Small, repeatable study beats one caffeine-fueled night before the exam.",
    tint: "bg-emerald-100 text-emerald-600",
  },
];

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="min-h-dvh overflow-x-clip bg-stone-50">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-2">
          <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-500 text-white shadow-lg shadow-indigo-600/25">
            <Flame className="size-4.5" />
          </span>
          <span className="font-semibold tracking-tight">PrepSmarter</span>
        </div>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/login"
            className="hidden whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium text-stone-600 hover:bg-white min-[360px]:inline-flex sm:px-3"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="whitespace-nowrap rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-2 text-sm font-medium text-white shadow-sm shadow-indigo-600/25 hover:from-indigo-500 hover:to-violet-500 sm:px-3.5"
          >
            Get started
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <section className="relative py-16 text-center sm:py-24">
          <div className="pointer-events-none absolute left-1/2 top-0 -z-10 size-[34rem] -translate-x-1/2 rounded-full bg-gradient-to-br from-indigo-200/60 via-violet-200/50 to-fuchsia-200/50 blur-3xl" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white/70 px-3 py-1 text-xs font-medium text-indigo-700 backdrop-blur">
            <Sparkles className="size-3.5" />
            Built for students who are tired of forgetting
          </span>
          <h1 className="mx-auto mt-5 max-w-2xl text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
            Study smarter.{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-500 bg-clip-text text-transparent">
              Show up every day.
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pretty text-base text-stone-600 sm:text-lg">
            Track assignments, build a real study streak, and turn your notes into
            flashcards and quizzes that bring old material back before you forget it.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-5 text-sm font-medium text-white shadow-lg shadow-indigo-600/25 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-600/30 sm:w-auto"
            >
              Start studying free
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-stone-300 bg-white/80 px-5 text-sm font-medium text-stone-700 backdrop-blur transition-colors hover:bg-white sm:w-auto"
            >
              I already have an account
            </Link>
          </div>
        </section>

        <section className="grid gap-4 pb-16 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, body, tint }) => (
            <div
              key={title}
              className="group rounded-2xl border border-stone-200 bg-white/80 p-5 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-lg hover:shadow-stone-200/60"
            >
              <span
                className={`grid size-10 place-items-center rounded-xl shadow-sm transition-transform group-hover:scale-105 ${tint}`}
              >
                <Icon className="size-5" />
              </span>
              <h2 className="mt-3 font-medium">{title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-stone-600">{body}</p>
            </div>
          ))}
        </section>

        <section className="relative mb-16 overflow-hidden rounded-3xl bg-gradient-to-br from-stone-900 via-indigo-950 to-stone-900 px-6 py-10 text-center text-white sm:px-12">
          <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 -left-10 size-64 rounded-full bg-fuchsia-500/15 blur-3xl" />
          <Flame className="mx-auto size-8 text-orange-400" />
          <h2 className="mt-3 text-balance text-2xl font-semibold tracking-tight">
            The best time to start was the first day of class.
          </h2>
          <p className="mx-auto mt-2 max-w-md text-pretty text-sm text-stone-300">
            The second best time is today. Your first streak starts with one finished
            assignment.
          </p>
          <Link
            href="/signup"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-medium text-stone-900 hover:bg-stone-100"
          >
            Create your account
            <ArrowRight className="size-4" />
          </Link>
        </section>
      </main>

      <footer className="border-t border-stone-200 py-6 text-center text-xs text-stone-400">
        PrepSmarter · a small app for remembering things
      </footer>
    </div>
  );
}
