import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "./db";
import { assignments, courses } from "./db/schema";
import { CanvasError } from "./canvas-error";
import { DEFAULT_CANVAS_FILTERS, type CanvasFilters } from "./canvas-shared";

const PAGE_LIMIT = 100;
const MAX_PAGES = 30;
const REQUEST_TIMEOUT_MS = 25_000;

const DAY_MS = 86_400_000;
/** Keep assignments due up to a week ago so a missed task doesn't vanish. */
const PAST_DUE_GRACE_MS = 7 * DAY_MS;
/** Renew when the personal access token has three days left. */
const ROTATE_WINDOW_MS = 3 * DAY_MS;
const ROTATION_LIFETIME_MS = 30 * DAY_MS;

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

export type CanvasImportSummary = { courses: number; assignments: number; removed: number };

export type CanvasTokenInfo = { expiresAt: Date | null; scopes: string[] | null };

export type CanvasTokenRefresh = {
  token: string;
  expiresAt: Date | null;
  scopes: string[] | null;
  rotated: boolean;
  warning?: string;
};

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

async function canvasFetch(
  url: string,
  token: string,
  init: { method?: string; body?: string } = {},
): Promise<Response> {
  try {
    return await fetch(url, {
      method: init.method ?? "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body,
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

async function canvasPost<T>(url: string, token: string, body: unknown): Promise<T> {
  const response = await canvasFetch(url, token, {
    method: "POST",
    body: JSON.stringify(body),
  });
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

type CanvasTokenMetadata = {
  expires_at?: string | null;
  scopes?: unknown;
  workflow_state?: string;
  token?: string | null;
  visible_token?: string | null;
};

/**
 * Canvas token hints are the first five characters. This endpoint can be
 * blocked by an institution; in that case we simply don't know the expiry.
 */
async function readTokenMetadata(
  baseUrl: string,
  token: string,
): Promise<{ expiresAt: Date | null; scopes: string[] } | null> {
  const hint = token.slice(0, 5);
  if (hint.length < 5) return null;

  try {
    const data = await canvasGet<CanvasTokenMetadata>(
      `${baseUrl}/api/v1/users/self/tokens/${encodeURIComponent(hint)}`,
      token,
    );

    if (data.workflow_state && data.workflow_state !== "active") return null;
    if (!Array.isArray(data.scopes) || !data.scopes.every((scope) => typeof scope === "string")) {
      return null;
    }

    return { expiresAt: toDate(data.expires_at), scopes: data.scopes as string[] };
  } catch (error) {
    // Restricted token management, older Canvas, or a transient error: proceed
    // without expiry information rather than blocking the import.
    if (error instanceof CanvasError) return null;
    throw error;
  }
}

export async function getCanvasTokenInfo(
  baseUrl: string,
  token: string,
): Promise<CanvasTokenInfo> {
  const metadata = await readTokenMetadata(baseUrl, token);
  return metadata ?? { expiresAt: null, scopes: null };
}

/**
 * Personal access tokens issued to students can be capped at 30 days. When one
 * is close to expiring, create a replacement with the same scopes and keep the
 * old one valid until it expires naturally. Best-effort: if the institution
 * blocks token creation, the current token is returned unchanged.
 */
export async function refreshCanvasToken(input: {
  baseUrl: string;
  token: string;
}): Promise<CanvasTokenRefresh> {
  const { baseUrl, token } = input;
  const metadata = await readTokenMetadata(baseUrl, token);

  if (!metadata) {
    return { token, expiresAt: null, scopes: null, rotated: false };
  }

  const { expiresAt, scopes } = metadata;
  if (!expiresAt) {
    return { token, expiresAt, scopes, rotated: false };
  }

  const remaining = expiresAt.getTime() - Date.now();
  if (remaining <= 0) {
    throw new CanvasError("Your Canvas token has expired. Reconnect Canvas in Settings.");
  }
  if (remaining > ROTATE_WINDOW_MS) {
    return { token, expiresAt, scopes, rotated: false };
  }

  try {
    const created = await canvasPost<CanvasTokenMetadata>(
      `${baseUrl}/api/v1/users/self/tokens`,
      token,
      {
        token: {
          purpose: "StudyStreak automatic renewal",
          expires_at: new Date(Date.now() + ROTATION_LIFETIME_MS).toISOString(),
          ...(scopes.length > 0 ? { scopes } : {}),
        },
      },
    );

    const replacement =
      (typeof created.token === "string" && created.token) ||
      (typeof created.visible_token === "string" && created.visible_token) ||
      null;
    const replacementExpiry = toDate(created.expires_at);
    const replacementScopes =
      Array.isArray(created.scopes) && created.scopes.every((scope) => typeof scope === "string")
        ? (created.scopes as string[])
        : null;

    const sameScopes =
      replacementScopes !== null &&
      replacementScopes.length === scopes.length &&
      scopes.every((scope) => replacementScopes.includes(scope));

    if (
      !replacement ||
      replacement.endsWith("...") ||
      !replacementExpiry ||
      replacementExpiry.getTime() <= Date.now() + ROTATE_WINDOW_MS ||
      created.workflow_state === "pending" ||
      !sameScopes
    ) {
      throw new Error("Canvas returned an unusable replacement token.");
    }

    return {
      token: replacement,
      expiresAt: replacementExpiry,
      scopes: replacementScopes,
      rotated: true,
    };
  } catch (error) {
    console.error("Canvas token rotation failed", error);
    return {
      token,
      expiresAt,
      scopes,
      rotated: false,
      warning:
        "Your Canvas token expires soon and couldn't be renewed automatically. Reconnect Canvas in Settings.",
    };
  }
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

/** Canvas only shows assignments that are still relevant to the student. */
function shouldImportAssignment(
  assignment: CanvasAssignment,
  filters: CanvasFilters,
  now: number,
): boolean {
  if (!assignment || typeof assignment.id !== "number" || !assignment.name) return false;
  if (assignment.published === false) return false;
  if (assignment.workflow_state === "unpublished" || assignment.workflow_state === "deleted") {
    return false;
  }

  // Completed work is history; only keep it when the student explicitly asks.
  if (toDate(assignment.submission?.submitted_at) && !filters.includeCompleted) {
    return false;
  }

  const dueAt = toDate(assignment.due_at);
  if (!dueAt) return filters.includeNoDueDate;

  return (
    dueAt.getTime() >= now - PAST_DUE_GRACE_MS &&
    dueAt.getTime() <= now + filters.upcomingDays * DAY_MS
  );
}

/**
 * One-way sync: Canvas courses + the assignments that match the student's
 * filters. Re-imports update by Canvas ID and remove Canvas items that are no
 * longer in the filter, so the app never accumulates stale history.
 */
export async function importCanvasData(input: {
  userId: string;
  baseUrl: string;
  token: string;
  filters?: CanvasFilters;
}): Promise<CanvasImportSummary> {
  const { userId, baseUrl, token } = input;
  const filters = input.filters ?? DEFAULT_CANVAS_FILTERS;
  const now = Date.now();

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
  if (canvasCourses.length === 0) return { courses: 0, assignments: 0, removed: 0 };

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
      const items = await canvasGetAll<CanvasAssignment>(
        `${baseUrl}/api/v1/courses/${course.id}/assignments?per_page=${PAGE_LIMIT}&include[]=submission`,
        token,
      );
      return { ok: true as const, items };
    } catch (error) {
      // A single unavailable course shouldn't sink the whole import.
      if (error instanceof CanvasError && (error.status === 403 || error.status === 404)) {
        return { ok: false as const, items: [] as CanvasAssignment[] };
      }
      throw error;
    }
  });

  const rowsByCanvasId = new Map<string, AssignmentInsert>();
  const syncedLocalCourseIds: string[] = [];

  canvasCourses.forEach((course, index) => {
    const list = assignmentLists[index];
    const courseId = localCourseIdByCanvasId.get(String(course.id)) ?? null;
    if (list.ok && courseId) syncedLocalCourseIds.push(courseId);

    for (const assignment of list.items) {
      if (!shouldImportAssignment(assignment, filters, now)) continue;

      const canvasAssignmentId = String(assignment.id);
      rowsByCanvasId.set(canvasAssignmentId, {
        userId,
        courseId,
        title: assignment.name!.trim().slice(0, 200),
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

  let removed = 0;

  if (syncedLocalCourseIds.length > 0) {
    const existing = await db
      .select({ id: assignments.id, canvasAssignmentId: assignments.canvasAssignmentId })
      .from(assignments)
      .where(
        and(
          eq(assignments.userId, userId),
          inArray(assignments.courseId, syncedLocalCourseIds),
          isNotNull(assignments.canvasAssignmentId),
        ),
      );

    const keep = new Set(rowsByCanvasId.keys());
    const staleIds = existing
      .filter((row) => row.canvasAssignmentId && !keep.has(row.canvasAssignmentId))
      .map((row) => row.id);

    for (const batch of chunk(staleIds, 50)) {
      await db.delete(assignments).where(inArray(assignments.id, batch));
    }

    removed = staleIds.length;
  }

  return { courses: canvasCourses.length, assignments: rows.length, removed };
}

/**
 * Remove Canvas-linked assignments that fall outside the current import filters.
 * Useful after changing filters or for cleaning up a previous import while
 * Canvas is disconnected. Manual assignments are never touched.
 */
export async function cleanupCanvasAssignments(input: {
  userId: string;
  filters?: CanvasFilters;
}): Promise<number> {
  const filters = input.filters ?? DEFAULT_CANVAS_FILTERS;
  const now = Date.now();

  const rows = await db
    .select({ id: assignments.id, dueAt: assignments.dueAt, completedAt: assignments.completedAt })
    .from(assignments)
    .where(and(eq(assignments.userId, input.userId), isNotNull(assignments.canvasAssignmentId)));

  const staleIds = rows
    .filter((row) => {
      if (row.completedAt) return !filters.includeCompleted;
      if (!row.dueAt) return !filters.includeNoDueDate;

      const due = row.dueAt.getTime();
      return due < now - PAST_DUE_GRACE_MS || due > now + filters.upcomingDays * DAY_MS;
    })
    .map((row) => row.id);

  for (const batch of chunk(staleIds, 50)) {
    await db.delete(assignments).where(inArray(assignments.id, batch));
  }

  return staleIds.length;
}
