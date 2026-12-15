"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Flame } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { SubmitButton } from "@/components/submit-button";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isSignup = mode === "signup";

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();

    const result = isSignup
      ? await authClient.signUp.email({ name, email, password })
      : await authClient.signIn.email({ email, password });

    if (result.error) {
      setError(result.error.message ?? "Something went wrong. Try again.");
      setPending(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-8 flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-500 text-white shadow-lg shadow-indigo-600/25">
          <Flame className="size-5" />
        </span>
        <span className="text-lg font-semibold tracking-tight">PrepSmarter</span>
      </Link>

      <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white/90 p-6 shadow-xl shadow-indigo-950/5 backdrop-blur">
        <h1 className="bg-gradient-to-r from-indigo-700 to-violet-700 bg-clip-text text-xl font-semibold tracking-tight text-transparent">
          {isSignup ? "Start your streak" : "Welcome back"}
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          {isSignup
            ? "Create an account and add your first assignment in under a minute."
            : "Sign in to see what's due and keep your streak alive."}
        </p>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
          {isSignup && (
            <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
              Name
              <input
                name="name"
                required
                autoComplete="name"
                placeholder="Alex Rivera"
                className="h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </label>
          )}

          <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
            Email
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@school.edu"
              className="h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
            Password
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={isSignup ? "new-password" : "current-password"}
              placeholder={isSignup ? "At least 8 characters" : "Your password"}
              className="h-10 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </label>

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
          )}

          <SubmitButton className="mt-1 w-full" size="md">
            {pending ? "One moment…" : isSignup ? "Create account" : "Sign in"}
          </SubmitButton>
        </form>

        <p className="mt-4 text-center text-sm text-stone-500">
          {isSignup ? (
            <>
              Already have an account?{" "}
              <Link href="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
                Sign in
              </Link>
            </>
          ) : (
            <>
              New here?{" "}
              <Link href="/signup" className="font-medium text-indigo-600 hover:text-indigo-500">
                Create an account
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
