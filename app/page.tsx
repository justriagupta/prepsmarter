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
  },
  {
    icon: Flame,
    title: "A streak that means something",
    body: "Your streak grows when you actually study — finish an assignment or review cards — not when you merely log in.",
  },
  {
    icon: Layers,
    title: "Flashcards with instant quizzes",
    body: "Build decks as you go, then turn any deck into a multiple-choice quiz using your own cards as distractors.",
  },
  {
    icon: Timer,
    title: "Built for short sessions",
    body: "A five-minute review still counts. Small, repeatable study beats one caffeine-fueled night before the exam.",
  },
];

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="min-h-dvh bg-stone-50">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-indigo-600 text-white">
            <Flame className="size-4.5" />
          </span>
          <span className="font-semibold tracking-tight">StudyStreak</span>
        </div>
        <nav className="flex items-center gap-2">
          <Link
            href="/login"
            className="rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-stone-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-stone-800"
          >
            Get started
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <section className="py-16 text-center sm:py-24">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            <Sparkles className="size-3.5" />
            Built for students who are tired of forgetting
          </span>
          <h1 className="mx-auto mt-5 max-w-2xl text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
            Study smarter. Show up every day.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pretty text-base text-stone-600 sm:text-lg">
            Track assignments, build a real study streak, and turn your notes into
            flashcards and quizzes that bring old material back before you forget it.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-medium text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-500"
            >
              Start studying free
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 items-center rounded-xl border border-stone-300 bg-white px-5 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50"
            >
              I already have an account
            </Link>
          </div>
        </section>

        <section className="grid gap-4 pb-16 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl border border-stone-200 bg-white p-5">
              <span className="grid size-9 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                <Icon className="size-4.5" />
              </span>
              <h2 className="mt-3 font-medium">{title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-stone-600">{body}</p>
            </div>
          ))}
        </section>

        <section className="mb-16 rounded-3xl bg-stone-900 px-6 py-10 text-center text-white sm:px-12">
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
        StudyStreak · a small app for remembering things
      </footer>
    </div>
  );
}
