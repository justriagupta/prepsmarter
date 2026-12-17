import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { DailyChallengeItem } from "../challenge";
import { user } from "./auth-schema";

export * from "./auth-schema";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const canvasAccounts = pgTable("canvas_accounts", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  baseUrl: text("base_url").notNull(),
  tokenCiphertext: text("token_ciphertext").notNull(),
  tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
  tokenScopes: text("token_scopes"), // JSON array when Canvas shares it
  lastImportedAt: timestamp("last_imported_at", { withTimezone: true }),
  upcomingDays: integer("upcoming_days").notNull().default(30),
  includeCompleted: boolean("include_completed").notNull().default(false),
  includeNoDueDate: boolean("include_no_due_date").notNull().default(false),
  createdAt: createdAt(),
});

export const courses = pgTable(
  "courses",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color").notNull().default("indigo"),
    canvasCourseId: text("canvas_course_id"),
    createdAt: createdAt(),
  },
  (table) => [
    index("courses_user_id_idx").on(table.userId),
    uniqueIndex("courses_user_canvas_idx").on(table.userId, table.canvasCourseId),
  ],
);

export const assignments = pgTable(
  "assignments",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    courseId: text("course_id").references(() => courses.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    notes: text("notes"),
    dueAt: timestamp("due_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    canvasAssignmentId: text("canvas_assignment_id"),
    canvasUrl: text("canvas_url"),
    createdAt: createdAt(),
  },
  (table) => [
    index("assignments_user_id_idx").on(table.userId),
    index("assignments_course_id_idx").on(table.courseId),
    index("assignments_due_at_idx").on(table.dueAt),
    uniqueIndex("assignments_user_canvas_idx").on(table.userId, table.canvasAssignmentId),
  ],
);

export const decks = pgTable(
  "decks",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    courseId: text("course_id").references(() => courses.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    description: text("description"),
    createdAt: createdAt(),
  },
  (table) => [
    index("decks_user_id_idx").on(table.userId),
    index("decks_course_id_idx").on(table.courseId),
  ],
);

export const cards = pgTable(
  "cards",
  {
    id: id(),
    deckId: text("deck_id")
      .notNull()
      .references(() => decks.id, { onDelete: "cascade" }),
    front: text("front").notNull(),
    back: text("back").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("cards_deck_id_idx").on(table.deckId)],
);

export type ReviewRating = "again" | "hard" | "good" | "easy";

export const cardReviews = pgTable(
  "card_reviews",
  {
    id: id(),
    cardId: text("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    rating: text("rating").$type<ReviewRating>().notNull(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("card_reviews_card_id_idx").on(table.cardId),
    index("card_reviews_user_id_idx").on(table.userId, table.reviewedAt),
  ],
);

/**
 * Spaced-repetition state, one row per card. Kept separate from `cards` so
 * deleting the row (or a fresh card) naturally starts from a clean schedule.
 */
export const cardSchedules = pgTable(
  "card_schedules",
  {
    cardId: text("card_id")
      .primaryKey()
      .references(() => cards.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ease: doublePrecision("ease").notNull().default(2.5),
    intervalDays: integer("interval_days").notNull().default(0),
    repetitions: integer("repetitions").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull().defaultNow(),
    lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
    lastRating: text("last_rating").$type<ReviewRating>(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("card_schedules_user_due_idx").on(table.userId, table.dueAt)],
);

/**
 * One generated challenge per student per local day. The items are stored so
 * a refresh keeps the same questions and progress can resume cleanly.
 */
export const dailyChallenges = pgTable(
  "daily_challenges",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: text("day").notNull(), // YYYY-MM-DD in the student's timezone
    items: jsonb("items").$type<DailyChallengeItem[]>().notNull(),
    total: integer("total").notNull(),
    correct: integer("correct").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("daily_challenges_user_day_idx").on(table.userId, table.day)],
);

/**
 * One row per day a student studied. The streak is derived from these rows,
 * so it can never drift out of sync the way a stored counter would.
 */
export const studyDays = pgTable(
  "study_days",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: text("day").notNull(), // YYYY-MM-DD in the server's local timezone
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("study_days_user_day_idx").on(table.userId, table.day)],
);

export const quizAttempts = pgTable(
  "quiz_attempts",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    deckId: text("deck_id").references(() => decks.id, { onDelete: "set null" }),
    total: integer("total").notNull(),
    correct: integer("correct").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("quiz_attempts_user_id_idx").on(table.userId)],
);

export type CanvasAccount = typeof canvasAccounts.$inferSelect;
export type Course = typeof courses.$inferSelect;
export type Assignment = typeof assignments.$inferSelect;
export type Deck = typeof decks.$inferSelect;
export type Card = typeof cards.$inferSelect;
export type CardSchedule = typeof cardSchedules.$inferSelect;
export type DailyChallenge = typeof dailyChallenges.$inferSelect;
export type QuizAttempt = typeof quizAttempts.$inferSelect;
