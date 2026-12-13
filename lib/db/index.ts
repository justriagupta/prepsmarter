import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Use your Supabase pooled Postgres connection string.",
  );
}

if (!/^postgres(ql)?:\/\//.test(connectionString)) {
  throw new Error(
    "DATABASE_URL must be a Postgres connection string. The app no longer uses a local SQLite file; " +
      "copy the Supabase transaction-pooler URL into .env.local.",
  );
}

const isLocal = /(^|@)(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(connectionString);
const hasSslMode = /[?&]sslmode=/.test(connectionString);
const poolMax = Number(process.env.DATABASE_POOL_MAX ?? 3);

const globalForDb = globalThis as unknown as {
  __postgres?: ReturnType<typeof postgres>;
};

const client =
  globalForDb.__postgres ??
  postgres(connectionString, {
    // Supabase's transaction pooler does not support prepared statements.
    prepare: false,
    // ...and it breaks when several queries are in flight on one socket.
    // postgres.js pipelines by default (up to 100), which leaves the pooler
    // waiting on a connection that already went back to the pool. Serializing
    // per connection keeps `Promise.all` page queries working through both the
    // transaction and session poolers.
    max_pipeline: 1,
    // Vercel can run many short-lived instances; keep each pool small.
    // At least 2 is required: Better Auth uses transactions, and concurrent
    // page queries need another connection while one is reserved.
    max: Number.isFinite(poolMax) && poolMax > 1 ? poolMax : 3,
    idle_timeout: 20,
    connect_timeout: 10,
    // Supabase requires TLS. Local Postgres usually does not.
    ...(!isLocal && !hasSslMode ? { ssl: "require" as const } : {}),
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__postgres = client;
}

export const db = drizzle(client, { schema });
