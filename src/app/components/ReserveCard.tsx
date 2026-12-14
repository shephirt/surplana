"use client";

import { PiggyBank } from "lucide-react";
import { eur, type ReserveItem } from "@/lib/finance";

const periodLabel: Record<string, string> = { QUARTERLY: "vierteljährlich", HALF_YEARLY: "halbjährlich", YEARLY: "jährlich" };

/** Monthly savings needed for this budget's non-monthly payments. */
export default function ReserveCard({ name, reserve }: { name: string; reserve: { items: ReserveItem[]; monthlyTotal: number; savedTotal: number } }) {
  return <section className="panel reserve-card"><div className="panel-heading"><div><h2>Monatliche Rücklage</h2><p>Für nicht monatliche Zahlungen von {name}</p></div><span className="card-icon purple"><PiggyBank size={15} /></span></div>
    {reserve.items.length === 0 ? <div className="empty">Keine Ausgaben mit Intervall über einem Monat.</div> : <>
      <div className="reserve-total"><strong>{eur(reserve.monthlyTotal)}</strong><small>pro Monat zurücklegen · Sollstand heute {eur(reserve.savedTotal)}</small></div>
      <ul className="reserve-list">{reserve.items.map((item) => <li key={item.plan.id}><span><b>{item.plan.name}</b><small>{eur(Number(item.plan.amountCents))} {periodLabel[item.plan.interval]}{item.plan.costType === "VARIABLE" ? " · wird laufend verbraucht" : ` · fällig ${item.nextDue ?? "–"}`}</small></span><strong>{eur(item.monthly)}</strong></li>)}</ul>
    </>}
  </section>;
}
