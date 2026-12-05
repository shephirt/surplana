import { NextResponse } from "next/server";
import { ensureDatabase, pool } from "@/lib/db";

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

export async function GET() {
  try {
    await ensureDatabase();
    const [budgets, categories, plans, transfers, occurrences] = await Promise.all([
      pool.query("SELECT id,name,kind,active,archived FROM budgets ORDER BY kind,name"),
      pool.query("SELECT id,name,parent_id AS \"parentId\",kind,active FROM categories ORDER BY name"),
      pool.query("SELECT id,name,budget_id AS \"budgetId\",category_id AS \"categoryId\",kind,amount_cents::text AS \"amountCents\",interval,share_person1_percent AS \"sharePerson1Percent\",share_person2_percent AS \"sharePerson2Percent\",start_month AS \"startMonth\",end_month AS \"endMonth\",note,active FROM plan_items ORDER BY name"),
      pool.query("SELECT id,name,source_budget_id AS \"sourceBudgetId\",target_budget_id AS \"targetBudgetId\",amount_cents::text AS \"amountCents\",start_month AS \"startMonth\",end_month AS \"endMonth\",active FROM transfer_plans ORDER BY name"),
      pool.query("SELECT id,transfer_plan_id AS \"transferPlanId\",month,actual_cents::text AS \"actualCents\",executed FROM transfer_occurrences"),
    ]);
    return NextResponse.json({ budgets: budgets.rows, categories: categories.rows, plans: plans.rows, transfers: transfers.rows, occurrences: occurrences.rows });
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
        const { rows } = await pool.query("UPDATE budgets SET name=$2 WHERE id=$1 AND kind='SHARED' RETURNING id,name,kind,active,archived", [body.id, name]);
        return rows[0] ? NextResponse.json(rows[0]) : badRequest("Gemeinschaftskonto nicht gefunden.");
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
        const { rows } = await pool.query("INSERT INTO categories(id,name,parent_id,kind) VALUES($1,$2,$3,$4) RETURNING id,name,parent_id AS \"parentId\",kind,active", [id, name, body.parentId || null, kind]);
        return NextResponse.json(rows[0], { status: 201 });
      }
      case "delete-category": {
        const { rows } = await pool.query("DELETE FROM categories WHERE id=$1 RETURNING id", [body.id]);
        return rows.length ? NextResponse.json({ ok: true }) : badRequest("Die Kategorie wurde nicht gefunden.");
      }
      case "plan": {
        const amountCents = parseCents(body.amount);
        const categoryResult = body.categoryId ? await pool.query("SELECT kind FROM categories WHERE id=$1 AND active=TRUE", [body.categoryId]) : { rows: [] };
        const budgetResult = body.budgetId ? await pool.query("SELECT kind FROM budgets WHERE id=$1 AND active=TRUE AND archived=FALSE", [body.budgetId]) : { rows: [] };
        const sharePerson1Percent = Number(body.sharePerson1Percent ?? 50);
        const sharePerson2Percent = Number(body.sharePerson2Percent ?? 50);
        if (!body.name?.trim() || !categoryResult.rows[0] || !budgetResult.rows[0] || !Number.isSafeInteger(amountCents) || amountCents <= 0 || !Number.isInteger(sharePerson1Percent) || !Number.isInteger(sharePerson2Percent) || sharePerson1Percent < 0 || sharePerson1Percent > 100 || sharePerson2Percent < 0 || sharePerson2Percent > 100 || sharePerson1Percent + sharePerson2Percent !== 100 || !INTERVALS.includes(body.interval) || !/^\d{4}-\d{2}$/.test(body.startMonth)) return badRequest("Bitte gültige Planwerte, eine aktive Kategorie und Kostenanteile mit insgesamt 100 % angeben.");
        const kind = categoryResult.rows[0].kind;
        const { rows } = await pool.query("INSERT INTO plan_items(id,name,budget_id,category_id,kind,amount_cents,interval,share_person1_percent,share_person2_percent,start_month,end_month,note) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id,name,budget_id AS \"budgetId\",category_id AS \"categoryId\",kind,amount_cents::text AS \"amountCents\",interval,share_person1_percent AS \"sharePerson1Percent\",share_person2_percent AS \"sharePerson2Percent\",start_month AS \"startMonth\",end_month AS \"endMonth\",note,active", [id, body.name.trim(), body.budgetId, body.categoryId, kind, amountCents, body.interval, sharePerson1Percent, sharePerson2Percent, body.startMonth, body.endMonth || null, body.note || ""]);
        return NextResponse.json(rows[0], { status: 201 });
      }
      case "transfer": {
        const amountCents = parseCents(body.amount);
        if (!body.name?.trim() || !body.sourceBudgetId || !body.targetBudgetId || body.sourceBudgetId === body.targetBudgetId || !Number.isSafeInteger(amountCents) || amountCents <= 0 || !/^\d{4}-\d{2}$/.test(body.startMonth)) return badRequest("Bitte gültige Umbuchungswerte angeben.");
        const budgetCheck = await pool.query("SELECT id FROM budgets WHERE id = ANY($1::text[])", [[body.sourceBudgetId, body.targetBudgetId]]);
        if (budgetCheck.rows.length !== 2) return badRequest("Quell- oder Zielkonto nicht gefunden.");
        const { rows } = await pool.query("INSERT INTO transfer_plans(id,name,source_budget_id,target_budget_id,amount_cents,start_month,end_month) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id,name,source_budget_id AS \"sourceBudgetId\",target_budget_id AS \"targetBudgetId\",amount_cents::text AS \"amountCents\",start_month AS \"startMonth\",end_month AS \"endMonth\",active", [id, body.name.trim(), body.sourceBudgetId, body.targetBudgetId, amountCents, body.startMonth, body.endMonth || null]);
        return NextResponse.json(rows[0], { status: 201 });
      }
      case "occurrence": {
        const actualCents = parseCents(body.actual);
        if (!body.transferPlanId || !/^\d{4}-\d{2}$/.test(body.month) || !Number.isSafeInteger(actualCents) || actualCents < 0) return badRequest("Bitte Monat und tatsächlichen Betrag prüfen.");
        const planCheck = await pool.query("SELECT 1 FROM transfer_plans WHERE id=$1", [body.transferPlanId]);
        if (!planCheck.rows[0]) return badRequest("Umbuchungsplan nicht gefunden.");
        const { rows } = await pool.query("INSERT INTO transfer_occurrences(id,transfer_plan_id,month,actual_cents,executed) VALUES($1,$2,$3,$4,TRUE) ON CONFLICT(transfer_plan_id,month) DO UPDATE SET actual_cents=EXCLUDED.actual_cents,executed=TRUE RETURNING id,transfer_plan_id AS \"transferPlanId\",month,actual_cents::text AS \"actualCents\",executed", [id, body.transferPlanId, body.month, actualCents]);
        return NextResponse.json(rows[0]);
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
