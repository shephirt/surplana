export type Budget = { id: string; name: string; kind: "PERSONAL" | "SHARED"; active: boolean; archived: boolean };
export type Category = { id: string; name: string; parentId: string | null; kind: "INCOME" | "EXPENSE"; icon?: string | null; costType?: "FIXED" | "VARIABLE" | null; active: boolean };
export type Plan = { id: string; name: string; budgetId: string; categoryId: string | null; kind: "INCOME" | "EXPENSE"; amountCents: string; interval: string; sharePerson1Percent: number; sharePerson2Percent: number; startMonth: string; endMonth: string | null; note: string; active: boolean };
export type Transfer = { id: string; name: string; sourceBudgetId: string; targetBudgetId: string; amountCents: string; interval: string; startMonth: string; endMonth: string | null; active: boolean };
export type Occurrence = { id: string; transferPlanId: string; month: string; actualCents: string; executed: boolean };
export type Data = { budgets: Budget[]; categories: Category[]; plans: Plan[]; transfers: Transfer[]; occurrences: Occurrence[] };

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
export function yearRows(plans: Plan[], budgets: Budget[], year: number, mode: YearMode): YearRow[] {
  return monthRows(plans, budgets, yearMonths(year), mode);
}

export function monthRows(plans: Plan[], budgets: Budget[], months: string[], mode: YearMode): YearRow[] {
  const active = new Set(budgets.filter((b) => b.active && !b.archived).map((b) => b.id));
  let balance = 0;
  return months.map((month) => {
    let income = 0, expense = 0;
    for (const plan of plans) {
      if (!active.has(plan.budgetId)) continue;
      const value = mode === "cash" ? cashCents(plan, month) : averageCents(plan, month);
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

/** A transfer between two personal budgets is a real, immediate transfer (no planned/actual distinction). */
export function isDirectTransfer(transfer: Pick<Transfer, "sourceBudgetId" | "targetBudgetId">, budgets: Pick<Budget, "id" | "kind">[]): boolean {
  const kind = (id: string) => budgets.find((b) => b.id === id)?.kind;
  return kind(transfer.sourceBudgetId) === "PERSONAL" && kind(transfer.targetBudgetId) === "PERSONAL";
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
export function costTypeTotals(plans: Plan[], categories: Category[], budgets: Budget[], month: string): { fixed: number; variable: number; unset: number } {
  const active = new Set(budgets.filter((b) => b.active && !b.archived).map((b) => b.id));
  const byId = new Map(categories.map((c) => [c.id, c]));
  const result = { fixed: 0, variable: 0, unset: 0 };
  for (const plan of plans) {
    if (plan.kind !== "EXPENSE" || !active.has(plan.budgetId)) continue;
    const cents = averageCents(plan, month);
    const category = plan.categoryId ? byId.get(plan.categoryId) : undefined;
    const type = category?.costType ?? (category?.parentId ? byId.get(category.parentId)?.costType : null);
    if (type === "FIXED") result.fixed += cents; else if (type === "VARIABLE") result.variable += cents; else result.unset += cents;
  }
  return result;
}
