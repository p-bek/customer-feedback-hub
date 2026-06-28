import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "node:path";
import fs from "node:fs";
import * as schema from "./schema";

const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.join(process.cwd(), "feedback.db");

const MIGRATIONS_DIR = path.join(process.cwd(), "drizzle");

// Reuse a single connection across hot-reloads in dev.
const globalForDb = globalThis as unknown as {
  __sqlite?: Database.Database;
  __migrated?: boolean;
};

function createConnection(): Database.Database {
  const sqlite = new Database(DB_PATH);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  return sqlite;
}

const sqlite = globalForDb.__sqlite ?? createConnection();
if (process.env.NODE_ENV !== "production") globalForDb.__sqlite = sqlite;

export const db = drizzle(sqlite, { schema });

/**
 * Apply migrations once per process. Safe to call repeatedly — the migrator
 * tracks which migrations have already run.
 */
export function ensureMigrated() {
  if (globalForDb.__migrated) return;
  if (fs.existsSync(MIGRATIONS_DIR)) {
    migrate(db, { migrationsFolder: MIGRATIONS_DIR });
  }
  globalForDb.__migrated = true;
}

ensureMigrated();

export { schema };
export type DB = typeof db;
