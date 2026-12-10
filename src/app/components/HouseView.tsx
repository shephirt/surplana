"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { eur, houseRows, sortCategories, sumRows, type Budget, type Category, type HouseRow, type Plan } from "@/lib/finance";

const periodLabel: Record<string, string> = { MONTHLY: "monatlich", QUARTERLY: "vierteljährlich", HALF_YEARLY: "halbjährlich", YEARLY: "jährlich", ONCE: "einmalig" };

function CategoryAssign({ houseType, categories, busy, onSet }: { houseType: "PURCHASE" | "RENOVATION"; categories: Category[]; busy: boolean; onSet: (id: string, type: "PURCHASE" | "RENOVATION" | null) => void }) {
  const [id, setId] = useState("");
  const assigned = categories.filter((c) => c.kind === "EXPENSE" && c.houseType === houseType);
  const available = sortCategories(categories.filter((c) => c.kind === "EXPENSE" && c.active && c.houseType !== houseType));
  return <div className="house-assign">
    <div className="chip-list">{assigned.length === 0 ? <small className="hint">Noch keine Kategorie zugeordnet.</small> : assigned.map((c) => <span className="chip" key={c.id}>{c.name}<button aria-label={`${c.name} entfernen`} title="Aus dem Tracker entfernen" disabled={busy} onClick={() => onSet(c.id, null)}><X size={12} /></button></span>)}</div>
    <div className="assign-row"><select value={id} onChange={(event) => setId(event.target.value)} aria-label="Kategorie auswählen"><option value="">Kategorie hinzufügen …</option>{available.map((c) => <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}{c.houseType ? " (bisher anderer Tracker)" : ""}</option>)}</select><button className="small-button" disabled={busy || !id} onClick={() => { onSet(id, houseType); setId(""); }}>Hinzufügen</button></div>
  </div>;
}

function HouseList({ title, subtitle, rows, p1Name, p2Name, budgetName, assign }: { title: string; subtitle: string; rows: HouseRow[]; p1Name: string; p2Name: string; budgetName: (id: string) => string; assign: React.ReactNode }) {
  const monthly = sumRows(rows, "monthly"), paid = sumRows(rows, "paid");
  return <section className="panel"><div className="panel-heading"><div><h2>{title}</h2><p>{subtitle}</p></div><strong>{eur(paid.total)}</strong></div>
    {assign}
    <div className="summary-grid detail-summary house-summary">
      <article className="summary-card"><div className="card-top"><span>{p1Name} bisher</span></div><strong>{eur(paid.person1)}</strong><small>{paid.total ? Math.round(paid.person1 / paid.total * 100) : 0} % · pro Monat {eur(monthly.person1)}</small></article>
      <article className="summary-card"><div className="card-top"><span>{p2Name} bisher</span></div><strong>{eur(paid.person2)}</strong><small>{paid.total ? Math.round(paid.person2 / paid.total * 100) : 0} % · pro Monat {eur(monthly.person2)}</small></article>
      <article className="summary-card total-card"><div className="card-top"><span>Gesamt bisher</span></div><strong>{eur(paid.total)}</strong><small>Pro Monat {eur(monthly.total)}</small></article>
    </div>
    <div className="table-wrap"><table><thead><tr><th>POSITION</th><th>KONTO</th><th>INTERVALL</th><th className="right">{p1Name.toUpperCase()}</th><th className="right">{p2Name.toUpperCase()}</th><th className="right">BISHER GESAMT</th></tr></thead><tbody>
      {rows.map((row) => <tr key={row.plan.id}><td><div className="row-title">{row.plan.name}</div><div className="row-sub">seit {row.plan.startMonth}{row.plan.endMonth ? ` bis ${row.plan.endMonth}` : ""}</div></td><td>{budgetName(row.plan.budgetId)}</td><td><span className="pill">{periodLabel[row.plan.interval]}</span></td><td className="right">{eur(row.paid.person1)}</td><td className="right">{eur(row.paid.person2)}</td><td className="right amount">{eur(row.paid.total)}</td></tr>)}
      {rows.length === 0 && <tr><td colSpan={6} className="empty">Keine Positionen. Füge oben eine Kategorie hinzu.</td></tr>}
    </tbody></table></div></section>;
}

export default function HouseView({ busy, onSet, plans, categories, budgets, month, monthTitle, p1Name, p2Name }: { plans: Plan[]; busy: boolean; onSet: (id: string, type: "PURCHASE" | "RENOVATION" | null) => void; categories: Category[]; budgets: Budget[]; month: string; monthTitle: string; p1Name: string; p2Name: string }) {
  const purchase = useMemo(() => houseRows(plans, categories, budgets, month, "PURCHASE"), [plans, categories, budgets, month]);
  const renovation = useMemo(() => houseRows(plans, categories, budgets, month, "RENOVATION"), [plans, categories, budgets, month]);
  const budgetName = (id: string) => budgets.find((b) => b.id === id)?.name ?? "Unbekannt";
  const total = sumRows([...purchase, ...renovation], "paid");
  return <>
    <p className="hint" style={{ margin: "0 0 14px" }}>Planbasiert: Summe aller bis einschließlich {monthTitle} fälligen Zahlungen der Positionen aus Kategorien mit Haus-Markierung. Gemeinschaftskonten werden nach dem Kostenanteil aufgeteilt, persönliche Budgets zahlt die jeweilige Person allein. Gesamt bisher: <strong>{eur(total.total)}</strong> ({p1Name} {eur(total.person1)} · {p2Name} {eur(total.person2)}).</p>
    <HouseList title="Hauskauf" subtitle="z. B. Kredit, Zinsen, Nebenkosten des Kaufs" rows={purchase} p1Name={p1Name} p2Name={p2Name} budgetName={budgetName} assign={<CategoryAssign houseType="PURCHASE" categories={categories} busy={busy} onSet={onSet} />} />
    <HouseList title="Renovierung" subtitle="Kosten für Umbau und Renovierung" rows={renovation} p1Name={p1Name} p2Name={p2Name} budgetName={budgetName} assign={<CategoryAssign houseType="RENOVATION" categories={categories} busy={busy} onSet={onSet} />} />
  </>;
}
