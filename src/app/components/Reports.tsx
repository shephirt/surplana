"use client";

import { useMemo } from "react";
import { CategoryIcon } from "./CategoryIcon";
import { categoryTotals, costTypeTotals, eur, monthRows, sharedSplit, shiftMonth, type Budget, type Category, type CategorySlice, type Plan } from "@/lib/finance";

const monthName = (month: string) => new Intl.DateTimeFormat("de-DE", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`));

function CategoryBars({ slices, tone }: { slices: CategorySlice[]; tone: "income" | "expense" }) {
  const total = slices.reduce((sum, slice) => sum + slice.cents, 0);
  if (!total) return <div className="empty">Keine Daten für diesen Monat.</div>;
  return <div className="hbar-list">{slices.map((slice) => <div key={slice.id}>
    <div className="hbar-row"><span className="hbar-name cat-icon"><CategoryIcon name={slice.icon} />{slice.name}</span><div className="hbar-track"><span className={`hbar-fill fill-${tone}`} style={{ width: `${slice.cents / slices[0].cents * 100}%` }} /></div><span className="hbar-value">{eur(slice.cents)} <small>{Math.round(slice.cents / total * 100)} %</small></span></div>
    {slice.children.map((child) => <div className="hbar-row hbar-child" key={child.id}><span className="hbar-name cat-icon"><CategoryIcon name={child.icon} />{child.name}</span><div className="hbar-track"><span className={`hbar-fill fill-${tone} faded`} style={{ width: `${child.cents / slices[0].cents * 100}%` }} /></div><span className="hbar-value">{eur(child.cents)}</span></div>)}
  </div>)}</div>;
}

export default function Reports({ plans, categories, budgets, month, monthTitle }: { plans: Plan[]; categories: Category[]; budgets: Budget[]; month: string; monthTitle: string }) {
  const expense = useMemo(() => categoryTotals(plans, categories, budgets, month, "EXPENSE"), [plans, categories, budgets, month]);
  const income = useMemo(() => categoryTotals(plans, categories, budgets, month, "INCOME"), [plans, categories, budgets, month]);
  const trend = useMemo(() => monthRows(plans, budgets, Array.from({ length: 12 }, (_, i) => shiftMonth(month, i - 11)), "average"), [plans, budgets, month]);
  const split = useMemo(() => sharedSplit(plans, budgets, month), [plans, budgets, month]);
  const costs = useMemo(() => costTypeTotals(plans, categories, budgets, month), [plans, categories, budgets, month]);
  const costTotal = costs.fixed + costs.variable + costs.unset;
  const personal = budgets.filter((b) => b.kind === "PERSONAL" && b.active && !b.archived);
  const max = Math.max(1, ...trend.flatMap((row) => [row.income, row.expense]));
  const p1 = split.total ? split.person1 / split.total * 100 : 50;

  return <>
    <section className="panel chart-panel"><div className="panel-heading"><div><h2>Verlauf der letzten 12 Monate</h2><p>Monatsdurchschnitt aller Konten bis {monthTitle}</p></div><div className="chart-legend"><span><i className="legend-income" />Einnahmen</span><span><i className="legend-expense" />Ausgaben</span></div></div>
      <div className="bar-chart" role="img" aria-label="Einnahmen und Ausgaben der letzten 12 Monate">{trend.map((row) => <div className="bar-group" key={row.month} title={`${monthName(row.month)}: ${eur(row.income)} Einnahmen, ${eur(row.expense)} Ausgaben`}><div className="bars"><span className="bar bar-income" style={{ height: `${row.income / max * 100}%` }} /><span className="bar bar-expense" style={{ height: `${row.expense / max * 100}%` }} /></div><small>{monthName(row.month)}</small></div>)}</div>
    </section>
    <div className="columns">
      <section className="panel"><div className="panel-heading"><div><h2>Ausgaben nach Kategorie</h2><p>{monthTitle}</p></div></div><CategoryBars slices={expense} tone="expense" /></section>
      <section className="panel"><div className="panel-heading"><div><h2>Einnahmen nach Kategorie</h2><p>{monthTitle}</p></div></div><CategoryBars slices={income} tone="income" /></section>
    </div>
    <section className="panel"><div className="panel-heading"><div><h2>Fixe und variable Ausgaben</h2><p>Nach Kostenart der Kategorie · {monthTitle}</p></div><strong>{eur(costTotal)}</strong></div>
      {costTotal ? <div className="split-block"><div className="split-bar" role="img" aria-label="Fixe und variable Ausgaben"><span className="cost-bar-fixed" style={{ width: `${costs.fixed / costTotal * 100}%` }} /><span className="cost-bar-variable" style={{ width: `${costs.variable / costTotal * 100}%` }} /><span className="cost-bar-unset" style={{ width: `${costs.unset / costTotal * 100}%` }} /></div>
        <div className="split-legend"><span><i className="cost-bar-fixed" />Fix <b>{eur(costs.fixed)}</b></span><span><i className="cost-bar-variable" />Variabel <b>{eur(costs.variable)}</b></span>{costs.unset > 0 && <span><i className="cost-bar-unset" />Nicht festgelegt <b>{eur(costs.unset)}</b></span>}</div></div> : <div className="empty">Keine Ausgaben in diesem Monat.</div>}
    </section>
    <section className="panel"><div className="panel-heading"><div><h2>Aufteilung der Gemeinschaftskosten</h2><p>Anteile der beiden Personen · {monthTitle}</p></div><strong>{eur(split.total)}</strong></div>
      {split.total ? <div className="split-block"><div className="split-bar" role="img" aria-label="Aufteilung der Gemeinschaftskosten"><span className="split-1" style={{ width: `${p1}%` }} /><span className="split-2" style={{ width: `${100 - p1}%` }} /></div>
        <div className="split-legend"><span><i className="legend-split-1" />{personal[0]?.name ?? "Person 1"} <b>{eur(split.person1)}</b> <small>{Math.round(p1)} %</small></span><span><i className="legend-split-2" />{personal[1]?.name ?? "Person 2"} <b>{eur(split.person2)}</b> <small>{Math.round(100 - p1)} %</small></span></div></div> : <div className="empty">Keine gemeinschaftlichen Ausgaben in diesem Monat.</div>}
    </section>
  </>;
}
