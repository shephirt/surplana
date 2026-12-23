import { test } from "node:test";
import assert from "node:assert/strict";
import { activeMonths, budgetFigures, inactiveReason, monthStrip, monthValueCents, referenceMonth, splitByYear, yearTotalCents, timingCents, isSpread, houseRows, incomeRatio, reserveItems, sumRows, averageCents, cashCents, categoryTotals, costTypeTotals, greetingFor, hourIn, planShareTransfers, monthlyCents, shiftMonth, sharedSplit, sortByKindAndName, sortCategories, yearRows, type Budget, type Category, type Plan, type Transfer } from "../lib/finance.ts";

const plan = (over: Partial<Plan>): Plan => ({ id: "p", name: "x", budgetId: "b1", categoryId: null, kind: "EXPENSE", amountCents: "12000", interval: "MONTHLY", sharePerson1Percent: 50, sharePerson2Percent: 50, startMonth: "2026-01", endMonth: null, note: "", active: true, ...over });
const budgets: Budget[] = [{ id: "b1", name: "A", kind: "PERSONAL", active: true, archived: false }, { id: "s1", name: "S", kind: "SHARED", active: true, archived: false }, { id: "old", name: "Old", kind: "SHARED", active: false, archived: true }];

test("monthlyCents amortises periodic amounts", () => {
  assert.equal(monthlyCents({ amountCents: "12000", interval: "YEARLY" }), 1000);
  assert.equal(monthlyCents({ amountCents: "3000", interval: "QUARTERLY" }), 1000);
  assert.equal(monthlyCents({ amountCents: "500", interval: "ONCE" }), 500);
});

test("cashCents hits only due months", () => {
  const yearly = plan({ interval: "YEARLY", startMonth: "2026-03" });
  assert.equal(cashCents(yearly, "2026-03"), 12000);
  assert.equal(cashCents(yearly, "2026-04"), 0);
  assert.equal(cashCents(yearly, "2027-03"), 12000);
  const quarterly = plan({ interval: "QUARTERLY", startMonth: "2026-02" });
  assert.deepEqual(["2026-02", "2026-03", "2026-05", "2026-08"].map((m) => cashCents(quarterly, m)), [12000, 0, 12000, 12000]);
  assert.equal(cashCents(plan({ interval: "ONCE", startMonth: "2026-05" }), "2026-06"), 0);
  assert.equal(cashCents(plan({ endMonth: "2026-04" }), "2026-05"), 0);
  assert.equal(cashCents(plan({ active: false }), "2026-02"), 0);
});

test("yearRows ignores archived budgets and accumulates the balance", () => {
  const plans = [plan({ kind: "INCOME", amountCents: "100000" }), plan({ amountCents: "30000", interval: "YEARLY", startMonth: "2026-02" }), plan({ budgetId: "old", amountCents: "99999" })];
  const cash = yearRows(plans, budgets, 2026, "cash");
  assert.equal(cash.length, 12);
  assert.equal(cash[0].net, 100000);
  assert.equal(cash[1].expense, 30000);
  assert.equal(cash[11].balance, 12 * 100000 - 30000);
  const avg = yearRows(plans, budgets, 2026, "average");
  assert.equal(avg[0].expense, 0);
  assert.equal(avg[1].expense, 2500);
  assert.equal(avg[0].income, 100000);
});

test("categoryTotals rolls children into the parent", () => {
  const categories: Category[] = [{ id: "c1", name: "Wohnen", parentId: null, kind: "EXPENSE", active: true }, { id: "c2", name: "Strom", parentId: "c1", kind: "EXPENSE", active: true }];
  const result = categoryTotals([plan({ categoryId: "c1", amountCents: "1000" }), plan({ categoryId: "c2", amountCents: "500" }), plan({ amountCents: "200" })], categories, budgets, "2026-03", "EXPENSE");
  assert.equal(result[0].name, "Wohnen");
  assert.equal(result[0].cents, 1500);
  assert.equal(result[0].children[0].name, "Strom");
  assert.equal(result[1].name, "Ohne Kategorie");
});

test("sharedSplit divides shared expenses by percentage", () => {
  const split = sharedSplit([plan({ budgetId: "s1", amountCents: "1001", sharePerson1Percent: 60, sharePerson2Percent: 40 }), plan({ budgetId: "b1", amountCents: "5000" })], budgets, "2026-03");
  assert.equal(split.total, 1001);
  assert.equal(split.person1 + split.person2, 1001);
});

test("averageCents counts one-off items only in their month", () => {
  const once = plan({ interval: "ONCE", startMonth: "2026-05" });
  assert.equal(averageCents(once, "2026-05"), 12000);
  assert.equal(averageCents(once, "2026-06"), 0);
});

test("shiftMonth crosses year boundaries", () => {
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
});

test("sortByKindAndName puts income first, then alphabetical", () => {
  const sorted = sortByKindAndName([{ kind: "EXPENSE", name: "Miete" }, { kind: "INCOME", name: "Zinsen" }, { kind: "EXPENSE", name: "auto" }, { kind: "INCOME", name: "Gehalt" }]);
  assert.deepEqual(sorted.map((i) => i.name), ["Gehalt", "Zinsen", "auto", "Miete"]);
});

test("sortCategories keeps children under their parent", () => {
  const c = (id: string, name: string, kind: "INCOME" | "EXPENSE", parentId: string | null = null): Category => ({ id, name, kind, parentId, active: true });
  const sorted = sortCategories([c("1", "Wohnen", "EXPENSE"), c("2", "Strom", "EXPENSE", "1"), c("3", "Gehalt", "INCOME"), c("4", "Miete", "EXPENSE", "1"), c("5", "Auto", "EXPENSE")]);
  assert.deepEqual(sorted.map((x) => x.name), ["Gehalt", "Auto", "Wohnen", "Miete", "Strom"]);
});

test("costTypeTotals splits by the cost type of the position", () => {
  const r = costTypeTotals([plan({ costType: "FIXED", amountCents: "150" }), plan({ costType: "VARIABLE", amountCents: "30" }), plan({ amountCents: "7" }), plan({ costType: "FIXED", kind: "INCOME", amountCents: "999" })], budgets, "2026-03");
  assert.deepEqual(r, { fixed: 150, variable: 30, unset: 7 });
});

test("hourIn/greetingFor are locale independent and cover the day", () => {
  const at = (h: number) => hourIn("Europe/Berlin", new Date(Date.UTC(2026, 11, 6, h - 1, 30)));
  assert.deepEqual([0, 4, 8, 12, 17, 19, 23].map(at), [0, 4, 8, 12, 17, 19, 23]);
  assert.deepEqual([2, 8, 14, 20].map(greetingFor), ["Gute Nacht", "Guten Morgen", "Guten Tag", "Guten Abend"]);
});


test("cashCents works for transfers with an interval", () => {
  const t = { amountCents: "5000", interval: "QUARTERLY", startMonth: "2026-01", endMonth: null, active: true };
  assert.deepEqual(["2026-01", "2026-02", "2026-04"].map((m) => cashCents(t, m)), [5000, 0, 5000]);
});

test("incomeRatio derives person 1 share from income", () => {
  const b: Budget[] = [{ id: "p1", name: "A", kind: "PERSONAL", active: true, archived: false }, { id: "p2", name: "B", kind: "PERSONAL", active: true, archived: false }];
  const r = incomeRatio([plan({ kind: "INCOME", budgetId: "p1", amountCents: "300000" }), plan({ kind: "INCOME", budgetId: "p2", amountCents: "200000" })], b, "2026-03");
  assert.equal(r.person1Percent, 60);
  assert.equal(incomeRatio([], b, "2026-03").person1Percent, null);
});

test("reserveItems lists periodic expenses with monthly reserve and next due", () => {
  const r = reserveItems([plan({ interval: "YEARLY", amountCents: "120000", startMonth: "2026-03" }), plan({ interval: "MONTHLY" }), plan({ interval: "QUARTERLY", amountCents: "3000", startMonth: "2026-01" })], budgets, "2026-06");
  assert.equal(r.items.length, 2);
  assert.equal(r.monthlyTotal, 10000 + 1000);
  assert.equal(r.items.find((i) => i.plan.interval === "YEARLY")?.nextDue, "2027-03");
  assert.equal(r.items.find((i) => i.plan.interval === "YEARLY")?.saved, 30000);
});

test("houseRows splits per person and accumulates what is due so far", () => {
  const cats: Category[] = [{ id: "h", name: "Kredit", kind: "EXPENSE", parentId: null, houseType: "PURCHASE", active: true }, { id: "h2", name: "Zins", kind: "EXPENSE", parentId: "h", active: true }];
  const bs: Budget[] = [{ id: "p1", name: "A", kind: "PERSONAL", active: true, archived: false }, { id: "p2", name: "B", kind: "PERSONAL", active: true, archived: false }, { id: "s", name: "S", kind: "SHARED", active: true, archived: false }];
  const rows = houseRows([plan({ budgetId: "s", categoryId: "h", amountCents: "1000", sharePerson1Percent: 60, sharePerson2Percent: 40, startMonth: "2026-01" }), plan({ budgetId: "p2", categoryId: "h2", amountCents: "500", startMonth: "2026-02" }), plan({ categoryId: "h", kind: "INCOME" })], cats, bs, "2026-03", "PURCHASE");
  assert.equal(rows.length, 2);
  const total = sumRows(rows, "paid");
  assert.deepEqual(total, { person1: 1800, person2: 1200 + 1000, total: 3000 + 1000 });
  assert.equal(houseRows([], cats, bs, "2026-03", "RENOVATION").length, 0);
});

test("planShareTransfers creates one transfer per shared account and is idempotent", () => {
  const bs: Budget[] = [{ id: "p1", name: "A", kind: "PERSONAL", active: true, archived: false }, { id: "p2", name: "B", kind: "PERSONAL", active: true, archived: false }, { id: "s1", name: "S1", kind: "SHARED", active: true, archived: false }, { id: "s2", name: "S2", kind: "SHARED", active: true, archived: false }, { id: "old", name: "Old", kind: "SHARED", active: false, archived: true }];
  const plans = [plan({ budgetId: "s1", amountCents: "1001", sharePerson1Percent: 60, sharePerson2Percent: 40 }), plan({ budgetId: "s2", amountCents: "500" }), plan({ budgetId: "old", amountCents: "999" }), plan({ budgetId: "p1", amountCents: "700" }), plan({ budgetId: "s2", kind: "INCOME", amountCents: "5000" })];
  const a = planShareTransfers(plans, bs, [], "p1", "2026-03");
  assert.deepEqual(a.ops.map((o) => [o.type, o.accountId, o.amount]), [["create", "s1", 601], ["create", "s2", 250]]);
  const b = planShareTransfers(plans, bs, [], "p2", "2026-03");
  assert.deepEqual(b.ops.map((o) => o.amount), [400, 250]);
  assert.equal(a.ops[0].amount + b.ops[0].amount, 1001);
  const existing = (id: string, target: string, amount: string, startMonth: string): Transfer => ({ id, name: "t", sourceBudgetId: "p1", targetBudgetId: target, amountCents: amount, interval: "MONTHLY", auto: true, startMonth, endMonth: null, active: true });
  const same = planShareTransfers(plans, bs, [existing("t1", "s1", "601", "2026-01"), existing("t2", "s2", "250", "2026-01")], "p1", "2026-03");
  assert.equal(same.pending, 0);
  const changed = planShareTransfers(plans, bs, [existing("t1", "s1", "100", "2026-01"), existing("t2", "s2", "100", "2026-03")], "p1", "2026-03");
  assert.deepEqual(changed.ops.map((o) => o.type), ["replace", "update"]);
  const gone = planShareTransfers([], bs, [existing("t1", "s1", "601", "2026-01")], "p1", "2026-03");
  assert.deepEqual(gone.ops.map((o) => o.type), ["remove"]);
  assert.equal(planShareTransfers(plans, bs, [], "s1", "2026-03").ops.length, 0);
});

test("budget filter applies to year rows and reserves", () => {
  const bs: Budget[] = [{ id: "a", name: "A", kind: "PERSONAL", active: true, archived: false }, { id: "b", name: "B", kind: "SHARED", active: true, archived: false }];
  const ps = [plan({ budgetId: "a", amountCents: "1200", interval: "YEARLY", startMonth: "2026-03" }), plan({ budgetId: "b", amountCents: "600", interval: "YEARLY", startMonth: "2026-03" })];
  assert.equal(yearRows(ps, bs, 2026, "cash", ["a"])[2].expense, 1200);
  assert.equal(yearRows(ps, bs, 2026, "cash")[2].expense, 1800);
  assert.equal(yearRows(ps, bs, 2026, "average", ["b"])[3].expense, 50);
  assert.equal(reserveItems(ps, bs, "2026-06", ["a"]).monthlyTotal, 100);
  assert.equal(reserveItems(ps, bs, "2026-06").monthlyTotal, 150);
});

test("variable non-monthly estimates are spread; fixed ones stay in the due month", () => {
  const fixed = plan({ interval: "YEARLY", amountCents: "120000", startMonth: "2026-03", costType: "FIXED" });
  const variable = plan({ interval: "YEARLY", amountCents: "120000", startMonth: "2026-03", costType: "VARIABLE" });
  const noType = plan({ interval: "YEARLY", amountCents: "120000", startMonth: "2026-03" });
  assert.equal(timingCents(fixed, "2026-03"), 120000);
  assert.equal(timingCents(fixed, "2026-04"), 0);
  assert.equal(timingCents(noType, "2026-04"), 0);
  assert.equal(timingCents(variable, "2026-03"), 10000);
  assert.equal(timingCents(variable, "2026-09"), 10000);
  assert.equal(isSpread(plan({ interval: "MONTHLY", costType: "VARIABLE" })), false);
  assert.equal(isSpread(plan({ interval: "ONCE", costType: "VARIABLE" })), false);
  assert.equal(isSpread(plan({ interval: "YEARLY", costType: "VARIABLE", kind: "INCOME" })), false);
  const bars = yearRows([variable], budgets, 2026, "cash").map((r) => r.expense);
  assert.deepEqual(bars.slice(0, 2), [0, 0]);
  assert.equal(bars[2], 10000);
  assert.equal(bars.reduce((a, b) => a + b, 0), 100000); // March to December = 10 of 12 months
});

test("reserve only contains fixed and 'save up' variable non-monthly expenses", () => {
  const base = { interval: "YEARLY", amountCents: "120000", startMonth: "2026-01" };
  const items = reserveItems([plan({ ...base, name: "fix", costType: "FIXED" }), plan({ ...base, name: "ohne", costType: "VARIABLE" }), plan({ ...base, name: "sparen", costType: "VARIABLE", saveUp: true }), plan({ ...base, name: "unbekannt" })], budgets, "2026-06").items.map((i) => i.plan.name).sort();
  assert.deepEqual(items, ["fix", "sparen", "unbekannt"]);
});

test("rent change: month value and real year total for partial years", () => {
  const old = plan({ amountCents: "100000", startMonth: "2025-01", endMonth: "2026-09" });
  const neu = plan({ amountCents: "120000", startMonth: "2026-10" });
  assert.equal(activeMonths(old, 2026).length, 9);
  assert.equal(activeMonths(neu, 2026).length, 3);
  assert.equal(yearTotalCents(old, 2026) + yearTotalCents(neu, 2026), 9 * 100000 + 3 * 120000);
  // month values: only the position in effect counts
  assert.equal(monthValueCents(old, "2026-09"), 100000);
  assert.equal(monthValueCents(neu, "2026-09"), 0);
  assert.equal(monthValueCents(old, "2026-10"), 0);
  assert.equal(monthValueCents(neu, "2026-10"), 120000);
});

test("year total uses real payments: quarterly, one-off, spread variable", () => {
  assert.equal(yearTotalCents(plan({ amountCents: "9000", interval: "QUARTERLY", startMonth: "2026-02", costType: "FIXED" }), 2026), 4 * 9000);
  assert.equal(yearTotalCents(plan({ amountCents: "9000", interval: "QUARTERLY", startMonth: "2026-08", costType: "FIXED" }), 2026), 2 * 9000); // August and November
  assert.equal(yearTotalCents(plan({ amountCents: "500", interval: "ONCE", startMonth: "2026-02" }), 2026), 500);
  assert.equal(yearTotalCents(plan({ amountCents: "500", interval: "ONCE", startMonth: "2025-02" }), 2026), 0);
  assert.equal(yearTotalCents(plan({ amountCents: "120000", interval: "YEARLY", startMonth: "2026-04", costType: "VARIABLE" }), 2026), 9 * 10000); // spread, 9 months left
  assert.equal(yearTotalCents(plan({ active: false }), 2026), 0);
  assert.equal(monthValueCents(plan({ amountCents: "120000", interval: "YEARLY", startMonth: "2026-04" }), "2026-07"), 10000);
});

test("splitByYear keeps everything findable and explains why", () => {
  const items = [plan({ id: "a", startMonth: "2026-03" }), plan({ id: "b", startMonth: "2027-03" }), plan({ id: "c", startMonth: "2024-01", endMonth: "2025-12" }), plan({ id: "d", active: false }), plan({ id: "e", interval: "ONCE", startMonth: "2025-05" })];
  const { active, inactive } = splitByYear(items, 2026);
  assert.deepEqual(active.map((i) => i.id), ["a"]);
  assert.deepEqual(inactive.map((i) => i.id), ["b", "c", "d", "e"]);
  assert.deepEqual(inactive.map((i) => inactiveReason(i, 2026)), ["beginnt 2027-03", "endete 2025-12", "inaktiv", "einmalig 2025-05"]);
  assert.equal(monthStrip(items[0], 2026).filter((c) => c.active).length, 10);
});

test("budgetFigures: month value is the headline, year is the real total", () => {
  const bs: Budget[] = [{ id: "p1", name: "A", kind: "PERSONAL", active: true, archived: false }, { id: "p2", name: "B", kind: "PERSONAL", active: true, archived: false }, { id: "s", name: "S", kind: "SHARED", active: true, archived: false }];
  const ps = [
    plan({ budgetId: "p1", kind: "INCOME", amountCents: "300000", startMonth: "2025-01" }),
    plan({ budgetId: "p1", amountCents: "100000", costType: "FIXED", startMonth: "2025-01", endMonth: "2026-09" }),
    plan({ budgetId: "p1", amountCents: "120000", costType: "FIXED", startMonth: "2026-10" }),
    plan({ budgetId: "p1", amountCents: "4000", interval: "QUARTERLY", costType: "VARIABLE", startMonth: "2026-01" }),
    plan({ budgetId: "s", amountCents: "1000", sharePerson1Percent: 60, sharePerson2Percent: 40, startMonth: "2025-01" }),
  ];
  const t: Transfer = { id: "t", name: "t", sourceBudgetId: "p1", targetBudgetId: "s", amountCents: "5000", interval: "MONTHLY", startMonth: "2026-07", endMonth: null, active: true };
  const f = budgetFigures(ps, [t], bs, "p1", 2026, "2026-06");
  assert.equal(f.month.income, 300000);
  assert.equal(f.month.expense, 100000 + Math.round(4000 / 3));
  assert.equal(f.month.outgoing, 0); // transfer starts in July
  assert.equal(f.year.income, 12 * 300000);
  assert.equal(f.year.fixed, 9 * 100000 + 3 * 120000);
  assert.equal(f.year.variable, 12 * Math.round(4000 / 3)); // variable estimate is spread over the months
  assert.equal(f.year.expense, f.year.fixed + f.year.variable);
  assert.equal(f.year.outgoing, 6 * 5000);
  assert.equal(f.month.sharedExpenseShare, 600);
  assert.equal(f.year.sharedExpenseShare, 7200);
  assert.equal(referenceMonth(2027, "2026-12"), "2027-12");
  assert.equal(referenceMonth(2026, "2026-12"), "2026-12");
});
