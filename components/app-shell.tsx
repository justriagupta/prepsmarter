"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Flame,
  GraduationCap,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Settings,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { streakTier, type StreakSummary } from "@/lib/streak";

const NAV = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    iconClass: "text-indigo-500",
    active: "bg-indigo-50 text-indigo-700",
    activeText: "text-indigo-600",
  },
  {
    href: "/assignments",
    label: "Assignments",
    icon: ListChecks,
    iconClass: "text-sky-500",
    active: "bg-sky-50 text-sky-700",
    activeText: "text-sky-600",
  },
  {
    href: "/courses",
    label: "Courses",
    icon: GraduationCap,
    iconClass: "text-emerald-500",
    active: "bg-emerald-50 text-emerald-700",
    activeText: "text-emerald-600",
  },
  {
    href: "/flashcards",
    label: "Flashcards",
    icon: Layers,
    iconClass: "text-amber-500",
    active: "bg-amber-50 text-amber-700",
    activeText: "text-amber-600",
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
    iconClass: "text-stone-500",
    active: "bg-stone-100 text-stone-800",
    activeText: "text-stone-700",
  },
];

export function AppShell({
  user,
  streak,
  children,
}: {
  user: { name: string; email: string };
  streak: StreakSummary;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  // Quizzes and study sessions have their own close button. Removing the
  // surrounding chrome keeps the card, answers, and rating buttons centered
  // and gives a phone screen back the height it needs.
  const immersive =
    pathname.endsWith("/quiz") || pathname.endsWith("/study") || pathname === "/challenge";
  const initial = user.name.trim().charAt(0).toUpperCase() || "?";
  const tier = streakTier(streak.current);
  const flameTone =
    tier.key === "wildfire"
      ? "fill-rose-500/30 text-rose-500"
      : tier.key === "blaze"
        ? "fill-orange-400/30 text-orange-600"
        : tier.key === "ember"
          ? "text-orange-500"
          : "text-stone-400";

  async function signOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-dvh overflow-x-clip">
      {!immersive && (
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-stone-200/80 bg-white/80 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center gap-2 px-6">
          <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-500 text-white shadow-lg shadow-indigo-600/25">
            <Flame className="size-4.5" />
          </span>
          <span className="text-base font-semibold tracking-tight">PrepSmarter</span>
        </div>

        <nav className="flex flex-col gap-1 px-3">
          {NAV.map(({ href, label, icon: Icon, iconClass, active }) => {
            const current = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  current ? active : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                }`}
              >
                <Icon className={`size-4.5 ${current ? "" : iconClass}`} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 px-3">
          <div className="rounded-xl border border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-700">
              <Flame className={`size-3.5 ${flameTone}`} />
              {streak.current === 0
                ? "No streak yet"
                : `${streak.current} day${streak.current === 1 ? "" : "s"} strong`}
            </div>
            <p className="mt-0.5 text-xs text-orange-600/70">
              {streak.studiedToday
                ? "Studied today ✓"
                : streak.current === 0
                  ? "Study today to start one"
                  : "Study today to extend it"}
            </p>
          </div>
        </div>

        <div className="mt-auto flex items-center gap-3 border-t border-stone-200 p-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-sm font-semibold text-white shadow-sm">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-stone-500">{user.email}</p>
          </div>
          <button
            onClick={signOut}
            className="rounded-lg p-2 text-stone-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>
      )}

      {!immersive && (
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-stone-200/80 bg-white/85 px-4 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-500 text-white shadow-sm shadow-indigo-600/25">
            <Flame className="size-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight">PrepSmarter</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 px-2.5 py-1 text-xs font-semibold text-orange-600">
            <Flame className={`size-3.5 ${flameTone}`} />
            {streak.current}
          </span>
          <button
            onClick={signOut}
            className="rounded-lg p-2 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
            aria-label="Sign out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </header>
      )}

      <main className={immersive ? "" : "lg:pl-64"}>
        <div
          className={`mx-auto w-full max-w-5xl px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10 ${
            immersive ? "pb-10" : "pb-24 lg:pb-12"
          }`}
        >
          {children}
        </div>
      </main>

      {!immersive && (
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-stone-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        {NAV.map(({ href, label, icon: Icon, iconClass, activeText }) => (
          <Link
            key={href}
            href={href}
            className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium ${
              isActive(href) ? activeText : "text-stone-500"
            }`}
          >
            <Icon className={`size-5 ${isActive(href) ? "" : iconClass}`} />
            {label}
          </Link>
        ))}
      </nav>
      )}
    </div>
  );
}
