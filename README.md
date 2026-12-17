# PrepSmarter

A small study app for students: track assignments, keep a real study streak, and
remember old material with flashcards and auto-generated multiple-choice quizzes.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- Tailwind CSS 4
- Supabase Postgres via Drizzle ORM
- Better Auth (email + password, cookie sessions)

## Quick start

```bash
cp .env.example .env.local
# generate a real secret and paste it into BETTER_AUTH_SECRET
openssl rand -hex 32

npm install
npm run db:migrate   # apply migrations to Supabase
npm run dev
```

Open http://localhost:3000, create an account, then add a course and an
assignment.

Requires Node 20+ (developed on Node 22).

## Supabase setup

1. Create a project at [database.new](https://database.new).
2. Open **Project Settings → Database → Connection string**.
3. Copy the **Transaction pooler** string into `DATABASE_URL` (port `6543`).
4. Copy the **Session pooler** or direct string into `DIRECT_URL` (port `5432`).
5. Replace `<password>` with your database password. If the password contains
   special characters, URL-encode them.
6. Run `npm run db:migrate` to create the tables.

The repo includes an initial SQL migration. After changing `lib/db/schema.ts`, run
`npm run db:generate` to create a new migration, then `npm run db:migrate`. For
quick local iteration you can still use `npm run db:push`.

`DATABASE_URL` is what the app uses at runtime. `DIRECT_URL` is only used by
Drizzle for schema changes, because DDL is more reliable outside transaction
pooling. On Vercel, set `DATABASE_URL` to the transaction pooler and keep
`DATABASE_POOL_MAX=3` unless you have a reason to change it. Use at least `2`;
Better Auth uses transactions alongside normal page queries. If you connect
Supabase through Vercel's integration, the app also accepts `POSTGRES_URL` and
`POSTGRES_URL_NON_POOLING`.

## Features

- **Courses** with colors, used to group assignments and decks
- **Assignments** with optional due dates, overdue/today/upcoming grouping, and
  one-click completion
- **Streak** derived from `study_days` rows, so it can never drift out of sync.
  A day counts when you complete an assignment or review/quiz cards — not when
  you log in.
- **Daily Challenge** — one mixed review per day that pulls up to ten cards from
  every subject (due cards first, then new ones) and mixes **multiple choice**,
  **fill in the blank**, **matching**, and **flashcards**. The generated
  challenge is saved per day, progress resumes after a reload, and the dashboard
  shows whether today's challenge is done and your score.
- **Spaced repetition** — every card has its own schedule. Study ratings
  (Again/Hard/Good/Easy) and Daily Challenge answers update the next review date
  with an SM-2-style algorithm; hard or missed cards come back sooner. Manual
  deck study and quiz modes are still available anytime.
- **Flashcards** with decks per course, study mode (Again/Hard/Good/Easy,
  keyboard shortcuts 1–4, Space to flip), and quiz mode that builds distractors
  from other cards in the deck. A **close (X)** button exits mid-session; study
  mode remembers your deck, card order, and progress in the browser so you can
  resume where you left off.
- **AI generation** — paste a page of notes/vocabulary or describe a topic, get a
  preview of suggested cards, edit or delete any, then save to a new or existing
  deck.
- **Canvas import** — connect a Canvas account in Settings and pull in active
  courses and their published assignments, with due dates and submitted work.
  Re-importing updates the same items instead of duplicating them.
- **Quiz attempts** and **card reviews** are recorded, feeding the study streak,
  daily goal, and card schedules.

## AI setup

Generation is provider-agnostic and only runs server-side. Add one key to
`.env.local`, then restart the dev server:

```bash
# OpenRouter (recommended: one key for many models — see openrouter.ai/models)
AI_API_KEY=sk-or-v1-...
AI_BASE_URL=https://openrouter.ai/api/v1
AI_MODEL=openrouter/free        # works without purchased credits

# or OpenAI
OPENAI_API_KEY=sk-...

# or Anthropic
ANTHROPIC_API_KEY=sk-ant-...

# or a local OpenAI-compatible server (no key leaves your machine)
AI_API_KEY=local
AI_BASE_URL=http://localhost:11434/v1
AI_MODEL=llama3.1
```

`AI_API_KEY` is the generic variable for any OpenAI-compatible endpoint. If the
key starts with `sk-or-`, OpenRouter's base URL and model are used by default, so
`AI_API_KEY` alone is often enough. Override `AI_MODEL` with any model id from
OpenRouter.

OpenRouter accounts without purchased credits get **HTTP 402** from paid models.
Use `openrouter/free` (auto-routes to an available free model) or any `:free`
model id until you add credits at openrouter.ai/settings/credits.

Without a key, `/flashcards/generate` still renders but explains how to connect
a provider. Notes are sent to that provider at generation time; generated cards
are not saved until the student clicks save, and every card can be edited or
removed first. Input is capped at 20,000 characters and 20 cards per request.

## Canvas setup

Open **Settings → Connect Canvas**, enter your school's Canvas address (for
example `https://school.instructure.com`), and paste a personal access token.
Create one in Canvas under **Account → Settings → New Access Token**; Canvas only
shows it once.

- Import is **one-way and read-only**: Canvas courses and assignments come into
  PrepSmarter, and nothing is ever written back to Canvas.
- Only **actionable work** is kept by default: open assignments due in the next
  30 days or within the last 7 days. Completed assignments, stale missing work,
  and no-due-date items stay in Canvas. Settings can widen the upcoming window
  or include completed and no-due-date items.
- **Import now re-syncs** the filtered set: it updates by Canvas ID and removes
  Canvas items that no longer match the filters. Manual assignments are never
  touched. **Clean up old items** applies the same filters without contacting
  Canvas, which is handy after changing settings or disconnecting.
- Canvas tokens can be capped at 30 days. When one is within 3 days of expiry,
  the next import asks Canvas for a replacement token with the same scopes and
  stores it encrypted. If the school blocks token creation, PrepSmarter says so
  and you can paste a new token.
- Tokens are encrypted at rest with AES-256-GCM. Set `CANVAS_TOKEN_SECRET` to a
  separate random value in production; otherwise `BETTER_AUTH_SECRET` is used.

## Data model

`lib/db/auth-schema.ts` holds the Better Auth tables. `lib/db/schema.ts` adds
`canvas_accounts`, `courses`, `assignments`, `decks`, `cards`, `card_reviews`,
`card_schedules`, `daily_challenges`, `study_days`, and `quiz_attempts`.
`card_schedules` stores each card's ease, interval, repetitions, lapses, and
next due date. `daily_challenges` stores one generated challenge per student per
local day (items are JSON) along with its score and completion time. Canvas-sourced
rows keep their Canvas IDs for deduplication (`courses.canvas_course_id`,
`assignments.canvas_assignment_id`) and links (`assignments.canvas_url`). Imported
courses also get a Canvas ID so they can be re-imported in place. All app tables
cascade from `user`, and `courseId` foreign keys use `set null` so deleting a
course never deletes student work.

Streak days are stored as `YYYY-MM-DD` in the server's local timezone. For a
multi-timezone deployment, add a timezone column to `user` and compute the day
key per user.

## Tests

```bash
npm run test:quiz      # quiz generator invariants (no server needed)
npm run test:challenge # daily challenge generator + SRS schedule invariants (no server needed)
npm run test:json      # JSON recovery for messy/truncated model output (no server needed)
npm run test:e2e       # full browser flow: signup → course → assignment → cards → study → quiz
npm run test:challenge:e2e # daily challenge flow: two subjects, all formats, resume, results
npm run test:ai        # AI generation flow against a local mock provider (no API key needed)
npm run test:ai:live   # one real generation against the configured provider (spends a few tokens)
npm run test:resume    # exit a study session mid-deck and confirm it resumes
npm run test:canvas    # connect, import, re-import, and disconnect against mock Canvas
```

`test:e2e` expects `npm run dev` to be running and uses the installed Google
Chrome (`executablePath` at the top of `scripts/e2e.mjs`).

`test:canvas` starts its own mock Canvas server on `:4445`; it only needs the dev
server. To use the mock manually, run `npm run mock:canvas` and connect with
`http://localhost:4445` and token `mock-token`.

To run the AI flow test without spending credits, start the mock provider and a
dev server pointed at it, then run `test:ai`:

```bash
npm run mock:ai &   # OpenAI-compatible server on :4444
OPENAI_API_KEY=mock AI_BASE_URL=http://localhost:4444/v1 AI_MODEL=mock-model npm run dev &
npm run test:ai
```

## Roadmap

- Fun challenge games and weekly goals
- Richer Canvas sync: grades, submission comments, and assignment descriptions
- Reminders for due-today assignments
- Shared decks between classmates
- Edit flows (V1 supports create/delete and completing assignments)

## Deploying

This app is set up for Vercel + Supabase.

1. Create a Supabase project and copy the connection strings (see
   [Supabase setup](#supabase-setup)).
2. In Vercel, add `DATABASE_URL` (transaction pooler), `BETTER_AUTH_SECRET`,
   `BETTER_AUTH_URL` (your production URL, e.g. `https://study.example.com`),
   `CANVAS_TOKEN_SECRET`, and your AI provider variables.
3. Run `npm run db:migrate` locally with `DIRECT_URL` pointed at the production
   database to apply the migrations.
4. Deploy. The app uses the Node.js runtime, not static export; Vercel detects
   this automatically.

Use Supabase's pooled connection string for `DATABASE_URL`. The app disables
prepared statements and defaults each instance to three connections, which
keeps Vercel's short-lived functions inside Supabase's pooler limits while
still allowing Better Auth transactions and parallel page queries.

It also sets `max_pipeline: 1`. postgres.js normally sends several queries at
once on one socket, and Supabase's transaction pooler never answers some of
those pipelined queries, which shows up as pages that hang for minutes. If you
switch database drivers, keep the same rule: one query in flight per connection
when talking to the transaction pooler.
