"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import {
  assignments,
  cardReviews,
  cards,
  courses,
  decks,
  quizAttempts,
  studyDays,
  type ReviewRating,
} from "@/lib/db/schema";
import { dayKey } from "@/lib/date";
import { requireUser } from "@/lib/session";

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
  await db
    .insert(studyDays)
    .values({ userId, day: dayKey() })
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
    color: (COLORS as readonly string[]).includes(color) ? color : "indigo",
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

  await db.insert(cardReviews).values({ cardId, userId: user.id, rating });
  await logStudyDay(user.id);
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
