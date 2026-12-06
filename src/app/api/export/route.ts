import { NextResponse } from "next/server";
import { ensureDatabase, pool } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function cell(value: string | number | null) {
  let text = String(value ?? "");
  if (/^[=+@\-]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET() {
  try {
    await ensureDatabase();
    const [people, plans, transfers] = await Promise.all([
      pool.query("SELECT name FROM budgets WHERE kind='PERSONAL' ORDER BY id LIMIT 2"),
      pool.query(`SELECT p.name,b.name AS budget,c.name AS category,p.kind,p.amount_cents,p.interval,p.share_person1_percent,p.share_person2_percent,p.start_month,p.end_month,p.note,p.active FROM plan_items p JOIN budgets b ON b.id=p.budget_id LEFT JOIN categories c ON c.id=p.category_id ORDER BY b.name,p.name`),
      pool.query(`SELECT t.name,s.name AS source,d.name AS target,t.amount_cents,t.interval,t.start_month,t.end_month,t.active FROM transfer_plans t JOIN budgets s ON s.id=t.source_budget_id JOIN budgets d ON d.id=t.target_budget_id ORDER BY t.name`),
    ]);
    const lines = [["Typ", "Bezeichnung", "Budget / Quelle", "Ziel", "Kategorie", "Betrag EUR", "Intervall", `Anteil ${people.rows[0]?.name ?? "Person 1"} (%)`, `Anteil ${people.rows[1]?.name ?? "Person 2"} (%)`, "Ab Monat", "Bis Monat", "Aktiv", "Notiz"].map(cell).join(";")];
    for (const plan of plans.rows) {
      lines.push(["Position", plan.name, plan.budget, "", plan.category ?? "", (Number(plan.amount_cents) / 100).toFixed(2), plan.interval, plan.share_person1_percent, plan.share_person2_percent, plan.start_month, plan.end_month ?? "", plan.active ? "Ja" : "Nein", plan.note].map(cell).join(";"));
    }
    for (const transfer of transfers.rows) {
      lines.push(["Umbuchung", transfer.name, transfer.source, transfer.target, "", (Number(transfer.amount_cents) / 100).toFixed(2), transfer.interval, "", "", transfer.start_month, transfer.end_month ?? "", transfer.active ? "Ja" : "Nein", ""].map(cell).join(";"));
    }
    return new NextResponse(`\uFEFF${lines.join("\r\n")}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="surplana-planung.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("CSV export failed", error);
    return NextResponse.json({ error: "CSV-Export fehlgeschlagen." }, { status: 503 });
  }
}
