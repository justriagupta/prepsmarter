"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { AiError, generateFlashcards, type GeneratedCard, type GenerationMode, type GenerationResult } from "@/lib/ai";
import { decryptToken, encryptToken } from "@/lib/canvas-crypto";
import { CanvasError } from "@/lib/canvas-error";
import {
  cleanupCanvasAssignments,
  getCanvasTokenInfo,
  importCanvasData,
  normalizeCanvasBaseUrl,
  refreshCanvasToken,
  verifyCanvasToken,
} from "@/lib/canvas";
import { sanitizeCanvasFilters, type CanvasFilters } from "@/lib/canvas-shared";
import { db } from "@/lib/db";
import {
  assignments,
  canvasAccounts,
  cardReviews,
  cardSchedules,
  cards,
  courses,
  dailyChallenges,
  decks,
  quizAttempts,
  studyDays,
  type ReviewRating,
} from "@/lib/db/schema";
import { dayKey } from "@/lib/date";
import { requireUser } from "@/lib/session";
import { nextSchedule } from "@/lib/srs";
import { requestTimeZone } from "@/lib/timezone";

import { COURSE_COLORS } from "@/lib/colors";

const COLORS = Object.keys(COURSE_COLORS) as (keyof typeof COURSE_COLORS)[];
const RATINGS: ReviewRating[] = ["again", "hard", "good", "easy"];

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function optionalId(value: string): string | null {
  return value.length > 0 ? value : null;
}

async function logStudyDay(userId: string) {
  const timeZone = await requestTimeZone();
  await db
    .insert(studyDays)
    .values({ userId, day: dayKey(new Date(), timeZone) })
    .onConflictDoNothing();
}

export async function createCourse(form: FormData) {
  const user = await requireUser();
  const name = text(form, "name");
  if (!name) return;

  const color = text(form, "color");
  await db.insert(courses).values({
    userId: user.id,
    name: name.slice(0, 80),
    color: (COLORS as readonly string[]).includes(color) ? color : "emerald",
  });  revalidatePath("/courses");
  revalidatePath("/dashboard");
}

export async function deleteCourse(form: FormData) {
  const user = await requireUser();
  const id = text(form, "id");
  if (!id) return;

  await db.delete(courses).where(and(eq(courses.id, id), eq(courses.userId, user.id)));
  revalidatePath("/courses");
  revalidatePath("/dashboard");
}

export async function createAssignment(form: FormData) {
  const user = await requireUser();
  const title = text(form, "title");
  if (!title) return;

  const dueRaw = text(form, "dueAt");
  const due = dueRaw ? new Date(dueRaw) : null;

  await db.insert(assignments).values({
    userId: user.id,
    courseId: optionalId(text(form, "courseId")),
    title: title.slice(0, 200),
    notes: text(form, "notes").slice(0, 500) || null,
    dueAt: due && !Number.isNaN(due.getTime()) ? due : null,
  });

  revalidatePath("/assignments");
  revalidatePath("/dashboard");
  revalidatePath("/courses");
}

export async function toggleAssignment(form: FormData) {
  const user = await requireUser();
  const id = text(form, "id");
  if (!id) return;

  const [existing] = await db
    .select({ completedAt: assignments.completedAt })
    .from(assignments)
    .where(and(eq(assignments.id, id), eq(assignments.userId, user.id)))
    .limit(1);

  if (!existing) return;

  const completing = existing.completedAt === null;
  await db
    .update(assignments)
    .set({ completedAt: completing ? new Date() : null })
    .where(and(eq(assignments.id, id), eq(assignments.userId, user.id)));

  if (completing) await logStudyDay(user.id);

  revalidatePath("/assignments");
  revalidatePath("/dashboard");
  revalidatePath("/courses");
}

export async function deleteAssignment(form: FormData) {
  const user = await requireUser();
  const id = text(form, "id");
  if (!id) return;

  await db.delete(assignments).where(and(eq(assignments.id, id), eq(assignments.userId, user.id)));
  revalidatePath("/assignments");
  revalidatePath("/dashboard");
  revalidatePath("/courses");
}

export async function createDeck(form: FormData) {
  const user = await requireUser();
  const name = text(form, "name");
  if (!name) return;

  await db.insert(decks).values({
    userId: user.id,
    courseId: optionalId(text(form, "courseId")),
    name: name.slice(0, 120),
    description: text(form, "description").slice(0, 300) || null,
  });

  revalidatePath("/flashcards");
  revalidatePath("/dashboard");
  revalidatePath("/courses");
}

export async function deleteDeck(form: FormData) {
  const user = await requireUser();
  const id = text(form, "id");
  if (!id) return;

  await db.delete(decks).where(and(eq(decks.id, id), eq(decks.userId, user.id)));
  revalidatePath("/flashcards");
  revalidatePath("/dashboard");
  revalidatePath("/courses");
}

export async function createCard(form: FormData) {
  const user = await requireUser();
  const deckId = text(form, "deckId");
  const front = text(form, "front");
  const back = text(form, "back");
  if (!deckId || !front || !back) return;

  const [deck] = await db
    .select({ id: decks.id })
    .from(decks)
    .where(and(eq(decks.id, deckId), eq(decks.userId, user.id)))
    .limit(1);
  if (!deck) return;

  await db.insert(cards).values({
    deckId,
    front: front.slice(0, 500),
    back: back.slice(0, 1000),
  });

  revalidatePath(`/flashcards/${deckId}`);
  revalidatePath("/flashcards");
}

export async function deleteCard(form: FormData) {
  const user = await requireUser();
  const id = text(form, "id");
  if (!id) return;

  const [owned] = await db
    .select({ id: cards.id, deckId: cards.deckId })
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .where(and(eq(cards.id, id), eq(decks.userId, user.id)))
    .limit(1);
  if (!owned) return;

  await db.delete(cards).where(eq(cards.id, id));
  revalidatePath(`/flashcards/${owned.deckId}`);
  revalidatePath("/flashcards");
}

export async function recordReview(cardId: string, rating: ReviewRating) {
  const user = await requireUser();
  if (!cardId || !RATINGS.includes(rating)) return;

  const [owned] = await db
    .select({ id: cards.id })
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .where(and(eq(cards.id, cardId), eq(decks.userId, user.id)))
    .limit(1);
  if (!owned) return;

  const [previous] = await db
    .select({
      ease: cardSchedules.ease,
      intervalDays: cardSchedules.intervalDays,
      repetitions: cardSchedules.repetitions,
      lapses: cardSchedules.lapses,
      dueAt: cardSchedules.dueAt,
    })
    .from(cardSchedules)
    .where(eq(cardSchedules.cardId, cardId))
    .limit(1);

  const now = new Date();
  const next = nextSchedule(previous ?? null, rating, now);
  const scheduleValues = {
    ease: next.ease,
    intervalDays: next.intervalDays,
    repetitions: next.repetitions,
    lapses: next.lapses,
    dueAt: next.dueAt,
    lastReviewedAt: now,
    lastRating: rating,
    updatedAt: now,
  };

  await db
    .insert(cardSchedules)
    .values({ cardId, userId: user.id, ...scheduleValues })
    .onConflictDoUpdate({
      target: cardSchedules.cardId,
      set: scheduleValues,
    });

  await db.insert(cardReviews).values({ cardId, userId: user.id, rating });
  await logStudyDay(user.id);
}

export async function completeDailyChallenge(input: { total: number; correct: number }) {
  const user = await requireUser();
  const total = Math.max(0, Math.round(Number(input.total) || 0));
  const correct = Math.min(total, Math.max(0, Math.round(Number(input.correct) || 0)));
  if (total <= 0) return;

  const timeZone = await requestTimeZone();
  const day = dayKey(new Date(), timeZone);
  const [existing] = await db
    .select({ id: dailyChallenges.id })
    .from(dailyChallenges)
    .where(and(eq(dailyChallenges.userId, user.id), eq(dailyChallenges.day, day)))
    .limit(1);
  if (!existing) return;

  // Keep the first completed score for the day; a retry of the same request
  // should not overwrite it with a worse or duplicate result.
  await db
    .update(dailyChallenges)
    .set({ total, correct, completedAt: new Date() })
    .where(and(eq(dailyChallenges.id, existing.id), isNull(dailyChallenges.completedAt)));

  await logStudyDay(user.id);
  revalidatePath("/challenge");
  revalidatePath("/dashboard");
  revalidatePath("/flashcards");
}

export async function recordQuizAttempt(deckId: string, total: number, correct: number) {
  const user = await requireUser();
  if (!deckId || !Number.isFinite(total) || !Number.isFinite(correct)) return;

  const [deck] = await db
    .select({ id: decks.id })
    .from(decks)
    .where(and(eq(decks.id, deckId), eq(decks.userId, user.id)))
    .limit(1);
  if (!deck) return;

  await db.insert(quizAttempts).values({
    userId: user.id,
    deckId,
    total: Math.max(0, Math.round(total)),
    correct: Math.max(0, Math.round(correct)),
  });
  await logStudyDay(user.id);
}

export async function generateCardsAction(input: {
  mode: GenerationMode;
  text: string;
  count: number;
}): Promise<
  { ok: true; result: GenerationResult } | { ok: false; error: string }
> {
  await requireUser();

  try {
    const result = await generateFlashcards(input);
    return { ok: true, result };
  } catch (error) {
    if (error instanceof AiError) {
      return { ok: false, error: error.message };
    }
    console.error("AI generation failed", error);
    return {
      ok: false,
      error: "Couldn't generate cards right now. Check your connection and try again.",
    };
  }
}

export async function saveGeneratedDeck(input: {
  deckId: string | null;
  courseId: string | null;
  name: string;
  cards: GeneratedCard[];
}): Promise<{ ok: true; deckId: string } | { ok: false; error: string }> {
  const user = await requireUser();

  const cleaned = (input.cards ?? [])
    .map((card) => ({
      front: card.front?.trim().slice(0, 500) ?? "",
      back: card.back?.trim().slice(0, 1000) ?? "",
    }))
    .filter((card) => card.front.length > 0 && card.back.length > 0)
    .slice(0, 50);

  if (cleaned.length === 0) {
    return { ok: false, error: "There are no cards to save." };
  }

  let deckId = input.deckId;

  if (deckId) {
    const [existing] = await db
      .select({ id: decks.id })
      .from(decks)
      .where(and(eq(decks.id, deckId), eq(decks.userId, user.id)))
      .limit(1);
    if (!existing) return { ok: false, error: "That deck no longer exists." };
  } else {
    let courseId: string | null = null;
    if (input.courseId) {
      const [course] = await db
        .select({ id: courses.id })
        .from(courses)
        .where(and(eq(courses.id, input.courseId), eq(courses.userId, user.id)))
        .limit(1);
      courseId = course?.id ?? null;
    }

    const name = input.name.trim().slice(0, 120) || "AI generated deck";
    const [created] = await db
      .insert(decks)
      .values({
        userId: user.id,
        courseId,
        name,
        description: "Generated with AI",
      })
      .returning({ id: decks.id });

    deckId = created.id;
  }

  await db.insert(cards).values(
    cleaned.map((card) => ({
      deckId: deckId as string,
      front: card.front,
      back: card.back,
    })),
  );

  revalidatePath("/flashcards");
  revalidatePath(`/flashcards/${deckId}`);
  revalidatePath("/dashboard");
  revalidatePath("/courses");

  return { ok: true, deckId };
}

export type CanvasActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

function canvasErrorResult(error: unknown): CanvasActionResult {
  if (error instanceof CanvasError) return { ok: false, error: error.message };
  console.error("Canvas request failed", error);
  return { ok: false, error: "Couldn't talk to Canvas right now. Try again in a moment." };
}

export async function connectCanvasAction(input: {
  baseUrl: string;
  token: string;
}): Promise<CanvasActionResult> {
  const user = await requireUser();
  const token = input.token.trim();
  if (!token) return { ok: false, error: "Paste a Canvas access token first." };

  try {
    const baseUrl = normalizeCanvasBaseUrl(input.baseUrl);
    const profile = await verifyCanvasToken(baseUrl, token);
    const tokenInfo = await getCanvasTokenInfo(baseUrl, token);
    const tokenCiphertext = encryptToken(token);

    await db
      .insert(canvasAccounts)
      .values({
        userId: user.id,
        baseUrl,
        tokenCiphertext,
        tokenExpiresAt: tokenInfo.expiresAt,
        tokenScopes: tokenInfo.scopes ? JSON.stringify(tokenInfo.scopes) : null,
      })
      .onConflictDoUpdate({
        target: canvasAccounts.userId,
        set: {
          baseUrl,
          tokenCiphertext,
          tokenExpiresAt: tokenInfo.expiresAt,
          tokenScopes: tokenInfo.scopes ? JSON.stringify(tokenInfo.scopes) : null,
          lastImportedAt: null,
        },
      });

    revalidatePath("/settings");
    return { ok: true, message: `Connected to ${profile.name}.` };
  } catch (error) {
    return canvasErrorResult(error);
  }
}

export async function importCanvasAction(
  input?: Partial<CanvasFilters>,
): Promise<CanvasActionResult> {
  const user = await requireUser();
  const filters = sanitizeCanvasFilters(input);

  const [account] = await db
    .select({
      baseUrl: canvasAccounts.baseUrl,
      tokenCiphertext: canvasAccounts.tokenCiphertext,
    })
    .from(canvasAccounts)
    .where(eq(canvasAccounts.userId, user.id))
    .limit(1);

  if (!account) return { ok: false, error: "Connect Canvas in Settings first." };

  await db
    .update(canvasAccounts)
    .set(filters)
    .where(eq(canvasAccounts.userId, user.id));

  let token = decryptToken(account.tokenCiphertext);
  let warning: string | null = null;

  try {
    const refreshed = await refreshCanvasToken({ baseUrl: account.baseUrl, token });
    warning = refreshed.warning ?? null;

    if (refreshed.rotated) {
      token = refreshed.token;
      await db
        .update(canvasAccounts)
        .set({
          tokenCiphertext: encryptToken(refreshed.token),
          tokenExpiresAt: refreshed.expiresAt,
          tokenScopes: refreshed.scopes ? JSON.stringify(refreshed.scopes) : null,
        })
        .where(eq(canvasAccounts.userId, user.id));
    } else if (refreshed.expiresAt) {
      await db
        .update(canvasAccounts)
        .set({ tokenExpiresAt: refreshed.expiresAt })
        .where(eq(canvasAccounts.userId, user.id));
    }
  } catch (error) {
    if (error instanceof CanvasError) return { ok: false, error: error.message };
    console.error("Canvas token refresh failed", error);
  }

  try {
    const summary = await importCanvasData({
      userId: user.id,
      baseUrl: account.baseUrl,
      token,
      filters,
    });

    await db
      .update(canvasAccounts)
      .set({ lastImportedAt: new Date() })
      .where(eq(canvasAccounts.userId, user.id));

    revalidatePath("/settings");
    revalidatePath("/assignments");
    revalidatePath("/courses");
    revalidatePath("/dashboard");

    const removed =
      summary.removed > 0
        ? ` Removed ${summary.removed} old Canvas item${summary.removed === 1 ? "" : "s"}.`
        : "";
    const warningText = warning ? ` ${warning}` : "";

    return {
      ok: true,
      message: `Synced ${summary.courses} course${summary.courses === 1 ? "" : "s"} and ${
        summary.assignments
      } assignment${summary.assignments === 1 ? "" : "s"}.${removed}${warningText}`,
    };
  } catch (error) {
    return canvasErrorResult(error);
  }
}

export async function cleanupCanvasAction(
  input?: Partial<CanvasFilters>,
): Promise<CanvasActionResult> {
  const user = await requireUser();
  const filters = sanitizeCanvasFilters(input);

  try {
    const removed = await cleanupCanvasAssignments({ userId: user.id, filters });

    await db
      .update(canvasAccounts)
      .set(filters)
      .where(eq(canvasAccounts.userId, user.id));

    revalidatePath("/settings");
    revalidatePath("/assignments");
    revalidatePath("/courses");
    revalidatePath("/dashboard");

    return {
      ok: true,
      message:
        removed === 0
          ? "Everything already matches these filters."
          : `Removed ${removed} old Canvas item${removed === 1 ? "" : "s"}.`,
    };
  } catch (error) {
    return canvasErrorResult(error);
  }
}

export async function disconnectCanvasAction(): Promise<CanvasActionResult> {
  const user = await requireUser();

  await db.delete(canvasAccounts).where(eq(canvasAccounts.userId, user.id));
  revalidatePath("/settings");

  return {
    ok: true,
    message: "Canvas disconnected. Your imported courses and assignments are still here.",
  };
}
