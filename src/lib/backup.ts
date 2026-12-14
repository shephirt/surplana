import type { Pool } from "pg";
import { seedDefaults } from "./migrations.ts";
import { isCategoryIcon, isCostType, isHouseType } from "./category-icons.ts";

export const BACKUP_FORMAT = "surplana-backup";
// Backups created before the rename keep working.
const LEGACY_BACKUP_FORMATS = ["financeview-backup"];
export const BACKUP_VERSION = 1;

type Row = Record<string, unknown>;
export type BackupPayload = { budgets: Row[]; categories: Row[]; plans: Row[]; transfers: Row[]; occurrences: Row[]; settings?: Row };

const MONTH = /^\d{4}-\d{2}$/;
const INTERVALS = ["MONTHLY", "QUARTERLY", "HALF_YEARLY", "YEARLY", "ONCE"];

const isRow = (value: unknown): value is Row => typeof value === "object" && value !== null && !Array.isArray(value);
const str = (value: unknown) => typeof value === "string" && value.length > 0;
const bool = (value: unknown) => typeof value === "boolean";
const cents = (value: unknown) => typeof value === "string" ? /^\d{1,15}$/.test(value) : Number.isSafeInteger(value) && (value as number) >= 0;

/** Returns an error message, or null if the payload is valid. */
export function validateBackup(input: unknown): string | null {
  if (!isRow(input)) return "Ungültige Sicherungsdatei.";
  if (input.format !== BACKUP_FORMAT && !LEGACY_BACKUP_FORMATS.includes(input.format as string)) return "Das ist keine SurPlana-Sicherung.";
  if (input.version !== BACKUP_VERSION) return `Nicht unterstützte Version: ${String(input.version)}.`;
  const data = input.data;
  if (!isRow(data)) return "Die Sicherung enthält keine Daten.";
  for (const key of ["budgets", "categories", "plans", "transfers", "occurrences"]) {
    if (!Array.isArray(data[key]) || !(data[key] as unknown[]).every(isRow)) return `Abschnitt „${key}“ fehlt oder ist ungültig.`;
  }
  const d = data as unknown as BackupPayload;
  if (d.settings != null && !(isRow(d.settings) && Number.isInteger(d.settings.defaultSharePerson1Percent) && (d.settings.defaultSharePerson1Percent as number) >= 0 && (d.settings.defaultSharePerson1Percent as number) <= 100)) return "Ungültige Einstellungen in der Sicherung.";
  const ids = (rows: Row[]) => new Set(rows.map((row) => row.id));
  for (const rows of [d.budgets, d.categories, d.plans, d.transfers, d.occurrences]) {
    if (!rows.every((row) => str(row.id))) return "Eintrag ohne ID gefunden.";
    if (ids(rows).size !== rows.length) return "Doppelte IDs gefunden.";
  }
  const budgetIds = ids(d.budgets), categoryIds = ids(d.categories), transferIds = ids(d.transfers);
  if (!d.budgets.every((b) => str(b.name) && (b.kind === "PERSONAL" || b.kind === "SHARED") && bool(b.active) && bool(b.archived))) return "Ungültige Konten in der Sicherung.";
  if (!d.categories.every((c) => str(c.name) && (c.kind === "INCOME" || c.kind === "EXPENSE") && bool(c.active) && (c.icon == null || isCategoryIcon(c.icon)) && (c.costType == null || isCostType(c.costType)) && (c.houseType == null || isHouseType(c.houseType)) && (c.parentId == null || categoryIds.has(c.parentId)))) return "Ungültige Kategorien in der Sicherung.";
  if (!d.plans.every((p) => str(p.name) && budgetIds.has(p.budgetId) && (p.categoryId == null || categoryIds.has(p.categoryId)) && (p.kind === "INCOME" || p.kind === "EXPENSE") && cents(p.amountCents) && Number(p.amountCents) > 0 && INTERVALS.includes(p.interval as string) && (p.costType == null || isCostType(p.costType)) && (p.saveUp == null || bool(p.saveUp)) && Number.isInteger(p.sharePerson1Percent) && Number.isInteger(p.sharePerson2Percent) && (p.sharePerson1Percent as number) + (p.sharePerson2Percent as number) === 100 && MONTH.test(String(p.startMonth)) && (p.endMonth == null || MONTH.test(String(p.endMonth))) && bool(p.active))) return "Ungültige Planpositionen in der Sicherung.";
  if (!d.transfers.every((t) => str(t.name) && budgetIds.has(t.sourceBudgetId) && budgetIds.has(t.targetBudgetId) && t.sourceBudgetId !== t.targetBudgetId && cents(t.amountCents) && Number(t.amountCents) > 0 && (t.interval == null || INTERVALS.includes(t.interval as string)) && MONTH.test(String(t.startMonth)) && (t.endMonth == null || MONTH.test(String(t.endMonth))) && bool(t.active))) return "Ungültige Umbuchungen in der Sicherung.";
  if (!d.occurrences.every((o) => transferIds.has(o.transferPlanId) && MONTH.test(String(o.month)) && cents(o.actualCents) && bool(o.executed))) return "Ungültige Ist-Beträge in der Sicherung.";
  return null;
}

/** Replaces all application data in a single transaction. */
export async function restoreBackup(pool: Pool, data: BackupPayload) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM transfer_occurrences");
    await client.query("DELETE FROM transfer_plans");
    await client.query("DELETE FROM plan_items");
    await client.query("DELETE FROM categories");
    await client.query("DELETE FROM budgets");
    for (const b of data.budgets) await client.query("INSERT INTO budgets(id,name,kind,active,archived) VALUES($1,$2,$3,$4,$5)", [b.id, b.name, b.kind, b.active, b.archived]);
    for (const c of data.categories) await client.query("INSERT INTO categories(id,name,kind,icon,house_type,active) VALUES($1,$2,$3,$4,$5,$6)", [c.id, c.name, c.kind, c.icon ?? null, c.kind === "EXPENSE" ? c.houseType ?? null : null, c.active]);
    for (const c of data.categories) if (c.parentId) await client.query("UPDATE categories SET parent_id=$2 WHERE id=$1", [c.id, c.parentId]);
    // Backups from before the position-level cost type carry it on the category (or its parent).
    const catById = new Map(data.categories.map((c) => [c.id as string, c]));
    const legacyCost = (categoryId: unknown) => { const c = catById.get(categoryId as string); const t = c?.costType ?? (c?.parentId ? catById.get(c.parentId as string)?.costType : null); return isCostType(t) ? t : null; };
    for (const p of data.plans) await client.query("INSERT INTO plan_items(id,name,budget_id,category_id,kind,amount_cents,interval,share_person1_percent,share_person2_percent,start_month,end_month,note,active,cost_type,save_up) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)", [p.id, p.name, p.budgetId, p.categoryId ?? null, p.kind, String(p.amountCents), p.interval, p.sharePerson1Percent, p.sharePerson2Percent, p.startMonth, p.endMonth ?? null, typeof p.note === "string" ? p.note : "", p.active, p.kind === "EXPENSE" ? (p.costType === undefined ? legacyCost(p.categoryId) : p.costType ?? null) : null, p.kind === "EXPENSE" && p.saveUp === true]);
    for (const t of data.transfers) await client.query("INSERT INTO transfer_plans(id,name,source_budget_id,target_budget_id,amount_cents,interval,start_month,end_month,active,auto_share) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", [t.id, t.name, t.sourceBudgetId, t.targetBudgetId, String(t.amountCents), t.interval ?? "MONTHLY", t.startMonth, t.endMonth ?? null, t.active, t.auto === true]);
    for (const o of data.occurrences) await client.query("INSERT INTO transfer_occurrences(id,transfer_plan_id,month,actual_cents,executed) VALUES($1,$2,$3,$4,$5)", [o.id, o.transferPlanId, o.month, String(o.actualCents), o.executed]);
    if (data.settings) await client.query("INSERT INTO app_settings(key,value) VALUES('defaultSharePerson1Percent',$1) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value", [String(data.settings.defaultSharePerson1Percent)]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/** Deletes all application data and restores the initial state (two persons, default categories, default settings). */
export async function resetAll(pool: Pool) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const table of ["transfer_occurrences", "transfer_plans", "plan_items", "categories", "budgets", "app_settings"]) await client.query(`DELETE FROM ${table}`);
    await seedDefaults(client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
