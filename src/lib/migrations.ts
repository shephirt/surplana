import type { Pool, PoolClient } from "pg";

export type Migration = { version: number; name: string; up: (client: PoolClient) => Promise<void> };

/** Default budgets and categories; only inserts into empty tables. */
export async function seedDefaults(client: Pick<PoolClient, "query">) {
  const budgets = await client.query("SELECT COUNT(*)::int AS count FROM budgets");
  if (budgets.rows[0].count === 0) {
    await client.query("INSERT INTO budgets (id,name,kind) VALUES ('person-1','Person 1','PERSONAL'),('person-2','Person 2','PERSONAL')");
  }
  const categories = await client.query("SELECT COUNT(*)::int AS count FROM categories");
  if (categories.rows[0].count === 0) {
    const defaults = ["Wohnen", "KFZ", "Lebenshaltung", "Versicherungen", "Freizeit", "Einkommen", "Sonstiges"];
    for (const name of defaults) await client.query("INSERT INTO categories(id,name,kind) VALUES($1,$2,$3)", [crypto.randomUUID(), name, name === "Einkommen" ? "INCOME" : "EXPENSE"]);
  }
}

// Append new migrations at the end. Never edit or reorder applied ones.
export const migrations: Migration[] = [
  {
    version: 1,
    name: "baseline schema",
    // Idempotent on purpose: databases created before versioned migrations already contain this schema.
    up: async (client) => {
      await client.query(`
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
      await seedDefaults(client);
    },
  },
  {
    version: 2,
    name: "category icons",
    up: async (client) => {
      await client.query("ALTER TABLE categories ADD COLUMN IF NOT EXISTS icon TEXT");
    },
  },
  {
    version: 3,
    name: "category cost type",
    up: async (client) => {
      await client.query("ALTER TABLE categories ADD COLUMN IF NOT EXISTS cost_type TEXT");
      await client.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'categories_cost_type_check') THEN ALTER TABLE categories ADD CONSTRAINT categories_cost_type_check CHECK (cost_type IN ('FIXED', 'VARIABLE')); END IF; END $$;");
    },
  },
  {
    version: 4,
    name: "transfer interval",
    up: async (client) => {
      await client.query("ALTER TABLE transfer_plans ADD COLUMN IF NOT EXISTS interval TEXT NOT NULL DEFAULT 'MONTHLY'");
      await client.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'transfer_plans_interval_check') THEN ALTER TABLE transfer_plans ADD CONSTRAINT transfer_plans_interval_check CHECK (interval IN ('MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY', 'ONCE')); END IF; END $$;");
    },
  },
  {
    version: 5,
    name: "app settings",
    up: async (client) => {
      await client.query("CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
    },
  },
  {
    version: 6,
    name: "category house type",
    up: async (client) => {
      await client.query("ALTER TABLE categories ADD COLUMN IF NOT EXISTS house_type TEXT");
      await client.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'categories_house_type_check') THEN ALTER TABLE categories ADD CONSTRAINT categories_house_type_check CHECK (house_type IN ('PURCHASE', 'RENOVATION')); END IF; END $$;");
    },
  },
  {
    // Applied by an earlier release that briefly stored the house flag on positions; the column is unused now.
    version: 7,
    name: "house type on plan items (unused)",
    up: async (client) => {
      await client.query("ALTER TABLE plan_items ADD COLUMN IF NOT EXISTS house_type TEXT");
    },
  },
  {
    version: 8,
    name: "cost type on plan items",
    up: async (client) => {
      await client.query("ALTER TABLE plan_items ADD COLUMN IF NOT EXISTS cost_type TEXT");
      await client.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'plan_items_cost_type_check') THEN ALTER TABLE plan_items ADD CONSTRAINT plan_items_cost_type_check CHECK (cost_type IN ('FIXED', 'VARIABLE')); END IF; END $$;");
      // Carry over the former category-level setting (own or parent's) to existing expense positions.
      await client.query("UPDATE plan_items p SET cost_type = COALESCE(c.cost_type, parent.cost_type) FROM categories c LEFT JOIN categories parent ON parent.id = c.parent_id WHERE c.id = p.category_id AND p.kind = 'EXPENSE' AND COALESCE(c.cost_type, parent.cost_type) IS NOT NULL");
    },
  },
  {
    version: 9,
    name: "auto share transfers",
    up: async (client) => {
      await client.query("ALTER TABLE transfer_plans ADD COLUMN IF NOT EXISTS auto_share BOOLEAN NOT NULL DEFAULT FALSE");
    },
  },
  {
    version: 10,
    name: "save up flag on plan items",
    up: async (client) => {
      await client.query("ALTER TABLE plan_items ADD COLUMN IF NOT EXISTS save_up BOOLEAN NOT NULL DEFAULT FALSE");
    },
  },
];

const LOCK_ID = 727_001; // arbitrary app-wide advisory lock key

export async function runMigrations(pool: Pool, list: Migration[] = migrations) {
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [LOCK_ID]);
    await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
    const applied = new Set((await client.query("SELECT version FROM schema_migrations")).rows.map((row) => row.version as number));
    for (const migration of [...list].sort((a, b) => a.version - b.version)) {
      if (applied.has(migration.version)) continue;
      try {
        await client.query("BEGIN");
        await migration.up(client);
        await client.query("INSERT INTO schema_migrations(version,name) VALUES($1,$2)", [migration.version, migration.name]);
        await client.query("COMMIT");
        console.log(`Applied migration ${migration.version}: ${migration.name}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } finally {
    await client.query("SELECT pg_advisory_unlock($1)", [LOCK_ID]).catch(() => undefined);
    client.release();
  }
}
