import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

loadEnvConfig(process.cwd());

const url =
  process.env.DIRECT_URL ??
  process.env.POSTGRES_URL_NON_POOLING ??
  process.env.DATABASE_URL ??
  process.env.POSTGRES_URL;

if (!url) {
  throw new Error(
    "Set DIRECT_URL (preferred) or DATABASE_URL to a Postgres connection string before running Drizzle.",
  );
}

if (!/^postgres(ql)?:\/\//.test(url)) {
  throw new Error(
    "Drizzle is configured for Postgres. Replace the old SQLite DATABASE_URL with your Supabase connection string.",
  );
}

const isLocal = /(^|@)(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(url);
const hasSslMode = /[?&]sslmode=/.test(url);

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url,
    ...(!isLocal && !hasSslMode ? { ssl: "require" as const } : {}),
  },
  strict: true,
  verbose: true,
});
