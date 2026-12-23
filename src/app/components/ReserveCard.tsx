"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, PiggyBank } from "lucide-react";
import { eur, type ReserveItem } from "@/lib/finance";

const periodLabel: Record<string, string> = { QUARTERLY: "vierteljährlich", HALF_YEARLY: "halbjährlich", YEARLY: "jährlich" };
const monthLabel = (month: string) => new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`));

/** Monthly savings for this budget's non-monthly payments. Collapsed by default: amount plus what is due next. */
export default function ReserveCard({ name, reserve, headerShown = false }: { headerShown?: boolean; name: string; reserve: { items: ReserveItem[]; monthlyTotal: number; savedTotal: number } }) {
  const [open, setOpen] = useState(false);
  // Variable savings goals are consumed continuously and have no due date.
  const dated = reserve.items.filter((item) => item.plan.costType !== "VARIABLE" && item.nextDue);
  const firstDue = dated.reduce<string | null>((min, item) => (min === null || (item.nextDue as string) < min ? (item.nextDue as string) : min), null);
  const dueNext = firstDue ? dated.filter((item) => item.nextDue === firstDue) : [];
  const Chevron = open ? ChevronDown : ChevronRight;
  return <section className="panel reserve-card">
    <button className="reserve-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      <span className="reserve-icon"><PiggyBank size={15} /></span>
      <span className="reserve-head"><b>Monatliche Rücklage · {name}</b><small>Für nicht monatliche Zahlungen</small></span>
      <Chevron size={16} aria-hidden="true" />
    </button>
    {reserve.items.length === 0 ? <div className="empty">Keine Ausgaben mit Intervall über einem Monat.</div> : <>
      {(!headerShown || open) && <div className="reserve-total"><strong>{eur(reserve.monthlyTotal)}</strong><small>pro Monat zurücklegen · Sollstand heute {eur(reserve.savedTotal)}</small></div>}
      {!headerShown && dueNext.length > 0 && firstDue && <p className="reserve-next">Als Nächstes fällig im {monthLabel(firstDue)}: {dueNext.map((item) => `${item.plan.name} (${eur(Number(item.plan.amountCents))})`).join(", ")}</p>}
      {open && <ul className="reserve-list">{reserve.items.map((item) => <li key={item.plan.id}><span><b>{item.plan.name}</b><small>{eur(Number(item.plan.amountCents))} {periodLabel[item.plan.interval]}{item.plan.costType === "VARIABLE" ? " · wird laufend verbraucht" : ` · fällig ${item.nextDue ?? "–"}`}</small></span><strong>{eur(item.monthly)}</strong></li>)}</ul>}
    </>}
  </section>;
}
