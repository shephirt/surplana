export type Budget = { id: string; name: string; kind: "PERSONAL" | "SHARED"; active: boolean; archived: boolean };
export type Category = { id: string; name: string; parentId: string | null; kind: "INCOME" | "EXPENSE"; icon?: string | null; houseType?: "PURCHASE" | "RENOVATION" | null; active: boolean };
export type Plan = { id: string; name: string; budgetId: string; categoryId: string | null; kind: "INCOME" | "EXPENSE"; amountCents: string; interval: string; sharePerson1Percent: number; sharePerson2Percent: number; costType?: "FIXED" | "VARIABLE" | null; saveUp?: boolean; startMonth: string; endMonth: string | null; note: string; active: boolean };
export type Transfer = { id: string; name: string; sourceBudgetId: string; targetBudgetId: string; amountCents: string; interval: string; auto?: boolean; startMonth: string; endMonth: string | null; active: boolean };
export type Occurrence = { id: string; transferPlanId: string; month: string; actualCents: string; executed: boolean };
export type Settings = { defaultSharePerson1Percent: number };
export type Data = { budgets: Budget[]; categories: Category[]; plans: Plan[]; transfers: Transfer[]; occurrences: Occurrence[]; settings: Settings };

export const INTERVAL_MONTHS: Record<string, number> = { MONTHLY: 1, QUARTERLY: 3, HALF_YEARLY: 6, YEARLY: 12 };

export const eur = (cents: number) => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);

/** Amortised monthly value (yearly payments are spread across 12 months). */
export function monthlyCents(plan: Pick<Plan, "amountCents" | "interval">): number {
  const amount = Number(plan.amountCents);
  const divisor = INTERVAL_MONTHS[plan.interval];
  return divisor ? Math.round(amount / divisor) : amount;
}

const monthIndex = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;

export function inRange(item: { startMonth: string; endMonth: string | null }, month: string): boolean {
  return item.startMonth <= month && (!item.endMonth || item.endMonth >= month);
}

/** Amount that is actually due in the given month (cash timing). */
export function cashCents(plan: Pick<Plan, "amountCents" | "interval" | "startMonth" | "endMonth" | "active">, month: string): number {
  if (!plan.active || !inRange(plan, month)) return 0;
  const diff = monthIndex(month) - monthIndex(plan.startMonth);
  if (plan.interval === "ONCE") return diff === 0 ? Number(plan.amountCents) : 0;
  const step = INTERVAL_MONTHS[plan.interval];
  return step && diff % step === 0 ? Number(plan.amountCents) : 0;
}

/** Variable expenses with an interval over one month are estimates that are consumed continuously, so they are spread over the months. */
export function isSpread(plan: Pick<Plan, "kind" | "costType" | "interval">): boolean {
  return plan.kind === "EXPENSE" && plan.costType === "VARIABLE" && (INTERVAL_MONTHS[plan.interval] ?? 1) > 1;
}

/** Amount for the month by payment timing; variable non-monthly estimates are spread instead of landing in one month. */
export function timingCents(plan: Plan, month: string): number {
  return isSpread(plan) ? averageCents(plan, month) : cashCents(plan, month);
}

/** Amortised amount for the month; one-off items only count in their month. */
export function averageCents(plan: Plan, month: string): number {
  if (!plan.active || !inRange(plan, month)) return 0;
  if (plan.interval === "ONCE" && plan.startMonth !== month) return 0;
  return monthlyCents(plan);
}

export type YearMode = "cash" | "average";
export type YearRow = { month: string; income: number; expense: number; net: number; balance: number };

export function yearMonths(year: number): string[] {
  return Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
}

/** Household totals per month (internal transfers cancel out and are ignored). */
export function yearRows(plans: Plan[], budgets: Budget[], year: number, mode: YearMode, budgetIds?: string[]): YearRow[] {
  return monthRows(plans, budgets, yearMonths(year), mode, budgetIds);
}

export function monthRows(plans: Plan[], budgets: Budget[], months: string[], mode: YearMode, budgetIds?: string[]): YearRow[] {
  const only = budgetIds ? new Set(budgetIds) : null;
  const active = new Set(budgets.filter((b) => b.active && !b.archived && (!only || only.has(b.id))).map((b) => b.id));
  let balance = 0;
  return months.map((month) => {
    let income = 0, expense = 0;
    for (const plan of plans) {
      if (!active.has(plan.budgetId)) continue;
      const value = mode === "cash" ? timingCents(plan, month) : averageCents(plan, month);
      if (plan.kind === "INCOME") income += value; else expense += value;
    }
    balance += income - expense;
    return { month, income, expense, net: income - expense, balance };
  });
}

export type CategorySlice = { id: string; name: string; icon?: string | null; cents: number; children: { id: string; name: string; icon?: string | null; cents: number }[] };

/** Expense (or income) per top-level category for one month, children rolled up. */
export function categoryTotals(plans: Plan[], categories: Category[], budgets: Budget[], month: string, kind: "INCOME" | "EXPENSE"): CategorySlice[] {
  const active = new Set(budgets.filter((b) => b.active && !b.archived).map((b) => b.id));
  const byId = new Map(categories.map((c) => [c.id, c]));
  const slices = new Map<string, CategorySlice>();
  for (const plan of plans) {
    if (plan.kind !== kind || !active.has(plan.budgetId)) continue;
    const cents = averageCents(plan, month);
    if (!cents) continue;
    const category = plan.categoryId ? byId.get(plan.categoryId) : undefined;
    const top = category ? (category.parentId ? byId.get(category.parentId) ?? category : category) : undefined;
    const key = top?.id ?? "none";
    const slice = slices.get(key) ?? { id: key, name: top?.name ?? "Ohne Kategorie", icon: top?.icon, cents: 0, children: [] };
    slice.cents += cents;
    if (category && top && category.id !== top.id) {
      const child = slice.children.find((c) => c.id === category.id);
      if (child) child.cents += cents; else slice.children.push({ id: category.id, name: category.name, icon: category.icon, cents });
    }
    slices.set(key, slice);
  }
  return [...slices.values()].sort((a, b) => b.cents - a.cents);
}

/** Split of shared-account expenses between the two persons for one month. */
export function sharedSplit(plans: Plan[], budgets: Budget[], month: string): { person1: number; person2: number; total: number } {
  const shared = new Set(budgets.filter((b) => b.kind === "SHARED" && b.active && !b.archived).map((b) => b.id));
  let person1 = 0, total = 0;
  for (const plan of plans) {
    if (plan.kind !== "EXPENSE" || !shared.has(plan.budgetId)) continue;
    const amount = averageCents(plan, month);
    const first = Math.round(amount * plan.sharePerson1Percent / 100);
    person1 += first;
    total += amount;
  }
  return { person1, person2: total - person1, total };
}

export function shiftMonth(month: string, delta: number): string {
  const index = monthIndex(month) + delta;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

/** Hour (0-23) in the given time zone; locale-independent (de-DE would yield "18 Uhr"). */
export function hourIn(timeZone: string, date: Date = new Date()): number {
  const part = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone }).formatToParts(date).find((p) => p.type === "hour");
  return Number(part?.value ?? 12);
}

export function greetingFor(hour: number): string {
  return hour < 5 ? "Gute Nacht" : hour < 11 ? "Guten Morgen" : hour < 18 ? "Guten Tag" : "Guten Abend";
}

const collator = new Intl.Collator("de", { sensitivity: "base", numeric: true });
const kindRank = (kind: string) => (kind === "INCOME" ? 0 : 1);

/** Income before expense, then alphabetical by name. */
export function sortByKindAndName<T extends { kind: string; name: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => kindRank(a.kind) - kindRank(b.kind) || collator.compare(a.name, b.name));
}

/** Tree order: income before expense, top-level alphabetical, each followed by its alphabetical children. */
export function sortCategories(categories: Category[]): Category[] {
  const ids = new Set(categories.map((c) => c.id));
  const roots = sortByKindAndName(categories.filter((c) => !c.parentId || !ids.has(c.parentId)));
  return roots.flatMap((root) => [root, ...categories.filter((c) => c.parentId === root.id).sort((a, b) => collator.compare(a.name, b.name))]);
}

/** Monthly expenses split by the cost type of their category. */
export function costTypeTotals(plans: Plan[], budgets: Budget[], month: string): { fixed: number; variable: number; unset: number } {
  const active = new Set(budgets.filter((b) => b.active && !b.archived).map((b) => b.id));
  const result = { fixed: 0, variable: 0, unset: 0 };
  for (const plan of plans) {
    if (plan.kind !== "EXPENSE" || !active.has(plan.budgetId)) continue;
    const cents = averageCents(plan, month);
    const type = plan.costType;
    if (type === "FIXED") result.fixed += cents; else if (type === "VARIABLE") result.variable += cents; else result.unset += cents;
  }
  return result;
}

const activeBudgetIds = (budgets: Budget[]) => new Set(budgets.filter((b) => b.active && !b.archived).map((b) => b.id));

/** Income of the first two personal budgets for a month and the resulting ratio (null if no income). */
export function incomeRatio(plans: Plan[], budgets: Budget[], month: string): { person1: number; person2: number; person1Percent: number | null } {
  const personal = budgets.filter((b) => b.kind === "PERSONAL" && b.active && !b.archived);
  const income = (budgetId?: string) => budgetId ? plans.filter((p) => p.kind === "INCOME" && p.budgetId === budgetId).reduce((sum, p) => sum + averageCents(p, month), 0) : 0;
  const person1 = income(personal[0]?.id), person2 = income(personal[1]?.id);
  const total = person1 + person2;
  return { person1, person2, person1Percent: total > 0 ? Math.min(100, Math.max(0, Math.round(person1 / total * 100))) : null };
}

export type ReserveItem = { plan: Plan; monthly: number; nextDue: string | null; saved: number };

/** Recurring expenses with an interval longer than a month: what to put aside every month. */
export function reserveItems(plans: Plan[], budgets: Budget[], month: string, budgetIds?: string[]): { items: ReserveItem[]; monthlyTotal: number; savedTotal: number } {
  const active = activeBudgetIds(budgets);
  const items: ReserveItem[] = [];
  const only = budgetIds ? new Set(budgetIds) : null;
  for (const plan of plans) {
    const step = INTERVAL_MONTHS[plan.interval];
    if (plan.kind !== "EXPENSE" || !plan.active || !active.has(plan.budgetId) || (only && !only.has(plan.budgetId)) || !step || step < 2) continue;
    if (isSpread(plan) && !plan.saveUp) continue; // variable estimate without a savings goal: nothing to put aside
    if (plan.endMonth && plan.endMonth < month) continue;
    let nextDue: string | null = null;
    for (let i = 0; i < 24 && !nextDue; i++) { const m = shiftMonth(month, i); if (cashCents(plan, m) > 0) nextDue = m; }
    const started = plan.startMonth <= month;
    const elapsed = started ? (monthIndex(month) - monthIndex(plan.startMonth)) % step : 0;
    items.push({ plan, monthly: monthlyCents(plan), nextDue, saved: Math.round(Number(plan.amountCents) * elapsed / step) });
  }
  items.sort((a, b) => (a.nextDue ?? "9999").localeCompare(b.nextDue ?? "9999") || collator.compare(a.plan.name, b.plan.name));
  return { items, monthlyTotal: items.reduce((s, i) => s + i.monthly, 0), savedTotal: items.reduce((s, i) => s + i.saved, 0) };
}

export type HouseRow = { plan: Plan; monthly: { person1: number; person2: number; total: number }; paid: { person1: number; person2: number; total: number } };

function splitFor(plan: Plan, budgets: Budget[], amount: number): { person1: number; person2: number; total: number } {
  const budget = budgets.find((b) => b.id === plan.budgetId);
  if (budget?.kind === "SHARED") { const first = Math.round(amount * plan.sharePerson1Percent / 100); return { person1: first, person2: amount - first, total: amount }; }
  const index = budgets.filter((b) => b.kind === "PERSONAL").findIndex((b) => b.id === plan.budgetId);
  return { person1: index === 0 ? amount : 0, person2: index === 1 ? amount : 0, total: amount };
}

/** Expense positions of house-flagged categories: monthly amount and amount due up to and including `month`, split per person. */
export function houseRows(plans: Plan[], categories: Category[], budgets: Budget[], month: string, houseType: "PURCHASE" | "RENOVATION"): HouseRow[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const active = activeBudgetIds(budgets);
  const rows: HouseRow[] = [];
  for (const plan of plans) {
    if (plan.kind !== "EXPENSE" || !plan.active || !active.has(plan.budgetId) || !plan.categoryId) continue;
    const category = byId.get(plan.categoryId);
    const type = category?.houseType ?? (category?.parentId ? byId.get(category.parentId)?.houseType : null);
    if (type !== houseType) continue;
    let paid = 0;
    const months = Math.min(600, monthIndex(month) - monthIndex(plan.startMonth) + 1);
    for (let i = 0; i < months; i++) paid += cashCents(plan, shiftMonth(plan.startMonth, i));
    rows.push({ plan, monthly: splitFor(plan, budgets, averageCents(plan, month)), paid: splitFor(plan, budgets, paid) });
  }
  return rows.sort((a, b) => collator.compare(a.plan.name, b.plan.name));
}

export function sumRows(rows: HouseRow[], key: "monthly" | "paid") {
  return rows.reduce((s, r) => ({ person1: s.person1 + r[key].person1, person2: s.person2 + r[key].person2, total: s.total + r[key].total }), { person1: 0, person2: 0, total: 0 });
}

export type ShareOp = { type: "create" | "update" | "replace" | "remove" | "keep"; accountId: string; amount: number; transferId?: string; startMonth?: string };

/**
 * Transfers needed so that a person pays their share of every shared account's expenses.
 * Existing automatically generated transfers (person -> account, active in `month`) are updated, replaced
 * (history is kept by ending the old one the month before) or removed; unchanged ones are left alone.
 */
export function planShareTransfers(plans: Plan[], budgets: Budget[], transfers: Transfer[], personId: string, month: string): { ops: ShareOp[]; total: number; pending: number } {
  const personal = budgets.filter((b) => b.kind === "PERSONAL" && b.active && !b.archived);
  const index = personal.findIndex((b) => b.id === personId);
  if (index < 0 || index > 1) return { ops: [], total: 0, pending: 0 };
  const ops: ShareOp[] = [];
  for (const account of budgets.filter((b) => b.kind === "SHARED" && b.active && !b.archived)) {
    let amount = 0;
    for (const plan of plans) {
      if (plan.kind !== "EXPENSE" || plan.budgetId !== account.id) continue;
      const value = averageCents(plan, month);
      const first = Math.round(value * plan.sharePerson1Percent / 100);
      amount += index === 0 ? first : value - first;
    }
    const existing = transfers.find((t) => t.auto && t.active && t.sourceBudgetId === personId && t.targetBudgetId === account.id && inRange(t, month));
    if (!existing) { if (amount > 0) ops.push({ type: "create", accountId: account.id, amount }); continue; }
    if (amount === 0) ops.push({ type: "remove", accountId: account.id, amount, transferId: existing.id, startMonth: existing.startMonth });
    else if (Number(existing.amountCents) === amount) ops.push({ type: "keep", accountId: account.id, amount, transferId: existing.id });
    else ops.push({ type: existing.startMonth >= month ? "update" : "replace", accountId: account.id, amount, transferId: existing.id });
  }
  return { ops, total: ops.reduce((s, o) => s + o.amount, 0), pending: ops.filter((o) => o.type !== "keep").length };
}
