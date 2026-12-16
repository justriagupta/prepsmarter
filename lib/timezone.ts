import { headers } from "next/headers";

function fallbackTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

function isValidTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

/**
 * The student's IANA timezone, so "today" for streaks and goals matches the
 * clock on their phone. Vercel fills this header from the request IP; local
 * development falls back to the machine's timezone.
 */
export async function requestTimeZone(): Promise<string> {
  try {
    const store = await headers();
    const timeZone = store.get("x-vercel-ip-timezone");
    if (timeZone && isValidTimeZone(timeZone)) return timeZone;
  } catch {
    // headers() is only available during a request; fall through.
  }
  return fallbackTimeZone();
}
