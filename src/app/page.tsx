"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import YearView from "./components/YearView";
import Reports from "./components/Reports";
import DataPage from "./components/DataPage";
import VersionInfo from "./components/VersionInfo";
import ReserveCard from "./components/ReserveCard";
import HouseView from "./components/HouseView";
import SplitSettings from "./components/SplitSettings";
import { CategoryIcon, CostTypeSelect, HouseTypeSelect, IconPicker } from "./components/CategoryIcon";
import { houseTypeLabel } from "@/lib/category-icons";
import { incomeRatio, reserveItems, planShareTransfers, type ShareOp, cashCents, eur, greetingFor, hourIn, monthlyCents, sortByKindAndName, sortCategories, type Budget, type Category, type Data, type Plan, type Transfer } from "@/lib/finance";
import { AlertTriangle, CalendarRange, ChartColumn, Database, House, Save, ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Archive, ChevronLeft, ChevronRight, CircleCheck, Download, Ellipsis, Landmark, LayoutDashboard, Pencil, Plus, RefreshCw, Tags, Trash2, TrendingUp, User, Users, Wallet, X, type LucideIcon } from "lucide-react";

const currentMonth = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit" }).format(new Date());
const emptyData: Data = { budgets: [], categories: [], plans: [], transfers: [], occurrences: [], settings: { defaultSharePerson1Percent: 50 } };
const navIcon = (item: string, shared = false): LucideIcon => item === "Übersicht" ? LayoutDashboard : item === "Gemeinschaftskonten" ? Users : item === "Kategorien" ? Tags : item === "Jahresansicht" ? CalendarRange : item === "Berichte" ? ChartColumn : item === "Daten" ? Database : item === "Haus" ? House : shared ? Landmark : User;
const greeting = () => greetingFor(hourIn("Europe/Berlin"));
const noticeFor: Record<string, string> = { "delete-plan": "Position gelöscht.", "delete-category": "Kategorie gelöscht.", "delete-transfer": "Umbuchung gelöscht.", "rename-budget": "Name gespeichert.", "archive-budget": "Konto aktualisiert.", "update-category": "Kategorie gespeichert.", "set-default-share": "Standard-Aufteilung gespeichert.", "apply-default-share": "Standard auf alle Positionen angewendet.", "set-category-house": "Haus-Tracker aktualisiert." };
const savedNotice: Record<string, string> = { plan: "Position gespeichert.", "update-plan": "Änderungen gespeichert.", transfer: "Umbuchung gespeichert.", "update-transfer": "Änderungen gespeichert.", budget: "Konto angelegt.", category: "Kategorie gespeichert.", "accept-share": "Anteil als Umbuchungen übernommen." };
type Editing = { type: "plan"; plan: Plan } | { type: "transfer"; transfer: Transfer } | { type: "category"; category: Category } | { type: "person"; budget: Budget } | null;
const periodLabel: Record<string, string> = { MONTHLY: "monatlich", QUARTERLY: "vierteljährlich", HALF_YEARLY: "halbjährlich", YEARLY: "jährlich", ONCE: "einmalig" };

export default function Home() {
  const [data, setData] = useState<Data>(emptyData);
  const [month, setMonth] = useState(currentMonth);
  const [tab, setTab] = useState("Übersicht");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [online, setOnline] = useState(true);
  const [hello, setHello] = useState("Hallo");
  const [editing, setEditing] = useState<Editing>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/data", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setData(result);
      setOnline(true);
      setError("");
    } catch (reason) {
      setOnline(false);
      setError(reason instanceof Error ? reason.message : "Daten konnten nicht geladen werden.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    void refresh();
    setHello(greeting());
    const timer = setInterval(() => setHello(greeting()), 60_000);
    return () => clearInterval(timer);
  }, [refresh]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const save = async (event: FormEvent<HTMLFormElement>, action: string, extra?: Record<string, string>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form).entries());
    setBusy(true);
    try {
      const response = await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, ...extra, action }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      form.reset();
      await refresh();
      setNotice(savedNotice[action] ?? "Gespeichert.");
      return true;
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Speichern fehlgeschlagen."); return false; }
    finally { setBusy(false); }
  };

  const action = async (body: Record<string, string>) => {
    setBusy(true);
    try {
      const response = await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (body.action === "delete-plan") {
        setData((current) => ({ ...current, plans: current.plans.filter((plan) => plan.id !== body.id) }));
      }
      if (body.action === "delete-category") {
        setData((current) => ({ ...current, categories: current.categories.filter((category) => category.id !== body.id) }));
      }
      await refresh();
      setNotice(noticeFor[body.action] ?? "Gespeichert.");
      return true;
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Aktion fehlgeschlagen."); return false; }
    finally { setBusy(false); }
  };

  const activeBudgets = data.budgets.filter((b) => b.active && !b.archived);
  const activeBudgetIds = new Set(activeBudgets.map((budget) => budget.id));
  const personal = activeBudgets.filter((b) => b.kind === "PERSONAL");
  const shared = activeBudgets.filter((b) => b.kind === "SHARED");
  const budgetName = (id: string) => data.budgets.find((b) => b.id === id)?.name ?? "Unbekannt";
  const categoryName = (id: string | null) => data.categories.find((c) => c.id === id)?.name ?? "Ohne Kategorie";
  const planApplies = (plan: Plan) => plan.active && activeBudgetIds.has(plan.budgetId) && (plan.interval === "ONCE" ? plan.startMonth === month : plan.startMonth <= month && (!plan.endMonth || plan.endMonth >= month));
  const transferApplies = (item: Transfer) => cashCents(item, month) > 0;
  const plans = sortByKindAndName(data.plans.filter(planApplies));
  const sharedPlans = plans.filter((plan) => shared.some((budget) => budget.id === plan.budgetId));
  const transfers = data.transfers.filter(transferApplies);

  const numbers = useMemo(() => {
    const byBudget = new Map<string, { income: number; expense: number; incoming: number; outgoing: number; sharedExpenseShare: number; fixed: number; variable: number; unset: number }>();
    for (const budget of activeBudgets) byBudget.set(budget.id, { income: 0, expense: 0, incoming: 0, outgoing: 0, sharedExpenseShare: 0, fixed: 0, variable: 0, unset: 0 });
    for (const plan of plans) {
      if (plan.interval === "ONCE" && plan.startMonth !== month) continue;
      const entry = byBudget.get(plan.budgetId);
      if (entry) {
        const amount = monthlyCents(plan);
        entry[plan.kind === "INCOME" ? "income" : "expense"] += amount;
        if (plan.kind === "EXPENSE") entry[plan.costType === "FIXED" ? "fixed" : plan.costType === "VARIABLE" ? "variable" : "unset"] += amount;
        if (plan.kind === "EXPENSE" && data.budgets.find((budget) => budget.id === plan.budgetId)?.kind === "SHARED") {
          const firstShare = Math.round(amount * plan.sharePerson1Percent / 100);
          if (personal[0]) byBudget.get(personal[0].id)!.sharedExpenseShare += firstShare;
          if (personal[1]) byBudget.get(personal[1].id)!.sharedExpenseShare += amount - firstShare;
        }
      }
    }
    for (const transfer of transfers) {
      const source = byBudget.get(transfer.sourceBudgetId);
      const target = byBudget.get(transfer.targetBudgetId);
      const amount = Number(transfer.amountCents);
      if (source) source.outgoing += amount;
      if (target) target.incoming += amount;
    }
    return byBudget;
  }, [activeBudgets, personal, plans, transfers, data.budgets, month]);

  const budgetMetrics = (budget: Budget) => {
    const item = numbers.get(budget.id) ?? { income: 0, expense: 0, incoming: 0, outgoing: 0, sharedExpenseShare: 0, fixed: 0, variable: 0, unset: 0 };
    return { ...item, net: item.income - item.expense + item.incoming - item.outgoing };
  };
  const household = activeBudgets.reduce((sum, budget) => {
    const m = budgetMetrics(budget);
    return { income: sum.income + m.income, expense: sum.expense + m.expense, net: sum.net + m.income - m.expense, fixed: sum.fixed + m.fixed, variable: sum.variable + m.variable, unset: sum.unset + m.unset };
  }, { income: 0, expense: 0, net: 0, fixed: 0, variable: 0, unset: 0 });
  const sharedNet = shared.reduce((sum, budget) => sum + budgetMetrics(budget).net, 0);

  const monthTitle = new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric", timeZone: "Europe/Berlin" }).format(new Date(`${month}-01T12:00:00+01:00`));
  const nav = [{ key: "Übersicht", label: "Übersicht" }, ...personal.map((b) => ({ key: b.id, label: b.name })), ...["Gemeinschaftskonten", "Jahresansicht", "Haus", "Berichte", "Kategorien", "Daten"].map((k) => ({ key: k, label: k }))];
  const selectedBudget = personal.find((b) => b.id === tab);
  const tabTitle = selectedBudget?.name ?? tab;
  const p1Name = personal[0]?.name ?? "Person 1";
  const p2Name = personal[1]?.name ?? "Person 2";

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Wallet size={16} /></div><div><strong>SurPlana</strong><span>Haushaltsplanung</span></div></div>
        <div className="nav-caption">MENÜ</div>
        <nav>{nav.map((item) => { const Icon = navIcon(item.key, false); return <button key={item.key} className={`nav-item ${tab === item.key ? "selected" : ""}`} onClick={() => setTab(item.key)}><span className="nav-icon"><Icon size={17} /></span>{item.label}</button>; })}</nav>
        <div className="sidebar-bottom"><span className={`status-dot ${online ? "" : "offline"}`} /> {online ? "Datenbank verbunden" : "Keine Verbindung"}<VersionInfo variant="sidebar" /></div>
      </aside>

      <section className="main-area">
        <header className="topbar"><div className="breadcrumb">Finanzplanung <span>/</span> {tabTitle}</div><div className="top-actions"><a href="/api/export" style={{ color: "#705fe0", fontSize: 13, fontWeight: 600, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5 }}><Download size={13} />CSV exportieren</a><button className="icon-button" title="Aktualisieren" onClick={() => void refresh()}><RefreshCw size={15} /></button><div className="avatar">FV</div></div></header>
        <div className="content">
          <div className="page-heading"><div><div className="eyebrow">HAUSHALTSPLANUNG</div><h1 className="title-row">{tab === "Übersicht" ? hello : tabTitle}{selectedBudget && <button className="edit-button title-edit" title="Namen ändern" aria-label="Namen ändern" onClick={() => setEditing({ type: "person", budget: selectedBudget })}><Pencil size={15} /></button>}</h1><p>{tab === "Übersicht" ? "Hier ist der Überblick über eure Finanzen." : `Planung und Entwicklung für ${tabTitle}.`}</p></div>{!["Jahresansicht", "Kategorien", "Daten"].includes(tab) && <div className="month-picker"><button aria-label="Vormonat" onClick={() => setMonth((v) => { const d = new Date(`${v}-01T12:00:00`); d.setMonth(d.getMonth() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; })}><ChevronLeft size={18} /></button><span>{monthTitle}</span><button aria-label="Nächster Monat" onClick={() => setMonth((v) => { const d = new Date(`${v}-01T12:00:00`); d.setMonth(d.getMonth() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; })}><ChevronRight size={18} /></button></div>}</div>
          {notice && <div className="toast" role="status"><CircleCheck size={15} />{notice}</div>}
          {error && <div className="alert"><span>{error}</span><button aria-label="Meldung schließen" onClick={() => setError("")}><X size={15} /></button></div>}
          {loading ? <div className="loading">Daten werden geladen …</div> : <>
            {tab === "Übersicht" && <>
              <div className="summary-grid">
                <article className="summary-card total-card"><div className="card-top"><span>Haushaltsüberschuss</span><span className="card-icon purple"><TrendingUp size={15} /></span></div><strong>{eur(household.net)}</strong><small>Geplante Einnahmen minus Ausgaben</small><div className="mini-progress"><span style={{ width: `${household.income ? Math.min(100, Math.max(4, household.net / household.income * 100)) : 0}%` }} /></div></article>
                <article className="summary-card"><div className="card-top"><span>Einnahmen gesamt</span><span className="card-icon green"><ArrowDownLeft size={15} /></span></div><strong>{eur(household.income)}</strong><small>Alle Budgets · {monthTitle}</small><div className="card-foot positive"><TrendingUp size={12} /> Geplant</div></article>
                <article className="summary-card"><div className="card-top"><span>Ausgaben gesamt</span><span className="card-icon orange"><ArrowUpRight size={15} /></span></div><strong>{eur(household.expense)}</strong><small>Persönlich und gemeinschaftlich</small><CostSplit fixed={household.fixed} variable={household.variable} unset={household.unset} /><div className="card-foot neutral">Inkl. periodischer Monatswerte</div></article>
                <article className="summary-card"><div className="card-top"><span>Gemeinschaftsbudget</span><span className="card-icon blue"><Landmark size={15} /></span></div><strong className={sharedNet < 0 ? "negative" : ""}>{eur(sharedNet)}</strong><small>{shared.length} {shared.length === 1 ? "Gemeinschaftskonto" : "Gemeinschaftskonten"}</small><div className={`card-foot ${sharedNet < 0 ? "negative" : "positive"}`}>{sharedNet < 0 ? <><AlertTriangle size={12} /> Finanzierungslücke</> : <><CircleCheck size={12} /> Finanzierung gedeckt</>}</div></article>
              </div>
              <div className="section-title"><div><h2>Budgets im Überblick</h2><p>Monatliche Planung und verfügbare Beträge</p></div><button className="text-button" onClick={() => setTab("Gemeinschaftskonten")}>Konten verwalten <ArrowRight size={14} /></button></div>
              <div className="budget-grid">{personal.map((budget) => <BudgetCard key={budget.id} budget={budget} metrics={budgetMetrics(budget)} />)}{shared.map((budget) => <BudgetCard key={budget.id} budget={budget} metrics={budgetMetrics(budget)} shared />)}</div>
              <div className="columns"><section className="panel"><div className="panel-heading"><div><h2>Geplante Positionen</h2><p>{plans.length} aktive Einnahmen und Ausgaben für {monthTitle}</p></div><button className="small-button" onClick={() => setTab("Gemeinschaftskonten")}><Plus size={12} /> Position</button></div><div className="table-wrap scroll-list"><table><thead><tr><th>POSITION</th><th>BUDGET</th><th>INTERVALL</th><th className="right">MONATSWERT</th></tr></thead><tbody>{plans.map((plan) => <tr key={plan.id}><td><div className="row-title">{plan.name}<CostBadge plan={plan} /></div><div className="row-sub"><span className="cat-icon"><CategoryIcon name={data.categories.find((c) => c.id === plan.categoryId)?.icon} size={12} />{categoryName(plan.categoryId)}</span></div></td><td>{budgetName(plan.budgetId)}</td><td><span className="pill">{periodLabel[plan.interval]}</span></td><td className={`right amount ${plan.kind === "INCOME" ? "income" : ""}`}>{plan.kind === "INCOME" ? "+" : "−"}{eur(monthlyCents(plan))}</td></tr>)}{plans.length === 0 && <tr><td colSpan={4} className="empty">Noch keine Planpositionen angelegt.</td></tr>}</tbody></table></div></section>
              <section className="panel transfer-panel"><div className="panel-heading"><div><h2>Umbuchungen</h2><p>Geplante Umbuchungen im Monat</p></div><span className="transfer-symbol"><ArrowLeftRight size={16} /></span></div><div className="transfer-list scroll-list">{transfers.map((transfer) => { return <div className="transfer-row" key={transfer.id}><div className="transfer-route"><div className="route-icon"><ArrowLeftRight size={15} /></div><div><strong>{transfer.name}</strong><small>{budgetName(transfer.sourceBudgetId)} → {budgetName(transfer.targetBudgetId)}</small></div></div><div className="transfer-amount"><strong>{eur(Number(transfer.amountCents))}</strong><small>{periodLabel[transfer.interval] ?? periodLabel.MONTHLY}</small></div></div>; })}{transfers.length === 0 && <div className="empty transfer-empty">Noch keine Umbuchungen geplant.</div>}</div><button className="panel-link" onClick={() => setTab("Gemeinschaftskonten")}>Alle Umbuchungen ansehen <ArrowRight size={14} /></button></section></div>
            </>}

            {selectedBudget && <BudgetDetail reserve={reserveItems(data.plans, data.budgets, month, [selectedBudget.id])} defaultShare={data.settings.defaultSharePerson1Percent} budget={selectedBudget} budgets={activeBudgets} transfers={transfers.filter((t) => t.sourceBudgetId === selectedBudget.id || t.targetBudgetId === selectedBudget.id)} shareOps={planShareTransfers(data.plans, data.budgets, data.transfers, selectedBudget.id, month)} onAcceptShare={() => void action({ action: "accept-share", budgetId: selectedBudget.id, month })} budgetName={budgetName} p1Name={p1Name} p2Name={p2Name} onEditTransfer={(transfer) => setEditing({ type: "transfer", transfer })} onDeleteTransfer={(transfer) => { if (window.confirm(`Umbuchung „${transfer.name}“ wirklich löschen?`)) void action({ action: "delete-transfer", id: transfer.id }); }} plans={plans.filter((p) => p.budgetId === selectedBudget.id)} metrics={budgetMetrics(selectedBudget)} categories={data.categories} save={save} busy={busy} month={month} onDelete={(id) => { if (window.confirm("Planposition wirklich löschen?")) void action({ action: "delete-plan", id }); }} onEdit={(plan) => setEditing({ type: "plan", plan })} />}

            {tab === "Gemeinschaftskonten" && <div className="management-layout"><section className="management-main"><div className="section-title"><div><h2>Gemeinschaftskonten</h2><p>Verwaltet gemeinsame Ausgaben auf beliebig vielen Konten.</p></div></div><div className="shared-account-grid">{shared.map((budget) => <SharedAccount key={budget.id} budget={budget} metrics={budgetMetrics(budget)} rename={(name) => void action({ action: "rename-budget", id: budget.id, name })} archive={() => void action({ action: "archive-budget", id: budget.id })} />)}{shared.length === 0 && <div className="empty account-empty">Noch keine Gemeinschaftskonten. Lege rechts euer erstes Konto an.</div>}</div>
              {shared.map((budget) => { const reserve = reserveItems(data.plans, data.budgets, month, [budget.id]); return reserve.items.length > 0 ? <ReserveCard key={budget.id} name={budget.name} reserve={reserve} /> : null; })}
              <div className="section-title inner-title"><div><h2>Planpositionen & Transfers</h2><p>Ein- und Auszahlungen für {monthTitle}</p></div></div>
              <section className="panel"><div className="table-wrap"><table><thead><tr><th>POSITION</th><th>KONTO</th><th>ART</th><th>INTERVALL</th><th className="right">MONATSWERT</th><th /></tr></thead><tbody>
                {sharedPlans.map((plan) => {
                  const monthlyAmount = monthlyCents(plan);
                  const person1Amount = Math.round(monthlyAmount * plan.sharePerson1Percent / 100);
                  const person2Amount = monthlyAmount - person1Amount;
                  return <tr key={plan.id}><td><div className="row-title">{plan.name}<CostBadge plan={plan} /></div><div className="row-sub">{categoryName(plan.categoryId)}{plan.kind === "EXPENSE" ? ` · ${p1Name} ${plan.sharePerson1Percent}% (${eur(person1Amount)}) · ${p2Name} ${plan.sharePerson2Percent}% (${eur(person2Amount)})` : ""}</div></td><td>{budgetName(plan.budgetId)}</td><td><span className={`type-dot ${plan.kind === "INCOME" ? "dot-income" : "dot-expense"}`} />{plan.kind === "INCOME" ? "Einnahme" : "Ausgabe"}</td><td>{periodLabel[plan.interval]}</td><td className="right amount">{eur(monthlyAmount)}</td><td className="row-actions"><button className="edit-button" title="Position bearbeiten" aria-label="Position bearbeiten" onClick={() => setEditing({ type: "plan", plan })}><Pencil size={14} /></button><button className="delete-button" title="Position löschen" aria-label="Position löschen" onClick={() => { if (window.confirm(`Position „${plan.name}“ wirklich löschen?`)) void action({ action: "delete-plan", id: plan.id }); }}><Trash2 size={14} /></button></td></tr>;
                })}
                {sharedPlans.length === 0 && <tr><td colSpan={6} className="empty">Keine gemeinschaftlichen Planpositionen.</td></tr>}
              </tbody></table></div></section>
              <section className="panel transfer-management"><div className="panel-heading"><div><h2>Umbuchungen im Monat</h2><p>Interne Transfers werden in der Gesamtsumme konsolidiert.</p></div></div>{transfers.map((transfer) => <TransferRow key={transfer.id} transfer={transfer} budgetName={budgetName} onEdit={() => setEditing({ type: "transfer", transfer })} onDelete={() => { if (window.confirm(`Umbuchung „${transfer.name}“ wirklich löschen?`)) void action({ action: "delete-transfer", id: transfer.id }); }} />)}{transfers.length === 0 && <div className="empty">Noch keine Umbuchungspläne.</div>}</section>
            </section><aside className="management-side"><SplitSettings current={data.settings.defaultSharePerson1Percent} ratio={incomeRatio(data.plans, data.budgets, month)} p1Name={p1Name} p2Name={p2Name} monthTitle={monthTitle} busy={busy} onSave={(share) => void action({ action: "set-default-share", sharePerson1Percent: String(share) })} onApply={() => void action({ action: "apply-default-share" })} /><section className="panel form-panel"><div className="panel-heading"><div><h2>Konto hinzufügen</h2><p>Ein weiteres Gemeinschaftskonto anlegen</p></div></div><form onSubmit={(event) => void save(event, "budget")}><label>Kontoname<input name="name" placeholder="z. B. Urlaubskonto" required /></label><button className="primary-button" disabled={busy}><Plus size={14} /> Gemeinschaftskonto anlegen</button></form></section>
              <section className="panel form-panel"><div className="panel-heading"><div><h2>Planposition anlegen</h2><p>Einnahme oder Ausgabe planen</p></div></div><PlanForm key={`shared-${data.settings.defaultSharePerson1Percent}`} budgets={shared} categories={data.categories} month={month} save={save} busy={busy} p1Name={p1Name} p2Name={p2Name} defaultShare={data.settings.defaultSharePerson1Percent} /></section>
              <section className="panel form-panel"><div className="panel-heading"><div><h2>Umbuchung planen</h2><p>Zwischen beliebigen Budgets transferieren</p></div></div><TransferForm budgets={activeBudgets} month={month} save={save} busy={busy} /></section></aside></div>}

            {tab === "Jahresansicht" && <YearView plans={data.plans} budgets={data.budgets} initialYear={Number(month.slice(0, 4))} />}
            {tab === "Haus" && <HouseView busy={busy} onSet={(id, houseType) => void action({ action: "set-category-house", id, houseType: houseType ?? "" })} plans={data.plans} categories={data.categories} budgets={data.budgets} month={month} monthTitle={monthTitle} p1Name={p1Name} p2Name={p2Name} />}
            {tab === "Berichte" && <Reports plans={data.plans} categories={data.categories} budgets={data.budgets} month={month} monthTitle={monthTitle} />}
            {tab === "Daten" && <DataPage onImported={refresh} onError={setError} onNotice={setNotice} />}
            {tab === "Kategorien" && <CategoryPage categories={data.categories} save={save} busy={busy} onDelete={(id) => void action({ action: "delete-category", id })} onEdit={(category) => setEditing({ type: "category", category })} />}
          </>}
          {editing && <div className="dialog-backdrop" onClick={() => setEditing(null)}><div className="dialog form-panel" role="dialog" aria-modal="true" aria-label="Bearbeiten" onClick={(event) => event.stopPropagation()}>
            <div className="panel-heading"><div><h2>{editing.type === "plan" ? "Position bearbeiten" : editing.type === "transfer" ? "Umbuchung bearbeiten" : editing.type === "category" ? "Kategorie bearbeiten" : "Namen ändern"}</h2><p>{editing.type === "plan" ? editing.plan.name : editing.type === "transfer" ? editing.transfer.name : editing.type === "category" ? editing.category.name : editing.budget.name}</p></div><button className="icon-button" aria-label="Schließen" onClick={() => setEditing(null)}><X size={15} /></button></div>
            {editing.type === "category" ? <form key={editing.category.id} onSubmit={(event) => void save(event, "update-category", { id: editing.category.id }).then((ok) => { if (ok) setEditing(null); })}><label>Name<input name="name" defaultValue={editing.category.name} required autoFocus /></label><IconPicker initial={editing.category.icon} /><HouseTypeSelect initial={editing.category.houseType} disabled={editing.category.kind === "INCOME"} /><button className="primary-button" disabled={busy}><Save size={14} /> Änderungen speichern</button></form>
            : editing.type === "person" ? <form key={editing.budget.id} onSubmit={(event) => void save(event, "rename-budget", { id: editing.budget.id }).then((ok) => { if (ok) setEditing(null); })}><label>Name<input name="name" defaultValue={editing.budget.name} required autoFocus /></label><small className="hint">Der Name wird in der gesamten App verwendet.</small><button className="primary-button" disabled={busy}><Save size={14} /> Speichern</button></form>
            : editing.type === "plan" ? <PlanForm key={editing.plan.id} initial={editing.plan} budgets={data.budgets.filter((b) => (b.active && !b.archived) || b.id === editing.plan.budgetId)} categories={data.categories} month={month} save={save} busy={busy} p1Name={p1Name} p2Name={p2Name} defaultShare={data.settings.defaultSharePerson1Percent} onSaved={() => setEditing(null)} /> : <TransferForm key={editing.transfer.id} initial={editing.transfer} budgets={activeBudgets} month={month} save={save} busy={busy} onSaved={() => setEditing(null)} />}
          </div></div>}
          <footer className="footer"><VersionInfo variant="footer" /><span>Alle Beträge in Euro · Europe/Berlin</span></footer>
        </div>
      </section>
    </main>
  );
}

function CostBadge({ plan }: { plan: Plan }) {
  if (plan.kind !== "EXPENSE" || !plan.costType) return null;
  return <span className={`cost-badge cost-${plan.costType.toLowerCase()}`}>{plan.costType === "FIXED" ? "Fix" : "Variabel"}</span>;
}

function CostSplit({ fixed, variable, unset, extra, compact = false }: { fixed: number; variable: number; unset: number; extra?: { label: string; value: number }; compact?: boolean }) {
  const total = fixed + variable + unset + (extra?.value ?? 0);
  if (total <= 0) return null;
  const pct = (value: number) => `${Math.round(value / total * 100)} %`;
  return <div className={`cost-split ${compact ? "compact" : ""}`} aria-label="Aufteilung nach Kostenart">
    <div className="cost-mini-bar" aria-hidden="true"><span className="cost-bar-fixed" style={{ width: `${fixed / total * 100}%` }} /><span className="cost-bar-variable" style={{ width: `${variable / total * 100}%` }} /><span className="cost-bar-extra" style={{ width: `${(extra?.value ?? 0) / total * 100}%` }} /><span className="cost-bar-unset" style={{ width: `${unset / total * 100}%` }} /></div>
    <ul>
      <li><i className="cost-bar-fixed" />Fix <b>{eur(fixed)}</b> <small>{pct(fixed)}</small></li>
      <li><i className="cost-bar-variable" />Variabel <b>{eur(variable)}</b> <small>{pct(variable)}</small></li>
      {extra && <li><i className="cost-bar-extra" />{extra.label} <b>{eur(extra.value)}</b> <small>{pct(extra.value)}</small></li>}
      {unset > 0 && <li><i className="cost-bar-unset" />Ohne Zuordnung <b>{eur(unset)}</b> <small>{pct(unset)}</small></li>}
    </ul>
  </div>;
}

function BudgetCard({ budget, metrics, shared = false }: { budget: Budget; metrics: { income: number; expense: number; incoming: number; outgoing: number; sharedExpenseShare: number; fixed: number; variable: number; unset: number; net: number }; shared?: boolean }) {
  const incoming = metrics.income + metrics.incoming;
  const outgoings = metrics.expense + metrics.outgoing;
  const progress = incoming ? Math.min(100, (outgoings / incoming) * 100) : 0;
  return <article className={`budget-card ${shared ? "shared-card" : ""}`}>
    <div className="budget-head"><div className={`budget-avatar ${shared ? "avatar-blue" : "avatar-violet"}`}>{shared ? <Landmark size={16} /> : <User size={16} />}</div><div className="budget-heading"><strong>{budget.name}</strong><small>{shared ? "Gemeinschaftskonto" : "Persönliches Budget"}</small></div><span className="more"><Ellipsis size={18} /></span></div>
    <div className="budget-balance"><span>{shared ? "Kontoplan" : "Verfügbarer Betrag"}</span><strong className={metrics.net < 0 ? "negative" : ""}>{eur(metrics.net)}</strong></div>
    <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
    <div className="budget-stats"><span><i className="legend-income" />Einnahmen <b>{eur(incoming)}</b></span><span><i className="legend-expense" />Ausgaben <b>{eur(outgoings)}</b></span></div>
    <CostSplit fixed={metrics.fixed} variable={metrics.variable} unset={metrics.unset} extra={metrics.outgoing > 0 ? { label: "Umbuchungen", value: metrics.outgoing } : undefined} compact />
    {!shared && metrics.sharedExpenseShare > 0 && <div className="budget-stats transfer-stats"><span>Gemeinschaftsanteil <b>{eur(metrics.sharedExpenseShare)}</b></span></div>}
    {(metrics.incoming || metrics.outgoing) ? <div className="budget-stats transfer-stats"><span>Eingang <b>{eur(metrics.incoming)}</b></span><span>Ausgang <b>{eur(metrics.outgoing)}</b></span></div> : null}
  </article>;
}

function BudgetDetail({ reserve, defaultShare, budget, budgets, transfers, shareOps, onAcceptShare, budgetName, p1Name, p2Name, onEditTransfer, onDeleteTransfer, plans, metrics, categories, save, busy, month, onDelete, onEdit }: { reserve: ReturnType<typeof reserveItems>; defaultShare: number; budget: Budget; budgets: Budget[]; transfers: Transfer[]; shareOps: { ops: ShareOp[]; total: number; pending: number }; onAcceptShare: () => void; budgetName: (id: string) => string; p1Name: string; p2Name: string; onEditTransfer: (transfer: Transfer) => void; onDeleteTransfer: (transfer: Transfer) => void; plans: Plan[]; metrics: { income: number; expense: number; incoming: number; outgoing: number; sharedExpenseShare: number; fixed: number; variable: number; unset: number; net: number }; categories: Category[]; save: (event: FormEvent<HTMLFormElement>, action: string, extra?: Record<string, string>) => Promise<boolean>; busy: boolean; month: string; onDelete: (id: string) => void; onEdit: (plan: Plan) => void }) {
  return <>
    <div className="summary-grid detail-summary">
      <article className="summary-card"><div className="card-top"><span>Einnahmen</span><span className="card-icon green"><ArrowDownLeft size={15} /></span></div><strong>{eur(metrics.income)}</strong><small>Monatswerte</small></article>
      <article className="summary-card"><div className="card-top"><span>Ausgaben</span><span className="card-icon orange"><ArrowUpRight size={15} /></span></div><strong>{eur(metrics.expense)}</strong><small>Persönliche Planpositionen</small><CostSplit fixed={metrics.fixed} variable={metrics.variable} unset={metrics.unset} /></article>
      <article className="summary-card"><div className="card-top"><span>Umbuchungen (netto)</span><span className="card-icon blue"><ArrowLeftRight size={15} /></span></div><strong className={metrics.incoming - metrics.outgoing < 0 ? "negative" : ""}>{eur(metrics.incoming - metrics.outgoing)}</strong><small>Eingang {eur(metrics.incoming)} · Ausgang {eur(metrics.outgoing)}</small></article>
      <article className="summary-card total-card"><div className="card-top"><span>Verfügbarer Restbetrag</span><span className="card-icon purple"><Wallet size={15} /></span></div><strong>{eur(metrics.net)}</strong><small>Nach Ausgaben und Umbuchungen</small></article>
    </div>
    <ReserveCard name={budget.name} reserve={reserve} />
    {shareOps.ops.length > 0 && <section className="panel share-accept"><div><strong>Dein Anteil an den Gemeinschaftskosten: {eur(shareOps.total)}</strong><p>Mit „Anteil übernehmen“ werden monatliche Umbuchungen von {budget.name} auf die Gemeinschaftskonten angelegt. Erst dadurch mindert der Anteil deinen Restbetrag. Bereits automatisch angelegte Umbuchungen werden bei geänderten Beträgen angepasst.</p>
      <ul>{shareOps.ops.map((op) => <li key={op.accountId}><span>{budgetName(op.accountId)}</span><b>{eur(op.amount)}</b><small>{op.type === "keep" ? "übernommen" : op.type === "create" ? "neu" : op.type === "remove" ? "entfällt" : "ändert sich"}</small></li>)}</ul></div>
      <button className="primary-button" disabled={busy || shareOps.pending === 0} onClick={() => { if (window.confirm(`Umbuchungen für ${shareOps.pending} Gemeinschaftskonto/-konten anlegen bzw. anpassen?\n\n${shareOps.ops.filter((op) => op.type !== "keep").map((op) => `${budgetName(op.accountId)}: ${eur(op.amount)} / Monat`).join("\n")}`)) onAcceptShare(); }}><ArrowLeftRight size={14} /> {shareOps.pending === 0 ? "Anteil übernommen" : "Anteil übernehmen"}</button></section>}
    <div className="management-layout"><section className="management-main"><section className="panel"><div className="panel-heading"><div><h2 className="person-heading">Planpositionen</h2><p>{budget.name} · Stand {month}</p></div></div><div className="table-wrap"><table><thead><tr><th>POSITION</th><th>KATEGORIE</th><th>PERIODE</th><th className="right">MONATSWERT</th><th /></tr></thead><tbody>{plans.map((plan) => <tr key={plan.id}><td><div className="row-title">{plan.name}<CostBadge plan={plan} /></div><div className="row-sub">{plan.kind === "INCOME" ? "Einnahme" : "Ausgabe"}</div></td><td>{(() => { const category = categories.find((c) => c.id === plan.categoryId); return <span className="cat-icon"><CategoryIcon name={category?.icon} />{category?.name ?? "Ohne Kategorie"}</span>; })()}</td><td>{periodLabel[plan.interval]} · {eur(Number(plan.amountCents))}</td><td className="right amount">{eur(monthlyCents(plan))}</td><td className="row-actions"><button className="edit-button" title="Planposition bearbeiten" aria-label="Planposition bearbeiten" onClick={() => onEdit(plan)}><Pencil size={14} /></button><button className="delete-button" title="Planposition löschen" aria-label="Planposition löschen" onClick={() => onDelete(plan.id)}><Trash2 size={14} /></button></td></tr>)}{plans.length === 0 && <tr><td colSpan={5} className="empty">Für diesen Monat gibt es noch keine Positionen.</td></tr>}</tbody></table></div></section>
      <section className="panel transfer-management"><div className="panel-heading"><div><h2>Umbuchungen</h2><p>Ein- und Ausgänge von {budget.name} · {month}</p></div></div>
        {transfers.map((transfer) => <TransferRow key={transfer.id} transfer={transfer} perspective={budget.id} budgetName={budgetName} onEdit={() => onEditTransfer(transfer)} onDelete={() => onDeleteTransfer(transfer)} />)}
        {transfers.length === 0 && <div className="empty">Für diesen Monat sind keine Umbuchungen geplant.</div>}
      </section></section>
      <aside className="management-side"><section className="panel form-panel"><div className="panel-heading"><div><h2>Position hinzufügen</h2><p>Neue Einnahme oder Ausgabe</p></div></div><PlanForm key={`${budget.id}-${defaultShare}`} budgets={[budget]} categories={categories} month={month} save={save} busy={busy} p1Name={p1Name} p2Name={p2Name} defaultShare={defaultShare} /></section>
        <section className="panel form-panel"><div className="panel-heading"><div><h2>Umbuchung planen</h2><p>Von oder an {budget.name}</p></div></div><TransferForm key={budget.id} budgets={budgets} defaultSourceId={budget.id} month={month} save={save} busy={busy} /></section></aside></div>
  </>;
}

function PlanForm({ budgets, categories, month, save, busy, initial, onSaved, p1Name = "Person 1", p2Name = "Person 2", defaultShare = 50 }: { defaultShare?: number; budgets: Budget[]; categories: Category[]; month: string; save: (event: FormEvent<HTMLFormElement>, action: string, extra?: Record<string, string>) => Promise<boolean>; busy: boolean; initial?: Plan; onSaved?: () => void; p1Name?: string; p2Name?: string }) {
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
  const [splitError, setSplitError] = useState("");
  const [costType, setCostType] = useState(initial?.costType ?? "");
  const [planInterval, setPlanInterval] = useState(initial?.interval ?? "MONTHLY");
  const [budgetId, setBudgetId] = useState(initial?.budgetId ?? budgets[0]?.id ?? "");
  const [share1, setShare1] = useState(String(initial?.sharePerson1Percent ?? defaultShare));
  const hasSharedBudget = budgets.find((budget) => budget.id === budgetId)?.kind === "SHARED";
  const share1Number = Number(share1);
  const shareValid = share1 !== "" && Number.isInteger(share1Number) && share1Number >= 0 && share1Number <= 100;
  const selectedCategory = categories.find((category) => category.id === categoryId);
  const kind = selectedCategory?.kind;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    if (hasSharedBudget && kind === "EXPENSE" && !shareValid) {
      event.preventDefault();
      setSplitError("Der Anteil muss eine ganze Zahl zwischen 0 und 100 sein.");
      return;
    }
    setSplitError("");
    void save(event, initial ? "update-plan" : "plan", { sharePerson1Percent: shareValid ? String(share1Number) : "50", ...(initial ? { id: initial.id } : {}) }).then((ok) => { if (ok) onSaved?.(); });
  };
  return <form onSubmit={submit} onReset={() => { setCostType(initial?.costType ?? ""); setPlanInterval(initial?.interval ?? "MONTHLY"); }}>
    <label>Bezeichnung<input name="name" placeholder="z. B. Miete" defaultValue={initial?.name} required /></label>
    <label>Budget<select name="budgetId" value={budgetId} onChange={(event) => { const next = event.target.value; const wasShared = budgets.find((b) => b.id === budgetId)?.kind === "SHARED"; const willBeShared = budgets.find((b) => b.id === next)?.kind === "SHARED"; setBudgetId(next); if (willBeShared && !wasShared) { setShare1(String(defaultShare)); setSplitError(""); } }} required>{budgets.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
    <div className="form-two"><label>Kategorie<select name="categoryId" value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setSplitError(""); }} required><option value="" disabled>Bitte auswählen</option>{sortCategories(categories.filter((c) => c.active)).map((c) => <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}</option>)}</select></label><label>Art<input value={kind === "INCOME" ? "Einnahme" : kind === "EXPENSE" ? "Ausgabe" : "Wird durch Kategorie bestimmt"} readOnly /></label></div>
    {hasSharedBudget && kind === "EXPENSE" && <>
      <div className="form-two"><label>Anteil {p1Name} (%)<input name="sharePerson1Percent" type="number" min="0" max="100" step="1" value={share1} onChange={(event) => { setShare1(event.target.value); setSplitError(""); }} required /></label><label>Anteil {p2Name} (%)<input value={shareValid ? 100 - share1Number : ""} readOnly tabIndex={-1} /></label></div>
      <small style={{ marginTop: -7, color: "#858b9a", fontSize: 12 }}>Nur ein Anteil wird gepflegt, der zweite ergibt sich automatisch (Standard: {defaultShare}:{100 - defaultShare}).</small>
      {splitError && <div className="alert" role="alert">{splitError}</div>}
    </>}
    {kind === "EXPENSE" && <CostTypeSelect initial={initial?.costType} onChange={setCostType} />}
    {kind === "EXPENSE" && costType === "VARIABLE" && planInterval !== "MONTHLY" && planInterval !== "ONCE" && <label className="check-label"><input type="checkbox" name="saveUp" value="true" defaultChecked={initial?.saveUp} /><span>Dafür ansparen<small>Variable Schätzung, die laufend verbraucht wird (z. B. Urlaub). Die Position erscheint in der monatlichen Rücklage.</small></span></label>}
    <div className="form-two"><label>Betrag €<input name="amount" type="number" min="0.01" step="0.01" placeholder="0,00" defaultValue={initial ? (Number(initial.amountCents) / 100).toFixed(2) : undefined} required /></label><label>Intervall<select name="interval" value={planInterval} onChange={(event) => setPlanInterval(event.target.value)}><option value="MONTHLY">Monatlich</option><option value="QUARTERLY">Vierteljährlich</option><option value="HALF_YEARLY">Halbjährlich</option><option value="YEARLY">Jährlich</option><option value="ONCE">Einmalig</option></select></label></div>
    <label>Ab Monat<input name="startMonth" type="month" defaultValue={initial?.startMonth ?? month} required /></label>
    <label>Ende (optional)<input name="endMonth" type="month" defaultValue={initial?.endMonth ?? ""} /></label><label>Notiz<input name="note" placeholder="Optional" defaultValue={initial?.note} /></label><button className="primary-button" disabled={busy}>{initial ? <><Save size={14} /> Änderungen speichern</> : <><Plus size={14} /> Position speichern</>}</button>
  </form>;
}

function TransferForm({ budgets, month, save, busy, initial, onSaved, defaultSourceId }: { defaultSourceId?: string; budgets: Budget[]; month: string; save: (event: FormEvent<HTMLFormElement>, action: string, extra?: Record<string, string>) => Promise<boolean>; busy: boolean; initial?: Transfer; onSaved?: () => void }) {
  return <form onSubmit={(event) => void save(event, initial ? "update-transfer" : "transfer", initial ? { id: initial.id } : undefined).then((ok) => { if (ok) onSaved?.(); })}><label>Bezeichnung<input name="name" placeholder="z. B. Haushaltsbeitrag" defaultValue={initial?.name} required /></label><label>Von<select name="sourceBudgetId" defaultValue={initial?.sourceBudgetId ?? defaultSourceId} required>{budgets.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label><label>An<select name="targetBudgetId" required defaultValue={initial?.targetBudgetId ?? budgets.find((b) => b.id !== defaultSourceId)?.id ?? budgets[1]?.id ?? ""}>{budgets.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label><div className="form-two"><label>Betrag €<input name="amount" type="number" min="0.01" step="0.01" defaultValue={initial ? (Number(initial.amountCents) / 100).toFixed(2) : undefined} required /></label><label>Intervall<select name="interval" defaultValue={initial?.interval ?? "MONTHLY"}><option value="MONTHLY">Monatlich</option><option value="QUARTERLY">Vierteljährlich</option><option value="HALF_YEARLY">Halbjährlich</option><option value="YEARLY">Jährlich</option><option value="ONCE">Einmalig</option></select></label></div><div className="form-two"><label>Ab Monat<input name="startMonth" type="month" defaultValue={initial?.startMonth ?? month} required /></label><label>Ende (optional)<input name="endMonth" type="month" defaultValue={initial?.endMonth ?? ""} /></label></div><button className="primary-button" disabled={busy}>{initial ? <><Save size={14} /> Änderungen speichern</> : <><ArrowLeftRight size={14} /> Umbuchung planen</>}</button></form>;
}

function TransferRow({ transfer, budgetName, onEdit, onDelete, perspective }: { transfer: Transfer; budgetName: (id: string) => string; onEdit: () => void; onDelete: () => void; perspective?: string }) {
  const outgoing = perspective === transfer.sourceBudgetId;
  return <div className="manage-transfer-row"><div><strong>{transfer.name}</strong><small>{budgetName(transfer.sourceBudgetId)} → {budgetName(transfer.targetBudgetId)} · {periodLabel[transfer.interval] ?? periodLabel.MONTHLY}{transfer.auto ? " · automatisch" : ""}</small></div>
    <span className={perspective ? (outgoing ? "transfer-sign-out" : "transfer-sign-in") : undefined}>{perspective ? (outgoing ? "−" : "+") : ""}{eur(Number(transfer.amountCents))}</span>
    <span className="row-actions"><button className="edit-button" title="Umbuchung bearbeiten" aria-label="Umbuchung bearbeiten" onClick={onEdit}><Pencil size={14} /></button><button className="delete-button" title="Umbuchung löschen" aria-label="Umbuchung löschen" onClick={onDelete}><Trash2 size={14} /></button></span></div>;
}

function SharedAccount({ budget, metrics, rename, archive }: { budget: Budget; metrics: { income: number; expense: number; incoming: number; outgoing: number; net: number; fixed: number; variable: number; unset: number }; rename: (name: string) => void; archive: () => void }) {
  const [editing, setEditing] = useState(false);
  return <article className="shared-account-card"><div className="account-card-top"><div className="budget-avatar avatar-blue"><Landmark size={16} /></div><span className="account-menu"><button title="Umbenennen" aria-label="Umbenennen" onClick={() => setEditing((v) => !v)}><Pencil size={13} /></button><button title="Archivieren" aria-label="Archivieren" onClick={archive}><Archive size={13} /></button></span></div>{editing ? <form className="rename-form" onSubmit={(event) => { event.preventDefault(); const input = new FormData(event.currentTarget).get("name"); if (typeof input === "string" && input.trim()) rename(input.trim()); setEditing(false); }}><input name="name" defaultValue={budget.name} autoFocus /><button>OK</button></form> : <><h3>{budget.name}</h3><span className="account-caption">Gemeinschaftskonto</span></>}<div className="account-balance"><small>Verfügbarer Planbetrag</small><strong className={metrics.net < 0 ? "negative" : ""}>{eur(metrics.net)}</strong></div><div className="account-mini-stats"><span>Einzahlungen <b>{eur(metrics.income + metrics.incoming)}</b></span><span>Ausgaben <b>{eur(metrics.expense + metrics.outgoing)}</b></span></div><CostSplit fixed={metrics.fixed} variable={metrics.variable} unset={metrics.unset} extra={metrics.outgoing > 0 ? { label: "Umbuchungen", value: metrics.outgoing } : undefined} compact /></article>;
}

function CategoryPage({ categories, save, busy, onDelete, onEdit }: { categories: Category[]; save: (event: FormEvent<HTMLFormElement>, action: string, extra?: Record<string, string>) => Promise<boolean>; busy: boolean; onDelete: (id: string) => void; onEdit: (category: Category) => void }) {
  const [parentId, setParentId] = useState("");
  const [kind, setKind] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const parent = categories.find((category) => category.id === parentId);
  const inheritedKind = parent?.kind;
  return <div className="management-layout">
    <section className="management-main"><section className="panel"><div className="panel-heading"><div><h2>Kategorien & Unterkategorien</h2><p>Die Kategorie legt fest, ob eine Position eine Einnahme oder Ausgabe ist.</p></div></div><div className="category-list">
      {sortCategories(categories).map((category) => <div key={category.id} className={`category-row ${category.parentId ? "child-category" : ""}`}><span className="category-dot" /><span className="cat-icon"><CategoryIcon name={category.icon} /></span><span className="category-name"><strong>{category.name}</strong>{category.parentId && <span className="category-parent">Unterkategorie</span>}</span><span className="category-pills"><span className="pill-slot">{category.kind === "EXPENSE" && category.houseType && <span className="pill cost-house">{houseTypeLabel[category.houseType]}</span>}</span><span className="pill">{category.kind === "INCOME" ? "Einnahme" : "Ausgabe"}</span></span><span className="category-actions"><button className="edit-button" title="Kategorie bearbeiten" aria-label={`Kategorie ${category.name} bearbeiten`} onClick={() => onEdit(category)}><Pencil size={14} /></button><button className="delete-button" title="Kategorie löschen; Planpositionen bleiben erhalten" aria-label={`Kategorie ${category.name} löschen`} onClick={() => { if (window.confirm(`Kategorie „${category.name}“ löschen? Vorhandene Planpositionen bleiben erhalten und werden ohne Kategorie geführt.`)) onDelete(category.id); }}><Trash2 size={14} /></button></span></div>)}
      {categories.length === 0 && <div className="empty">Noch keine Kategorien vorhanden.</div>}
    </div></section></section>
    <aside className="management-side"><section className="panel form-panel"><div className="panel-heading"><div><h2>Kategorie hinzufügen</h2><p>Hauptkategorie oder Unterkategorie</p></div></div><form onReset={() => { if (!parentId) setKind("EXPENSE"); }} onSubmit={(event) => void save(event, "category", { kind: inheritedKind ?? kind })}>
      <label>Name<input name="name" placeholder="z. B. Lebensmittel" required /></label>
      <label>Art<select name="kind" value={inheritedKind ?? kind} disabled={Boolean(inheritedKind)} onChange={(event) => setKind(event.target.value as "INCOME" | "EXPENSE")}><option value="EXPENSE">Ausgabe</option><option value="INCOME">Einnahme</option></select></label>
      <small style={{ marginTop: -7, color: "#858b9a", fontSize: 12 }}>{inheritedKind ? "Unterkategorien übernehmen die Art ihrer übergeordneten Kategorie." : "Unterkategorien übernehmen automatisch diese Art."}</small>
      <label>Übergeordnete Kategorie<select name="parentId" value={parentId} onChange={(event) => setParentId(event.target.value)}><option value="">Keine (Hauptkategorie)</option>{sortByKindAndName(categories.filter((c) => !c.parentId && c.active)).map((c) => <option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
      {(inheritedKind ?? kind) === "EXPENSE" && <HouseTypeSelect key={`h${categories.length}-${parentId}`} initial={parent?.houseType} />}
      <IconPicker key={categories.length} />
      <button className="primary-button" disabled={busy}><Plus size={14} /> Kategorie speichern</button>
    </form></section></aside>
  </div>;
}
