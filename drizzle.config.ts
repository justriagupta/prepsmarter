import { defineConfig } from "drizzle-kit";
import fs from "node:fs";
import path from "node:path";

const file = (process.env.DATABASE_URL ?? "./data/study.db").replace(/^file:/, "");
const dbPath = path.isAbsolute(file) ? file : path.join(process.cwd(), file);
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export default defineConfig({
  dialect: "sqlite",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: dbPath },
});
