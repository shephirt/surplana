import { Pool } from "pg";
import { runMigrations } from "./migrations";

const globalForPg = globalThis as unknown as { pool?: Pool; initialized?: Promise<void> };
export const pool = globalForPg.pool ?? new Pool({
  host: process.env.PGHOST ?? "localhost",
  port: process.env.PGPORT ? Number(process.env.PGPORT) : undefined,
  database: process.env.PGDATABASE ?? process.env.POSTGRES_DB,
  user: process.env.PGUSER ?? process.env.POSTGRES_USER,
  password: process.env.PGPASSWORD ?? process.env.POSTGRES_PASSWORD,
});
if (process.env.NODE_ENV !== "production") globalForPg.pool = pool;

async function initialize() {
  await runMigrations(pool);
}

export async function ensureDatabase() {
  globalForPg.initialized ??= initialize();
  try {
    await globalForPg.initialized;
  } catch (error) {
    globalForPg.initialized = undefined;
    throw error;
  }
}
