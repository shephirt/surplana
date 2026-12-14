"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cashCents, eur, isSpread, yearMonths, yearRows, type Budget, type Plan, type YearRow } from "@/lib/finance";

const monthName = (month: string) => new Intl.DateTimeFormat("de-DE", { month: "short", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`));
const periodLabel: Record<string, string> = { QUARTERLY: "vierteljährlich", HALF_YEARLY: "halbjährlich", YEARLY: "jährlich", ONCE: "einmalig" };

function BarChart({ rows, max, title, subtitle, label }: { rows: YearRow[]; max: number; title: string; subtitle: string; label: string }) {
  return <section className="panel chart-panel"><div className="panel-heading"><div><h2>{title}</h2><p>{subtitle}</p></div><div className="chart-legend"><span><i className="legend-income" />Einnahmen</span><span><i className="legend-expense" />Ausgaben</span></div></div>
    <div className="bar-chart" role="img" aria-label={label}>{rows.map((row) => <div className="bar-group" key={row.month} title={`${monthName(row.month)}: ${eur(row.income)} Einnahmen, ${eur(row.expense)} Ausgaben`}><div className="bars"><span className="bar bar-income" style={{ height: `${row.income / max * 100}%` }} /><span className="bar bar-expense" style={{ height: `${row.expense / max * 100}%` }} /></div><small>{monthName(row.month)}</small></div>)}</div>
  </section>;
}

export default function YearView({ plans, budgets, initialYear }: { plans: Plan[]; budgets: Budget[]; initialYear: number }) {
  const [year, setYear] = useState(initialYear);
  const available = useMemo(() => budgets.filter((b) => b.active && !b.archived), [budgets]);
  const [selected, setSelected] = useState<string[] | null>(null); // null = all budgets
  const ids = selected ?? available.map((b) => b.id);
  const allSelected = selected === null || ids.length === available.length;
  // From "Alle", a click selects only that budget; further clicks add or remove budgets.
  const toggle = (id: string) => setSelected((current) => {
    if (current === null) return [id];
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    return next.length === 0 || next.length === available.length ? null : next;
  });

  const cash = useMemo(() => yearRows(plans, budgets, year, "cash", ids), [plans, budgets, year, ids]);
  const average = useMemo(() => yearRows(plans, budgets, year, "average", ids), [plans, budgets, year, ids]);
  const totals = cash.reduce((sum, row) => ({ income: sum.income + row.income, expense: sum.expense + row.expense }), { income: 0, expense: 0 });
  const max = Math.max(1, ...cash.flatMap((r) => [r.income, r.expense]), ...average.flatMap((r) => [r.income, r.expense]));
  const idSet = new Set(ids);
  const budgetName = (id: string) => budgets.find((b) => b.id === id)?.name ?? "Unbekannt";
  const months = yearMonths(year);
  const periodic = plans.filter((plan) => plan.active && idSet.has(plan.budgetId) && plan.interval !== "MONTHLY" && months.some((m) => cashCents(plan, m) > 0));

  return <>
    <div className="year-toolbar">
      <div className="month-picker"><button aria-label="Vorjahr" onClick={() => setYear((y) => y - 1)}><ChevronLeft size={18} /></button><span>{year}</span><button aria-label="Nächstes Jahr" onClick={() => setYear((y) => y + 1)}><ChevronRight size={18} /></button></div>
    </div>
    <div className="filter-bar" role="group" aria-label="Budgets filtern"><span>Budgets</span>
      <button className={`filter-chip ${allSelected ? "active" : ""}`} onClick={() => setSelected(null)}>Alle</button>
      {available.map((b) => <button key={b.id} className={`filter-chip ${!allSelected && idSet.has(b.id) ? "active" : ""}`} aria-pressed={!allSelected && idSet.has(b.id)} onClick={() => toggle(b.id)}>{b.name}</button>)}
    </div>
    <div className="summary-grid detail-summary">
      <article className="summary-card"><div className="card-top"><span>Einnahmen {year}</span></div><strong>{eur(totals.income)}</strong><small>Summe geplanter Einnahmen</small></article>
      <article className="summary-card"><div className="card-top"><span>Ausgaben {year}</span></div><strong>{eur(totals.expense)}</strong><small>Summe geplanter Ausgaben</small></article>
      <article className="summary-card total-card"><div className="card-top"><span>Jahresergebnis</span></div><strong className={totals.income - totals.expense < 0 ? "negative" : ""}>{eur(totals.income - totals.expense)}</strong><small>Einnahmen minus Ausgaben</small></article>
      <article className="summary-card"><div className="card-top"><span>Tiefster Stand</span></div><strong>{eur(Math.min(0, ...cash.map((r) => r.balance)))}</strong><small>Kumuliert, nie über 0 angezeigt</small></article>
    </div>
    <BarChart rows={cash} max={max} title="Nach Zahlungszeitpunkt" subtitle="Feste Zahlungen stehen im Fälligkeitsmonat, variable Schätzungen sind auf alle Monate verteilt" label={`Einnahmen und Ausgaben je Monat ${year}, nach Zahlungszeitpunkt`} />
    <BarChart rows={average} max={max} title="Auf Monate verteilt" subtitle="Nicht monatliche Zahlungen sind in Monatsanteile heruntergebrochen" label={`Einnahmen und Ausgaben je Monat ${year}, auf Monate verteilt`} />
    <section className="panel"><div className="table-wrap"><table><thead><tr><th>MONAT</th><th className="right">EINNAHMEN</th><th className="right">AUSGABEN</th><th className="right">ERGEBNIS</th><th className="right">KUMULIERT</th></tr></thead><tbody>
      {cash.map((row) => <tr key={row.month}><td>{monthName(row.month)}</td><td className="right">{eur(row.income)}</td><td className="right">{eur(row.expense)}</td><td className={`right amount ${row.net < 0 ? "negative" : ""}`}>{eur(row.net)}</td><td className={`right ${row.balance < 0 ? "negative" : ""}`}>{eur(row.balance)}</td></tr>)}
      <tr className="total-row"><td>Summe</td><td className="right">{eur(totals.income)}</td><td className="right">{eur(totals.expense)}</td><td className="right amount">{eur(totals.income - totals.expense)}</td><td /></tr>
    </tbody></table></div></section>
    <section className="panel"><div className="panel-heading"><div><h2>Periodische und einmalige Zahlungen</h2><p>Fälligkeiten in {year}</p></div></div><div className="table-wrap"><table><thead><tr><th>POSITION</th><th>KONTO</th><th>INTERVALL</th><th>FÄLLIG IN</th><th className="right">BETRAG</th></tr></thead><tbody>
      {periodic.map((plan) => <tr key={plan.id}><td><div className="row-title">{plan.name}</div><div className="row-sub">{plan.kind === "INCOME" ? "Einnahme" : "Ausgabe"}</div></td><td>{budgetName(plan.budgetId)}</td><td><span className="pill">{periodLabel[plan.interval]}</span></td><td>{isSpread(plan) ? <span className="hint-inline">verteilt auf alle Monate</span> : months.filter((m) => cashCents(plan, m) > 0).map(monthName).join(", ")}</td><td className={`right amount ${plan.kind === "INCOME" ? "income" : ""}`}>{plan.kind === "INCOME" ? "+" : "−"}{eur(Number(plan.amountCents))}</td></tr>)}
      {periodic.length === 0 && <tr><td colSpan={5} className="empty">Keine periodischen oder einmaligen Positionen in {year}.</td></tr>}
    </tbody></table></div></section>
  </>;
}
