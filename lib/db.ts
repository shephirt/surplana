import { Pool } from "pg";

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
  await pool.query(`
    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('PERSONAL', 'SHARED')),
      active BOOLEAN NOT NULL DEFAULT TRUE,
      archived BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      parent_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      kind TEXT NOT NULL DEFAULT 'EXPENSE' CHECK (kind IN ('INCOME', 'EXPENSE')),
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS plan_items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      budget_id TEXT NOT NULL REFERENCES budgets(id),
      category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      kind TEXT NOT NULL CHECK (kind IN ('INCOME', 'EXPENSE')),
      amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
      interval TEXT NOT NULL CHECK (interval IN ('MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY', 'ONCE')),
      share_person1_percent INTEGER NOT NULL DEFAULT 50,
      share_person2_percent INTEGER NOT NULL DEFAULT 50,
      start_month TEXT NOT NULL,
      end_month TEXT,
      note TEXT NOT NULL DEFAULT '',
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS transfer_plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      source_budget_id TEXT NOT NULL REFERENCES budgets(id),
      target_budget_id TEXT NOT NULL REFERENCES budgets(id),
      amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
      start_month TEXT NOT NULL,
      end_month TEXT,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (source_budget_id <> target_budget_id)
    );
    CREATE TABLE IF NOT EXISTS transfer_occurrences (
      id TEXT PRIMARY KEY,
      transfer_plan_id TEXT NOT NULL REFERENCES transfer_plans(id) ON DELETE CASCADE,
      month TEXT NOT NULL,
      actual_cents BIGINT NOT NULL CHECK (actual_cents >= 0),
      executed BOOLEAN NOT NULL DEFAULT TRUE,
      UNIQUE (transfer_plan_id, month)
    );
    ALTER TABLE plan_items ADD COLUMN IF NOT EXISTS share_person1_percent INTEGER NOT NULL DEFAULT 50;
    ALTER TABLE plan_items ADD COLUMN IF NOT EXISTS share_person2_percent INTEGER NOT NULL DEFAULT 50;
    ALTER TABLE categories ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'EXPENSE';
    UPDATE categories SET kind='INCOME' WHERE name='Einkommen';
    WITH RECURSIVE category_tree AS (
      SELECT id, kind FROM categories WHERE parent_id IS NULL
      UNION ALL
      SELECT child.id, parent.kind FROM categories child JOIN category_tree parent ON child.parent_id=parent.id
    )
    UPDATE categories category SET kind=category_tree.kind FROM category_tree WHERE category.id=category_tree.id;
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'plan_items_split_check') THEN
        ALTER TABLE plan_items ADD CONSTRAINT plan_items_split_check CHECK (
          share_person1_percent BETWEEN 0 AND 100 AND
          share_person2_percent BETWEEN 0 AND 100 AND
          share_person1_percent + share_person2_percent = 100
        );
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'categories_kind_check') THEN
        ALTER TABLE categories ADD CONSTRAINT categories_kind_check CHECK (kind IN ('INCOME', 'EXPENSE'));
      END IF;
    END $$;
  `);

  const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM budgets");
  if (rows[0].count === 0) {
    await pool.query("INSERT INTO budgets (id,name,kind) VALUES ('person-1','Person 1','PERSONAL'),('person-2','Person 2','PERSONAL')");
  }
  const count = await pool.query("SELECT COUNT(*)::int AS count FROM categories");
  if (count.rows[0].count === 0) {
    const defaults = ["Wohnen", "KFZ", "Lebenshaltung", "Versicherungen", "Freizeit", "Einkommen", "Sonstiges"];
    for (const name of defaults) await pool.query("INSERT INTO categories(id,name,kind) VALUES($1,$2,$3)", [crypto.randomUUID(), name, name === "Einkommen" ? "INCOME" : "EXPENSE"]);
  }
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
