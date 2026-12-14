// Demo data for testing and debugging.
//   npm run demo:build              -> writes fixtures/demo.json (months relative to today)
//   npm run demo:load               -> builds and imports into the database from .env / PG* variables
//   npm run demo:load -- --force    -> also replaces a database that already contains non-demo data
import { readFileSync, writeFileSync } from "node:fs";
import pg from "pg";
import { buildDemo, currentMonth } from "../src/lib/demo.ts";
import { restoreBackup, validateBackup, type BackupPayload } from "../src/lib/backup.ts";
import { runMigrations } from "../src/lib/migrations.ts";

const root = new URL("../", import.meta.url);
const [command, ...flags] = process.argv.slice(2);
const template = JSON.parse(readFileSync(new URL("fixtures/demo.template.json", root), "utf8"));

function build() {
  const demo = buildDemo(template, currentMonth());
  const problem = validateBackup(demo);
  if (problem) throw new Error(`Demodaten ungültig: ${problem}`);
  return demo;
}

if (command === "build") {
  writeFileSync(new URL("fixtures/demo.json", root), JSON.stringify(build(), null, 2) + "\n");
  console.log(`fixtures/demo.json geschrieben (Basis: ${currentMonth()}).`);
} else if (command === "load") {
  const pool = new pg.Pool({
    host: process.env.PGHOST ?? "localhost",
    port: process.env.PGPORT ? Number(process.env.PGPORT) : undefined,
    database: process.env.PGDATABASE ?? process.env.POSTGRES_DB,
    user: process.env.PGUSER ?? process.env.POSTGRES_USER,
    password: process.env.PGPASSWORD ?? process.env.POSTGRES_PASSWORD,
  });
  try {
    await runMigrations(pool);
    const foreign = await pool.query("SELECT (SELECT COUNT(*) FROM plan_items WHERE id NOT LIKE 'demo-%')::int AS plans");
    if (foreign.rows[0].plans > 0 && !flags.includes("--force")) {
      console.error("Die Datenbank enthält eigene Daten, die ersetzt würden. Mit --force trotzdem laden.");
      process.exitCode = 1;
    } else {
      const demo = build();
      await restoreBackup(pool, demo.data as unknown as BackupPayload);
      console.log(`Demodaten geladen (Basis: ${currentMonth()}).`);
    }
  } finally {
    await pool.end();
  }
} else {
  console.error("Aufruf: demo.ts build | load [--force]");
  process.exitCode = 1;
}
