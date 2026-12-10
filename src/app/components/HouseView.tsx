"use client";

import { useMemo } from "react";
import { eur, houseRows, sumRows, type Budget, type Category, type HouseRow, type Plan } from "@/lib/finance";

const periodLabel: Record<string, string> = { MONTHLY: "monatlich", QUARTERLY: "vierteljährlich", HALF_YEARLY: "halbjährlich", YEARLY: "jährlich", ONCE: "einmalig" };

function HouseList({ title, subtitle, rows, p1Name, p2Name, budgetName }: { title: string; subtitle: string; rows: HouseRow[]; p1Name: string; p2Name: string; budgetName: (id: string) => string }) {
  const monthly = sumRows(rows, "monthly"), paid = sumRows(rows, "paid");
  return <section className="panel"><div className="panel-heading"><div><h2>{title}</h2><p>{subtitle}</p></div><strong>{eur(paid.total)}</strong></div>
    <div className="summary-grid detail-summary house-summary">
      <article className="summary-card"><div className="card-top"><span>{p1Name} bisher</span></div><strong>{eur(paid.person1)}</strong><small>{paid.total ? Math.round(paid.person1 / paid.total * 100) : 0} % · pro Monat {eur(monthly.person1)}</small></article>
      <article className="summary-card"><div className="card-top"><span>{p2Name} bisher</span></div><strong>{eur(paid.person2)}</strong><small>{paid.total ? Math.round(paid.person2 / paid.total * 100) : 0} % · pro Monat {eur(monthly.person2)}</small></article>
      <article className="summary-card total-card"><div className="card-top"><span>Gesamt bisher</span></div><strong>{eur(paid.total)}</strong><small>Pro Monat {eur(monthly.total)}</small></article>
    </div>
    <div className="table-wrap"><table><thead><tr><th>POSITION</th><th>KONTO</th><th>INTERVALL</th><th className="right">{p1Name.toUpperCase()}</th><th className="right">{p2Name.toUpperCase()}</th><th className="right">BISHER GESAMT</th></tr></thead><tbody>
      {rows.map((row) => <tr key={row.plan.id}><td><div className="row-title">{row.plan.name}</div><div className="row-sub">seit {row.plan.startMonth}{row.plan.endMonth ? ` bis ${row.plan.endMonth}` : ""}</div></td><td>{budgetName(row.plan.budgetId)}</td><td><span className="pill">{periodLabel[row.plan.interval]}</span></td><td className="right">{eur(row.paid.person1)}</td><td className="right">{eur(row.paid.person2)}</td><td className="right amount">{eur(row.paid.total)}</td></tr>)}
      {rows.length === 0 && <tr><td colSpan={6} className="empty">Keine Positionen. Markiere eine Kategorie unter „Kategorien“ für den Haus-Tracker.</td></tr>}
    </tbody></table></div></section>;
}

export default function HouseView({ plans, categories, budgets, month, monthTitle, p1Name, p2Name }: { plans: Plan[]; categories: Category[]; budgets: Budget[]; month: string; monthTitle: string; p1Name: string; p2Name: string }) {
  const purchase = useMemo(() => houseRows(plans, categories, budgets, month, "PURCHASE"), [plans, categories, budgets, month]);
  const renovation = useMemo(() => houseRows(plans, categories, budgets, month, "RENOVATION"), [plans, categories, budgets, month]);
  const budgetName = (id: string) => budgets.find((b) => b.id === id)?.name ?? "Unbekannt";
  const total = sumRows([...purchase, ...renovation], "paid");
  return <>
    <p className="hint" style={{ margin: "0 0 14px" }}>Planbasiert: Summe aller bis einschließlich {monthTitle} fälligen Zahlungen der Positionen aus Kategorien mit Haus-Markierung. Gemeinschaftskonten werden nach dem Kostenanteil aufgeteilt, persönliche Budgets zahlt die jeweilige Person allein. Gesamt bisher: <strong>{eur(total.total)}</strong> ({p1Name} {eur(total.person1)} · {p2Name} {eur(total.person2)}).</p>
    <HouseList title="Hauskauf" subtitle="z. B. Kredit, Zinsen, Nebenkosten des Kaufs" rows={purchase} p1Name={p1Name} p2Name={p2Name} budgetName={budgetName} />
    <HouseList title="Renovierung" subtitle="Kosten für Umbau und Renovierung" rows={renovation} p1Name={p1Name} p2Name={p2Name} budgetName={budgetName} />
  </>;
}
