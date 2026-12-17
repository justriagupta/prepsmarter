import Link from "next/link";
import { Brain, Layers } from "lucide-react";
import { DailyChallengeRunner } from "@/components/daily-challenge-runner";
import { getOrCreateDailyChallenge } from "@/lib/daily-challenge";
import { requireUser } from "@/lib/session";
import { requestTimeZone } from "@/lib/timezone";
import { buttonStyles } from "@/lib/ui";

export default async function ChallengePage() {
  const user = await requireUser();
  const timeZone = await requestTimeZone();
  const challenge = await getOrCreateDailyChallenge(user.id, timeZone);

  if (challenge.items.length === 0) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-xl items-center">
        <div className="w-full rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-100 to-fuchsia-100 text-indigo-600">
            <Brain className="size-7" />
          </span>
          <p className="mt-4 text-xs font-medium uppercase tracking-wider text-stone-400">
            Daily Challenge
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">
            Add a few cards to get started
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-stone-600">
            Your Daily Challenge pulls cards from every deck you have and mixes
            flashcards, multiple choice, fill in the blank, and matching.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/flashcards" className={buttonStyles({ variant: "primary" })}>
              <Layers className="size-4" />
              Add flashcards
            </Link>
            <Link href="/dashboard" className={buttonStyles({ variant: "secondary" })}>
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <DailyChallengeRunner
      day={challenge.day}
      items={challenge.items}
      initialCompleted={challenge.completed}
      initialCorrect={challenge.correct}
    />
  );
}
