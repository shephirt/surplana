"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { eur, inactiveReason, type Plan, type Transfer } from "@/lib/finance";

const periodLabel: Record<string, string> = { MONTHLY: "monatlich", QUARTERLY: "vierteljährlich", HALF_YEARLY: "halbjährlich", YEARLY: "jährlich", ONCE: "einmalig" };

/** Collapsible list of items without payments in the viewed year, so nothing in the database becomes unfindable. */
export default function InactiveItems({ year, plans, transfers, budgetName, onEditPlan, onDeletePlan, onEditTransfer, onDeleteTransfer }: { year: number; plans: Plan[]; transfers: Transfer[]; budgetName: (id: string) => string; onEditPlan: (plan: Plan) => void; onDeletePlan: (plan: Plan) => void; onEditTransfer: (transfer: Transfer) => void; onDeleteTransfer: (transfer: Transfer) => void }) {
  const [open, setOpen] = useState(false);
  const count = plans.length + transfers.length;
  if (count === 0) return null;
  const Chevron = open ? ChevronDown : ChevronRight;
  const actions = (edit: () => void, remove: () => void, what: string) => <span className="row-actions"><button className="edit-button" aria-label={`${what} bearbeiten`} title={`${what} bearbeiten`} onClick={edit}><Pencil size={14} /></button><button className="delete-button" aria-label={`${what} löschen`} title={`${what} löschen`} onClick={remove}><Trash2 size={14} /></button></span>;
  return <section className="panel inactive-panel">
    <button className="reserve-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      <span className="reserve-head"><b>Nicht in {year} aktiv ({count})</b><small>Beginnen später, sind ausgelaufen, einmalig in einem anderen Jahr oder inaktiv</small></span>
      <Chevron size={16} aria-hidden="true" />
    </button>
    {open && <ul className="inactive-list">
      {plans.map((plan) => <li key={plan.id}><span><b>{plan.name}</b><small>{budgetName(plan.budgetId)} · {periodLabel[plan.interval]} · {eur(Number(plan.amountCents))} · {inactiveReason(plan, year)}</small></span>{actions(() => onEditPlan(plan), () => onDeletePlan(plan), "Position")}</li>)}
      {transfers.map((transfer) => <li key={transfer.id}><span><b>{transfer.name}</b><small>{budgetName(transfer.sourceBudgetId)} → {budgetName(transfer.targetBudgetId)} · {periodLabel[transfer.interval] ?? periodLabel.MONTHLY} · {eur(Number(transfer.amountCents))} · {inactiveReason(transfer, year)}</small></span>{actions(() => onEditTransfer(transfer), () => onDeleteTransfer(transfer), "Umbuchung")}</li>)}
    </ul>}
  </section>;
}
