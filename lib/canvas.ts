import { sql } from "drizzle-orm";
import { db } from "./db";
import { assignments, courses } from "./db/schema";
import { CanvasError } from "./canvas-error";

const PAGE_LIMIT = 100;
const MAX_PAGES = 30;
const REQUEST_TIMEOUT_MS = 25_000;

type CanvasCourse = {
  id?: number;
  name?: string;
  workflow_state?: string;
  access_restricted_by_date?: boolean;
};

type CanvasAssignment = {
  id?: number;
  name?: string;
  due_at?: string | null;
  html_url?: string | null;
  published?: boolean;
  workflow_state?: string;
  submission?: { submitted_at?: string | null; workflow_state?: string } | null;
};

type AssignmentInsert = typeof assignments.$inferInsert;

export type CanvasImportSummary = { courses: number; assignments: number };

/** Accept "school.instructure.com", a full URL, or a pasted Canvas page URL. */
export function normalizeCanvasBaseUrl(raw: string): string {
  const value = raw.trim();
  if (!value) throw new CanvasError("Enter your Canvas URL first.");

  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;

  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new CanvasError("That doesn't look like a URL. Try something like https://school.instructure.com");
  }

  if (url.username || url.password) {
    throw new CanvasError("Enter just the Canvas address, without a username or password.");
  }

  const local =
    url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "::1";
  if (url.protocol !== "https:" && !(local && process.env.NODE_ENV !== "production")) {
    throw new CanvasError("Use the https:// address of your Canvas site.");
  }

  return url.origin;
}

function httpError(status: number): CanvasError {
  if (status === 401 || status === 403) {
    return new CanvasError(
      "Canvas rejected that token. Create a new access token and try again.",
      status,
    );
  }
  if (status === 404) {
    return new CanvasError(
      "That URL doesn't look like a Canvas site. Use the address you visit to log in, for example https://school.instructure.com.",
      status,
    );
  }
  if (status === 429) {
    return new CanvasError("Canvas is rate-limiting this import. Wait a minute and try again.", status);
  }
  if (status >= 500) {
    return new CanvasError("Canvas is having trouble right now. Try again in a few minutes.", status);
  }
  return new CanvasError(`Canvas returned an error (HTTP ${status}).`, status);
}

async function canvasFetch(url: string, token: string): Promise<Response> {
  try {
    return await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    throw new CanvasError("Couldn't reach Canvas. Check the URL and your connection, then try again.");
  }
}

async function canvasGet<T>(url: string, token: string): Promise<T> {
  const response = await canvasFetch(url, token);
  if (!response.ok) throw httpError(response.status);
  return (await response.json()) as T;
}

function nextLink(header: string | null): string | null {
  if (!header) return null;
  const match = header.match(/<([^>]+)>\s*;\s*rel="next"/i);
  return match?.[1] ?? null;
}

async function canvasGetAll<T>(url: string, token: string): Promise<T[]> {
  const items: T[] = [];
  let next: string | null = url;

  for (let page = 0; next && page < MAX_PAGES; page++) {
    const response = await canvasFetch(next, token);
    if (!response.ok) throw httpError(response.status);

    const data = (await response.json()) as unknown;
    if (!Array.isArray(data)) {
      throw new CanvasError("Canvas returned an unexpected response. Try again.");
    }

    items.push(...(data as T[]));
    next = nextLink(response.headers.get("link"));
  }

  return items;
}

/** Confirm the token works before we store anything. */
export async function verifyCanvasToken(
  baseUrl: string,
  token: string,
): Promise<{ name: string }> {
  const profile = await canvasGet<{ name?: string }>(`${baseUrl}/api/v1/users/self`, token);
  return { name: profile.name?.trim() || "your Canvas account" };
}

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await fn(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

function toDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

/**
 * One-way import: Canvas courses + assignments into this app.
 *
 * Matching is by Canvas ID, so repeated imports update in place instead of
 * duplicating. Local completion state is never cleared by an import.
 */
export async function importCanvasData(input: {
  userId: string;
  baseUrl: string;
  token: string;
}): Promise<CanvasImportSummary> {
  const { userId, baseUrl, token } = input;

  const rawCourses = await canvasGetAll<CanvasCourse>(
    `${baseUrl}/api/v1/courses?enrollment_state=active&per_page=${PAGE_LIMIT}`,
    token,
  );

  const uniqueCourses = new Map<number, CanvasCourse>();
  for (const course of rawCourses) {
    if (!course || typeof course.id !== "number" || !course.name) continue;
    if (course.workflow_state === "deleted") continue;
    if (course.access_restricted_by_date) continue;
    uniqueCourses.set(course.id, course);
  }

  const canvasCourses = [...uniqueCourses.values()];
  if (canvasCourses.length === 0) return { courses: 0, assignments: 0 };

  const localCourseIdByCanvasId = new Map<string, string>();

  for (const course of canvasCourses) {
    const name = course.name!.trim().slice(0, 80);
    const [row] = await db
      .insert(courses)
      .values({ userId, name, canvasCourseId: String(course.id) })
      .onConflictDoUpdate({
        target: [courses.userId, courses.canvasCourseId],
        set: { name },
      })
      .returning({ id: courses.id });

    localCourseIdByCanvasId.set(String(course.id), row.id);
  }

  const assignmentLists = await mapLimit(canvasCourses, 3, async (course) => {
    try {
      return await canvasGetAll<CanvasAssignment>(
        `${baseUrl}/api/v1/courses/${course.id}/assignments?per_page=${PAGE_LIMIT}&include[]=submission`,
        token,
      );
    } catch (error) {
      // A single unavailable course shouldn't sink the whole import.
      if (error instanceof CanvasError && (error.status === 403 || error.status === 404)) {
        return [];
      }
      throw error;
    }
  });

  const rowsByCanvasId = new Map<string, AssignmentInsert>();

  canvasCourses.forEach((course, index) => {
    const courseId = localCourseIdByCanvasId.get(String(course.id)) ?? null;

    for (const assignment of assignmentLists[index] ?? []) {
      if (!assignment || typeof assignment.id !== "number" || !assignment.name) continue;
      if (assignment.published === false) continue;
      if (
        assignment.workflow_state === "unpublished" ||
        assignment.workflow_state === "deleted"
      ) {
        continue;
      }

      const canvasAssignmentId = String(assignment.id);
      rowsByCanvasId.set(canvasAssignmentId, {
        userId,
        courseId,
        title: assignment.name.trim().slice(0, 200),
        dueAt: toDate(assignment.due_at),
        completedAt: toDate(assignment.submission?.submitted_at),
        canvasAssignmentId,
        canvasUrl: assignment.html_url ?? null,
      });
    }
  });

  const rows = [...rowsByCanvasId.values()];

  for (const batch of chunk(rows, 40)) {
    await db
      .insert(assignments)
      .values(batch)
      .onConflictDoUpdate({
        target: [assignments.userId, assignments.canvasAssignmentId],
        set: {
          title: sql`excluded.title`,
          dueAt: sql`excluded.due_at`,
          courseId: sql`excluded.course_id`,
          canvasUrl: sql`excluded.canvas_url`,
          // Keep a local completion; otherwise adopt Canvas's submitted date.
          completedAt: sql`coalesce(${assignments.completedAt}, excluded.completed_at)`,
        },
      });
  }

  return { courses: canvasCourses.length, assignments: rows.length };
}
