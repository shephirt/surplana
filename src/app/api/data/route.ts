import { NextResponse } from "next/server";
import { ensureDatabase, pool } from "@/lib/db";
import { loadAll } from "@/lib/data";
import { planShareTransfers, shiftMonth } from "@/lib/finance";
import { isCategoryIcon, isCostType, isHouseType } from "@/lib/category-icons";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

const INTERVALS = ["MONTHLY", "QUARTERLY", "HALF_YEARLY", "YEARLY", "ONCE"];

function parseCents(value: unknown): number {
  const raw = String(value ?? "").trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return Number.NaN;
  const [euros, cents = ""] = raw.split(".");
  return Number(euros) * 100 + Number(cents.padEnd(2, "0"));
}

const MONTH = /^\d{4}-\d{2}$/;

type PlanValues = { name: string; budgetId: string; categoryId: string; kind: string; amountCents: number; interval: string; share1: number; share2: number; startMonth: string; endMonth: string | null; note: string; costType: string | null; saveUp: boolean };

async function validatePlan(body: Record<string, any>): Promise<{ values: PlanValues } | { error: string }> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const message = "Bitte gültige Planwerte, eine aktive Kategorie und Kostenanteile mit insgesamt 100 % angeben.";
  const amountCents = parseCents(body.amount);
  const categoryResult = body.categoryId ? await pool.query("SELECT kind FROM categories WHERE id=$1 AND active=TRUE", [body.categoryId]) : { rows: [] };
  const budgetResult = body.budgetId ? await pool.query("SELECT kind FROM budgets WHERE id=$1 AND active=TRUE AND archived=FALSE", [body.budgetId]) : { rows: [] };
  // Only person 1's share is maintained; person 2's share is derived.
  const share1 = Number(body.sharePerson1Percent ?? 50);
  const share2 = 100 - share1;
  const shareOk = Number.isInteger(share1) && share1 >= 0 && share1 <= 100;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || !categoryResult.rows[0] || !budgetResult.rows[0] || !Number.isSafeInteger(amountCents) || amountCents <= 0 || !shareOk || !INTERVALS.includes(body.interval) || !MONTH.test(body.startMonth) || (body.endMonth && !MONTH.test(body.endMonth))) return { error: message };
  if (body.costType && !isCostType(body.costType)) return { error: "Ungültige Kostenart." };
  return { values: { name, budgetId: body.budgetId, categoryId: body.categoryId, kind: categoryResult.rows[0].kind, amountCents, interval: body.interval, share1, share2, startMonth: body.startMonth, endMonth: body.endMonth || null, note: typeof body.note === "string" ? body.note : "", costType: categoryResult.rows[0].kind === "EXPENSE" && body.costType ? body.costType : null, saveUp: categoryResult.rows[0].kind === "EXPENSE" && (body.saveUp === true || body.saveUp === "true" || body.saveUp === "on") } };
}

export async function GET() {
  try {
    await ensureDatabase();
    return NextResponse.json(await loadAll(pool));
  } catch (error) {
    console.error("Database read failed", error);
    return NextResponse.json({ error: "Datenbank nicht erreichbar. Bitte Verbindung prüfen." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    await ensureDatabase();
    let body;
    try {
      body = await request.json();
    } catch {
      return badRequest("Ungültige Anfrage.");
    }
    if (!body || typeof body !== "object") return badRequest("Ungültige Anfrage.");
    const id = crypto.randomUUID();
    switch (body.action) {
      case "budget": {
        const name = String(body.name ?? "").trim();
        if (!name) return badRequest("Bitte einen Kontonamen eingeben.");
        const { rows } = await pool.query("INSERT INTO budgets(id,name,kind) VALUES($1,$2,'SHARED') RETURNING id,name,kind,active,archived", [id, name]);
        return NextResponse.json(rows[0], { status: 201 });
      }
      case "rename-budget": {
        const name = String(body.name ?? "").trim();
        if (!name) return badRequest("Bitte einen Kontonamen eingeben.");
        const { rows } = await pool.query("UPDATE budgets SET name=$2 WHERE id=$1 RETURNING id,name,kind,active,archived", [body.id, name]);
        return rows[0] ? NextResponse.json(rows[0]) : badRequest("Konto nicht gefunden.");
      }
      case "archive-budget": {
        const { rows } = await pool.query("UPDATE budgets SET archived=NOT archived, active=archived WHERE id=$1 AND kind='SHARED' RETURNING id", [body.id]);
        return rows[0] ? NextResponse.json({ ok: true }) : badRequest("Gemeinschaftskonto nicht gefunden.");
      }
      case "category": {
        const name = String(body.name ?? "").trim();
        if (!name) return badRequest("Bitte einen Kategorienamen eingeben.");
        let kind = body.kind;
        if (body.parentId) {
          const parent = await pool.query("SELECT kind FROM categories WHERE id=$1 AND active=TRUE", [body.parentId]);
          if (!parent.rows[0]) return badRequest("Die übergeordnete Kategorie wurde nicht gefunden.");
          kind = parent.rows[0].kind;
        }
        if (kind !== "INCOME" && kind !== "EXPENSE") return badRequest("Bitte die Kategorieart auswählen.");
        if (body.icon && !isCategoryIcon(body.icon)) return badRequest("Unbekanntes Symbol.");
        if (body.houseType && !isHouseType(body.houseType)) return badRequest("Ungültige Hausart.");
        const { rows } = await pool.query("INSERT INTO categories(id,name,parent_id,kind,icon,house_type) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,name,parent_id AS \"parentId\",kind,icon,house_type AS \"houseType\",active", [id, name, body.parentId || null, kind, body.icon || null, kind === "EXPENSE" ? body.houseType || null : null]);
        return NextResponse.json(rows[0], { status: 201 });
      }
      case "apply-default-share": {
        const stored = await pool.query("SELECT value FROM app_settings WHERE key='defaultSharePerson1Percent'");
        const share = stored.rows[0] ? Number(stored.rows[0].value) : 50;
        if (!Number.isInteger(share) || share < 0 || share > 100) return badRequest("Ungültiger Standard-Anteil.");
        const { rowCount } = await pool.query("UPDATE plan_items SET share_person1_percent=$1, share_person2_percent=$2 WHERE kind='EXPENSE' AND budget_id IN (SELECT id FROM budgets WHERE kind='SHARED')", [share, 100 - share]);
        return NextResponse.json({ ok: true, updated: rowCount });
      }
      case "set-default-share": {
        const share = Number(body.sharePerson1Percent);
        if (!Number.isInteger(share) || share < 0 || share > 100) return badRequest("Der Anteil muss eine ganze Zahl zwischen 0 und 100 sein.");
        await pool.query("INSERT INTO app_settings(key,value) VALUES('defaultSharePerson1Percent',$1) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value", [String(share)]);
        return NextResponse.json({ ok: true });
      }
      case "delete-category": {
        const { rows } = await pool.query("DELETE FROM categories WHERE id=$1 RETURNING id", [body.id]);
        return rows.length ? NextResponse.json({ ok: true }) : badRequest("Die Kategorie wurde nicht gefunden.");
      }
      case "plan":
      case "update-plan": {
        const checked = await validatePlan(body);
        if ("error" in checked) return badRequest(checked.error);
        const v = checked.values;
        if (body.action === "update-plan") {
          const { rows } = await pool.query("UPDATE plan_items SET name=$2,budget_id=$3,category_id=$4,kind=$5,amount_cents=$6,interval=$7,share_person1_percent=$8,share_person2_percent=$9,start_month=$10,end_month=$11,note=$12,cost_type=$13,save_up=$14 WHERE id=$1 RETURNING id", [body.id, v.name, v.budgetId, v.categoryId, v.kind, v.amountCents, v.interval, v.share1, v.share2, v.startMonth, v.endMonth, v.note, v.costType, v.saveUp]);
          return rows[0] ? NextResponse.json({ ok: true }) : badRequest("Die Planposition wurde nicht gefunden.");
        }
        const { rows } = await pool.query("INSERT INTO plan_items(id,name,budget_id,category_id,kind,amount_cents,interval,share_person1_percent,share_person2_percent,start_month,end_month,note,cost_type,save_up) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id", [id, v.name, v.budgetId, v.categoryId, v.kind, v.amountCents, v.interval, v.share1, v.share2, v.startMonth, v.endMonth, v.note, v.costType, v.saveUp]);
        return NextResponse.json(rows[0], { status: 201 });
      }
      case "transfer":
      case "update-transfer": {
        const amountCents = parseCents(body.amount);
        if (!body.name?.trim() || !body.sourceBudgetId || !body.targetBudgetId || body.sourceBudgetId === body.targetBudgetId || !Number.isSafeInteger(amountCents) || amountCents <= 0 || !INTERVALS.includes(body.interval ?? "MONTHLY") || !MONTH.test(body.startMonth) || (body.endMonth && !MONTH.test(body.endMonth))) return badRequest("Bitte gültige Umbuchungswerte angeben.");
        const interval = body.interval ?? "MONTHLY";
        const budgetCheck = await pool.query("SELECT id FROM budgets WHERE id = ANY($1::text[])", [[body.sourceBudgetId, body.targetBudgetId]]);
        if (budgetCheck.rows.length !== 2) return badRequest("Quell- oder Zielkonto nicht gefunden.");
        if (body.action === "update-transfer") {
          const { rows } = await pool.query("UPDATE transfer_plans SET name=$2,source_budget_id=$3,target_budget_id=$4,amount_cents=$5,start_month=$6,end_month=$7,interval=$8 WHERE id=$1 RETURNING id", [body.id, body.name.trim(), body.sourceBudgetId, body.targetBudgetId, amountCents, body.startMonth, body.endMonth || null, interval]);
          return rows[0] ? NextResponse.json({ ok: true }) : badRequest("Umbuchungsplan nicht gefunden.");
        }
        const { rows } = await pool.query("INSERT INTO transfer_plans(id,name,source_budget_id,target_budget_id,amount_cents,start_month,end_month,interval) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id,name,source_budget_id AS \"sourceBudgetId\",target_budget_id AS \"targetBudgetId\",amount_cents::text AS \"amountCents\",interval,start_month AS \"startMonth\",end_month AS \"endMonth\",active", [id, body.name.trim(), body.sourceBudgetId, body.targetBudgetId, amountCents, body.startMonth, body.endMonth || null, interval]);
        return NextResponse.json(rows[0], { status: 201 });
      }
      case "set-category-house": {
        if (body.houseType && !isHouseType(body.houseType)) return badRequest("Ungültige Hausart.");
        const { rows } = await pool.query("UPDATE categories SET house_type=$2 WHERE id=$1 AND kind='EXPENSE' RETURNING id", [body.id, body.houseType || null]);
        return rows[0] ? NextResponse.json({ ok: true }) : badRequest("Ausgaben-Kategorie nicht gefunden.");
      }
      case "update-category": {
        const name = String(body.name ?? "").trim();
        if (!name) return badRequest("Bitte einen Kategorienamen eingeben.");
        if (body.icon && !isCategoryIcon(body.icon)) return badRequest("Unbekanntes Symbol.");
        if (body.houseType && !isHouseType(body.houseType)) return badRequest("Ungültige Hausart.");
        const { rows } = await pool.query("UPDATE categories SET name=$2, icon=$3, house_type=CASE WHEN kind='EXPENSE' THEN $4::text END WHERE id=$1 RETURNING id", [body.id, name, body.icon || null, body.houseType || null]);
        return rows[0] ? NextResponse.json({ ok: true }) : badRequest("Die Kategorie wurde nicht gefunden.");
      }
      case "accept-share": {
        if (!body.budgetId || !MONTH.test(body.month)) return badRequest("Ungültige Anfrage.");
        const all = await loadAll(pool);
        const person = all.budgets.find((b) => b.id === body.budgetId && b.kind === "PERSONAL");
        if (!person) return badRequest("Persönliches Budget nicht gefunden.");
        const { ops } = planShareTransfers(all.plans, all.budgets, all.transfers, person.id, body.month);
        const client = await pool.connect();
        let changed = 0;
        try {
          await client.query("BEGIN");
          for (const op of ops) {
            if (op.type === "keep") continue;
            const account = all.budgets.find((b) => b.id === op.accountId);
            const create = () => client.query("INSERT INTO transfer_plans(id,name,source_budget_id,target_budget_id,amount_cents,interval,start_month,auto_share) VALUES($1,$2,$3,$4,$5,'MONTHLY',$6,TRUE)", [crypto.randomUUID(), `Anteil ${account?.name ?? "Gemeinschaftskonto"}`, person.id, op.accountId, op.amount, body.month]);
            if (op.type === "create") await create();
            else if (op.type === "update") await client.query("UPDATE transfer_plans SET amount_cents=$2 WHERE id=$1", [op.transferId, op.amount]);
            else if (op.type === "replace") { await client.query("UPDATE transfer_plans SET end_month=$2 WHERE id=$1", [op.transferId, shiftMonth(body.month, -1)]); await create(); }
            else if (op.startMonth && op.startMonth >= body.month) await client.query("DELETE FROM transfer_plans WHERE id=$1", [op.transferId]);
            else await client.query("UPDATE transfer_plans SET end_month=$2 WHERE id=$1", [op.transferId, shiftMonth(body.month, -1)]);
            changed++;
          }
          await client.query("COMMIT");
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        } finally {
          client.release();
        }
        return NextResponse.json({ ok: true, changed });
      }
      case "delete-plan": {
        const { rows } = await pool.query("DELETE FROM plan_items WHERE id=$1 RETURNING id", [body.id]);
        return rows.length ? NextResponse.json({ ok: true }) : badRequest("Die Planposition wurde nicht gefunden.");
      }
      case "delete-transfer":
        await pool.query("DELETE FROM transfer_plans WHERE id=$1", [body.id]);
        return NextResponse.json({ ok: true });
      default:
        return badRequest("Unbekannte Aktion.");
    }
  } catch (error) {
    console.error("Database write failed", error);
    return NextResponse.json({ error: "Speichern fehlgeschlagen. Eingaben und Datenbankverbindung prüfen." }, { status: 500 });
  }
}
