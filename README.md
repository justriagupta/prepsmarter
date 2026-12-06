# StudyStreak

A small study app for students: track assignments, keep a real study streak, and
remember old material with flashcards and auto-generated multiple-choice quizzes.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- Tailwind CSS 4
- SQLite via Drizzle ORM (single file: `data/study.db`)
- Better Auth (email + password, cookie sessions)

## Quick start

```bash
cp .env.example .env.local
# generate a real secret and paste it into BETTER_AUTH_SECRET
openssl rand -hex 32

npm install
npm run db:push   # create tables
npm run dev
```

Open http://localhost:3000, create an account, then add a course and an
assignment.

Requires Node 20+ (developed on Node 22). `better-sqlite3` is a native module,
so Next is configured to externalize it.

## Features

- **Courses** with colors, used to group assignments and decks
- **Assignments** with optional due dates, overdue/today/upcoming grouping, and
  one-click completion
- **Streak** derived from `study_days` rows, so it can never drift out of sync.
  A day counts when you complete an assignment or review/quiz cards — not when
  you log in.
- **Flashcards** with decks per course, study mode (Again/Hard/Good/Easy,
  keyboard shortcuts 1–4, Space to flip), and quiz mode that builds distractors
  from other cards in the deck.
- **Quiz attempts** and **card reviews** recorded for future spaced repetition.

## Data model

`lib/db/auth-schema.ts` holds the Better Auth tables. `lib/db/schema.ts` adds
`courses`, `assignments`, `decks`, `cards`, `card_reviews`, `study_days`, and
`quiz_attempts`. All app tables cascade from `user`, and `courseId` foreign keys
use `set null` so deleting a course never deletes student work.

Streak days are stored as `YYYY-MM-DD` in the server's local timezone. For a
multi-timezone deployment, add a timezone column to `user` and compute the day
key per user.

## Tests

```bash
npm run test:quiz   # quiz generator invariants (no server needed)
npm run test:e2e    # full browser flow: signup → course → assignment → cards → study → quiz
```

`test:e2e` expects `npm run dev` to be running and uses the installed Google
Chrome (`executablePath` at the top of `scripts/e2e.mjs`).

## Roadmap

- SM-2 style scheduling using `card_reviews` (data already collected)
- Canvas/LMS import; `courseId` foreign keys are ready for it
- Reminders for due-today assignments
- Shared decks between classmates
- Edit flows (V1 supports create/delete and completing assignments)

## Deploying

Set `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (your public URL), and
`DATABASE_URL` in the host's environment. The app needs a Node runtime, not
static export. SQLite works on a persistent VM or Fly volume; for serverless
hosts move the Drizzle schema to Turso/libSQL or Postgres and update
`lib/db/index.ts`.
