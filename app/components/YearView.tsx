"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cashCents, eur, yearMonths, yearRows, type Budget, type Plan, type YearMode } from "@/lib/finance";

const monthName = (month: string) => new Intl.DateTimeFormat("de-DE", { month: "short", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`));
const periodLabel: Record<string, string> = { QUARTERLY: "vierteljährlich", HALF_YEARLY: "halbjährlich", YEARLY: "jährlich", ONCE: "einmalig" };

export default function YearView({ plans, budgets, initialYear }: { plans: Plan[]; budgets: Budget[]; initialYear: number }) {
  const [year, setYear] = useState(initialYear);
  const [mode, setMode] = useState<YearMode>("cash");
  const rows = useMemo(() => yearRows(plans, budgets, year, mode), [plans, budgets, year, mode]);
  const totals = rows.reduce((sum, row) => ({ income: sum.income + row.income, expense: sum.expense + row.expense }), { income: 0, expense: 0 });
  const max = Math.max(1, ...rows.flatMap((row) => [row.income, row.expense]));
  const activeIds = new Set(budgets.filter((b) => b.active && !b.archived).map((b) => b.id));
  const budgetName = (id: string) => budgets.find((b) => b.id === id)?.name ?? "Unbekannt";
  const months = yearMonths(year);
  const periodic = plans.filter((plan) => plan.active && activeIds.has(plan.budgetId) && plan.interval !== "MONTHLY" && months.some((m) => cashCents(plan, m) > 0));

  return <>
    <div className="year-toolbar">
      <div className="month-picker"><button aria-label="Vorjahr" onClick={() => setYear((y) => y - 1)}><ChevronLeft size={18} /></button><span>{year}</span><button aria-label="Nächstes Jahr" onClick={() => setYear((y) => y + 1)}><ChevronRight size={18} /></button></div>
      <div className="segmented" role="group" aria-label="Darstellung">
        <button className={mode === "cash" ? "active" : ""} onClick={() => setMode("cash")}>Zahlungszeitpunkt</button>
        <button className={mode === "average" ? "active" : ""} onClick={() => setMode("average")}>Monatsdurchschnitt</button>
      </div>
    </div>
    <div className="summary-grid detail-summary">
      <article className="summary-card"><div className="card-top"><span>Einnahmen {year}</span></div><strong>{eur(totals.income)}</strong><small>Summe geplanter Einnahmen</small></article>
      <article className="summary-card"><div className="card-top"><span>Ausgaben {year}</span></div><strong>{eur(totals.expense)}</strong><small>Summe geplanter Ausgaben</small></article>
      <article className="summary-card total-card"><div className="card-top"><span>Jahresergebnis</span></div><strong className={totals.income - totals.expense < 0 ? "negative" : ""}>{eur(totals.income - totals.expense)}</strong><small>Einnahmen minus Ausgaben</small></article>
      <article className="summary-card"><div className="card-top"><span>Tiefster Stand</span></div><strong>{eur(Math.min(0, ...rows.map((r) => r.balance)))}</strong><small>Kumuliert, nie über 0 angezeigt</small></article>
    </div>
    <section className="panel chart-panel"><div className="panel-heading"><div><h2>Einnahmen und Ausgaben</h2><p>{mode === "cash" ? "Beträge im Monat der Fälligkeit" : "Periodische Beträge gleichmäßig auf Monate verteilt"}</p></div><div className="chart-legend"><span><i className="legend-income" />Einnahmen</span><span><i className="legend-expense" />Ausgaben</span></div></div>
      <div className="bar-chart" role="img" aria-label={`Einnahmen und Ausgaben je Monat ${year}`}>{rows.map((row) => <div className="bar-group" key={row.month} title={`${monthName(row.month)}: ${eur(row.income)} Einnahmen, ${eur(row.expense)} Ausgaben`}><div className="bars"><span className="bar bar-income" style={{ height: `${row.income / max * 100}%` }} /><span className="bar bar-expense" style={{ height: `${row.expense / max * 100}%` }} /></div><small>{monthName(row.month)}</small></div>)}</div>
    </section>
    <section className="panel"><div className="table-wrap"><table><thead><tr><th>MONAT</th><th className="right">EINNAHMEN</th><th className="right">AUSGABEN</th><th className="right">ERGEBNIS</th><th className="right">KUMULIERT</th></tr></thead><tbody>
      {rows.map((row) => <tr key={row.month}><td>{monthName(row.month)}</td><td className="right">{eur(row.income)}</td><td className="right">{eur(row.expense)}</td><td className={`right amount ${row.net < 0 ? "negative" : ""}`}>{eur(row.net)}</td><td className={`right ${row.balance < 0 ? "negative" : ""}`}>{eur(row.balance)}</td></tr>)}
      <tr className="total-row"><td>Summe</td><td className="right">{eur(totals.income)}</td><td className="right">{eur(totals.expense)}</td><td className="right amount">{eur(totals.income - totals.expense)}</td><td /></tr>
    </tbody></table></div></section>
    <section className="panel"><div className="panel-heading"><div><h2>Periodische und einmalige Zahlungen</h2><p>Fälligkeiten in {year}</p></div></div><div className="table-wrap"><table><thead><tr><th>POSITION</th><th>KONTO</th><th>INTERVALL</th><th>FÄLLIG IN</th><th className="right">BETRAG</th></tr></thead><tbody>
      {periodic.map((plan) => <tr key={plan.id}><td><div className="row-title">{plan.name}</div><div className="row-sub">{plan.kind === "INCOME" ? "Einnahme" : "Ausgabe"}</div></td><td>{budgetName(plan.budgetId)}</td><td><span className="pill">{periodLabel[plan.interval]}</span></td><td>{months.filter((m) => cashCents(plan, m) > 0).map(monthName).join(", ")}</td><td className={`right amount ${plan.kind === "INCOME" ? "income" : ""}`}>{plan.kind === "INCOME" ? "+" : "−"}{eur(Number(plan.amountCents))}</td></tr>)}
      {periodic.length === 0 && <tr><td colSpan={5} className="empty">Keine periodischen oder einmaligen Positionen in {year}.</td></tr>}
    </tbody></table></div></section>
  </>;
}
