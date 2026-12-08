import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date());

export const canvasAccounts = sqliteTable("canvas_accounts", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  baseUrl: text("base_url").notNull(),
  tokenCiphertext: text("token_ciphertext").notNull(),
  tokenExpiresAt: integer("token_expires_at", { mode: "timestamp_ms" }),
  tokenScopes: text("token_scopes"), // JSON array when Canvas shares it
  lastImportedAt: integer("last_imported_at", { mode: "timestamp_ms" }),
  upcomingDays: integer("upcoming_days").notNull().default(30),
  includeCompleted: integer("include_completed", { mode: "boolean" }).notNull().default(false),
  includeNoDueDate: integer("include_no_due_date", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const courses = sqliteTable(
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

export const assignments = sqliteTable(
  "assignments",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    courseId: text("course_id").references(() => courses.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    notes: text("notes"),
    dueAt: integer("due_at", { mode: "timestamp_ms" }),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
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

export const decks = sqliteTable(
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

export const cards = sqliteTable(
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

export const cardReviews = sqliteTable(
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
    reviewedAt: integer("reviewed_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("card_reviews_card_id_idx").on(table.cardId),
    index("card_reviews_user_id_idx").on(table.userId, table.reviewedAt),
  ],
);

/**
 * One row per day a student studied. The streak is derived from these rows,
 * so it can never drift out of sync the way a stored counter would.
 */
export const studyDays = sqliteTable(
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

export const quizAttempts = sqliteTable(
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
export type QuizAttempt = typeof quizAttempts.$inferSelect;
