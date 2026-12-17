import { and, asc, eq, sql } from "drizzle-orm";
import {
  buildDailyChallenge,
  DAILY_CHALLENGE_CARD_LIMIT,
  pickChallengeCards,
  type ChallengePoolCard,
  type DailyChallengeItem,
} from "@/lib/challenge";
import { db } from "@/lib/db";
import { cardSchedules, cards, courses, dailyChallenges, decks } from "@/lib/db/schema";
import { dayKey } from "@/lib/date";

export type DailyChallengeSession = {
  day: string;
  items: DailyChallengeItem[];
  total: number;
  correct: number;
  completed: boolean;
};

export type DailyChallengeOverview = {
  day: string;
  available: boolean;
  cardCount: number;
  readyCount: number;
  completed: boolean;
  correct: number;
  total: number;
};

async function getChallengePool(userId: string): Promise<ChallengePoolCard[]> {
  const rows = await db
    .select({
      id: cards.id,
      front: cards.front,
      back: cards.back,
      deckId: decks.id,
      deckName: decks.name,
      courseName: courses.name,
      courseColor: courses.color,
      dueAt: cardSchedules.dueAt,
      scheduleCardId: cardSchedules.cardId,
    })
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .leftJoin(courses, eq(decks.courseId, courses.id))
    .leftJoin(
      cardSchedules,
      and(eq(cardSchedules.cardId, cards.id), eq(cardSchedules.userId, userId)),
    )
    .where(eq(decks.userId, userId))
    .orderBy(asc(cards.createdAt));

  return rows.map((row) => ({
    id: row.id,
    front: row.front,
    back: row.back,
    deckId: row.deckId,
    deckName: row.deckName,
    courseName: row.courseName ?? null,
    courseColor: row.courseColor ?? null,
    dueAt: row.dueAt ?? null,
    hasSchedule: row.scheduleCardId !== null,
  }));
}

export async function getOrCreateDailyChallenge(
  userId: string,
  timeZone: string,
): Promise<DailyChallengeSession> {
  const now = new Date();
  const day = dayKey(now, timeZone);

  const [existing] = await db
    .select()
    .from(dailyChallenges)
    .where(and(eq(dailyChallenges.userId, userId), eq(dailyChallenges.day, day)))
    .limit(1);

  if (existing) {
    return {
      day,
      items: existing.items,
      total: existing.total,
      correct: existing.correct,
      completed: existing.completedAt !== null,
    };
  }

  const pool = await getChallengePool(userId);
  const picked = pickChallengeCards(pool, now, DAILY_CHALLENGE_CARD_LIMIT);
  const items = buildDailyChallenge(picked);
  if (items.length === 0) {
    return { day, items: [], total: 0, correct: 0, completed: false };
  }

  const inserted = await db
    .insert(dailyChallenges)
    .values({
      userId,
      day,
      items,
      total: items.length,
      correct: 0,
    })
    .onConflictDoNothing()
    .returning();

  const row =
    inserted[0] ??
    (
      await db
        .select()
        .from(dailyChallenges)
        .where(and(eq(dailyChallenges.userId, userId), eq(dailyChallenges.day, day)))
        .limit(1)
    )[0];

  if (!row) {
    return { day, items: [], total: 0, correct: 0, completed: false };
  }

  return {
    day,
    items: row.items,
    total: row.total,
    correct: row.correct,
    completed: row.completedAt !== null,
  };
}

export async function getDailyChallengeOverview(
  userId: string,
  timeZone: string,
): Promise<DailyChallengeOverview> {
  const day = dayKey(new Date(), timeZone);

  const [rows, counts] = await Promise.all([
    db
      .select({
        total: dailyChallenges.total,
        correct: dailyChallenges.correct,
        completedAt: dailyChallenges.completedAt,
      })
      .from(dailyChallenges)
      .where(and(eq(dailyChallenges.userId, userId), eq(dailyChallenges.day, day)))
      .limit(1),
    db
      .select({
        cardCount: sql<number>`count(*)`,
        readyCount: sql<number>`count(*) filter (where ${cardSchedules.cardId} is null or ${cardSchedules.dueAt} <= now())`,
      })
      .from(cards)
      .innerJoin(decks, eq(cards.deckId, decks.id))
      .leftJoin(
        cardSchedules,
        and(eq(cardSchedules.cardId, cards.id), eq(cardSchedules.userId, userId)),
      )
      .where(eq(decks.userId, userId)),
  ]);

  const row = rows[0];
  const cardCount = Number(counts[0]?.cardCount ?? 0);
  const readyCount = Number(counts[0]?.readyCount ?? 0);

  return {
    day,
    available: cardCount > 0,
    cardCount,
    readyCount,
    completed: row?.completedAt !== null && row?.completedAt !== undefined,
    correct: row?.correct ?? 0,
    total: row?.total ?? 0,
  };
}
