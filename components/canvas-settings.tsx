"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Link2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import {
  connectCanvasAction,
  disconnectCanvasAction,
  importCanvasAction,
  type CanvasActionResult,
} from "@/app/actions";
import { buttonStyles } from "@/lib/ui";

type Busy = "connect" | "import" | "disconnect" | null;
type Feedback = { kind: "ok" | "error"; text: string } | null;

function FeedbackNote({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null;
  const good = feedback.kind === "ok";
  const Icon = good ? CheckCircle2 : AlertCircle;

  return (
    <p
      role="status"
      className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-sm ${
        good
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-rose-200 bg-rose-50 text-rose-800"
      }`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>{feedback.text}</span>
    </p>
  );
}

export function CanvasSettings({
  connected,
  baseUrl,
  lastImportedLabel,
  courseCount,
  assignmentCount,
}: {
  connected: boolean;
  baseUrl: string | null;
  lastImportedLabel: string | null;
  courseCount: number;
  assignmentCount: number;
}) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState<Busy>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  async function run(kind: Exclude<Busy, null>, action: () => Promise<CanvasActionResult>) {
    setBusy(kind);
    setFeedback(null);
    try {
      const result = await action();
      if (result.ok) {
        setFeedback({ kind: "ok", text: result.message });
        setToken("");
        router.refresh();
      } else {
        setFeedback({ kind: "error", text: result.error });
      }
    } catch {
      setFeedback({ kind: "error", text: "Something went wrong. Try again." });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <FeedbackNote feedback={feedback} />

      {connected && baseUrl ? (
        <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="size-3.5" />
                Canvas connected
              </span>
              <a
                href={baseUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 flex items-center gap-1.5 text-sm font-medium text-stone-800 hover:text-indigo-600"
              >
                {baseUrl.replace(/^https?:\/\//, "")}
                <ExternalLink className="size-3.5 text-stone-400" />
              </a>
            </div>

            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                if (
                  window.confirm(
                    "Disconnect Canvas? Your imported courses and assignments will stay.",
                  )
                ) {
                  void run("disconnect", disconnectCanvasAction);
                }
              }}
              className={buttonStyles({
                variant: "secondary",
                size: "sm",
                className: "disabled:opacity-60",
              })}
            >
              {busy === "disconnect" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Unplug className="size-3.5" />
              )}
              Disconnect
            </button>
          </div>

          <dl className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-stone-200/80 bg-white/80 px-3 py-2.5">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-400">
                Courses
              </dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums">{courseCount}</dd>
            </div>
            <div className="rounded-xl border border-stone-200/80 bg-white/80 px-3 py-2.5">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-400">
                Assignments
              </dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums">{assignmentCount}</dd>
            </div>
            <div className="rounded-xl border border-stone-200/80 bg-white/80 px-3 py-2.5">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-400">
                Last sync
              </dt>
              <dd className="mt-1 truncate text-xs font-medium text-stone-600">
                {lastImportedLabel ?? "Not yet"}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void run("import", importCanvasAction)}
              className={buttonStyles({
                size: "sm",
                className: "disabled:cursor-not-allowed disabled:opacity-60",
              })}
            >
              {busy === "import" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <RefreshCw className="size-3.5" />
              )}
              {busy === "import" ? "Importing…" : "Import now"}
            </button>
            <p className="text-xs text-stone-500">
              Re-imports update existing Canvas items instead of duplicating them.
            </p>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-100 to-fuchsia-100 text-indigo-600">
              <Link2 className="size-4.5" />
            </span>
            <div>
              <h2 className="text-sm font-semibold">Connect Canvas</h2>
              <p className="text-xs text-stone-500">
                Import your active courses and their assignments.
              </p>
            </div>
          </div>

          <form
            className="mt-4 flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (busy === null) void run("connect", () => connectCanvasAction({ baseUrl: url, token }));
            }}
          >
            <label className="flex flex-col gap-1 text-xs font-medium text-stone-600">
              Canvas address
              <input
                type="text"
                required
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://school.instructure.com"
                autoComplete="url"
                spellCheck={false}
                disabled={busy !== null}
                className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-stone-800 outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:bg-stone-50"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-stone-600">
              Access token
              <input
                type="password"
                required
                value={token}
                onChange={(event) => setToken(event.target.value)}
                placeholder="Paste the token Canvas gives you"
                autoComplete="off"
                spellCheck={false}
                disabled={busy !== null}
                className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-stone-800 outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:bg-stone-50"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs text-stone-500">
                <ShieldCheck className="size-3.5 text-emerald-500" />
                Encrypted before it is saved.
              </p>
              <button
                type="submit"
                disabled={busy !== null || !url.trim() || !token.trim()}
                className={buttonStyles({
                  size: "sm",
                  className: "disabled:cursor-not-allowed disabled:opacity-60",
                })}
              >
                {busy === "connect" ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Link2 className="size-3.5" />
                )}
                {busy === "connect" ? "Checking…" : "Connect Canvas"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-stone-200 bg-stone-50/60 p-5">
        <h2 className="text-sm font-semibold">How to get an access token</h2>
        <ol className="mt-3 space-y-2 text-sm text-stone-600">
          <li className="flex gap-2.5">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white text-[11px] font-semibold text-stone-500 ring-1 ring-stone-200">
              1
            </span>
            Open Canvas and go to <strong className="font-medium text-stone-800">Account → Settings</strong>.
          </li>
          <li className="flex gap-2.5">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white text-[11px] font-semibold text-stone-500 ring-1 ring-stone-200">
              2
            </span>
            Under <strong className="font-medium text-stone-800">Approved Integrations</strong>, choose{" "}
            <strong className="font-medium text-stone-800">New Access Token</strong>.
          </li>
          <li className="flex gap-2.5">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white text-[11px] font-semibold text-stone-500 ring-1 ring-stone-200">
              3
            </span>
            Name it StudyStreak and generate it. Copy the token — Canvas only shows it once.
          </li>
        </ol>
        <p className="mt-3 text-xs text-stone-500">
          StudyStreak only reads courses and assignments. It never changes anything in Canvas.
        </p>
      </section>
    </div>
  );
}
