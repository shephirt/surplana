import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildDemo, resolveMonth } from "../lib/demo.ts";
import { validateBackup } from "../lib/backup.ts";

const read = (name: string) => JSON.parse(readFileSync(new URL(`../../fixtures/${name}`, import.meta.url), "utf8"));
const template = read("demo.template.json");
const NOW = "2026-12";

test("resolveMonth handles relative and absolute months", () => {
  assert.equal(resolveMonth("0", NOW), "2026-12");
  assert.equal(resolveMonth("-14", NOW), "2025-10");
  assert.equal(resolveMonth("+3", NOW), "2027-03");
  assert.equal(resolveMonth("2026-05", NOW), "2026-05");
  assert.equal(resolveMonth(null, NOW), null);
});

test("demo template builds a valid backup for any month", () => {
  for (const now of ["2026-01", "2026-12", "2030-07"]) {
    const demo = buildDemo(template, now);
    assert.equal(validateBackup(demo), null, now);
    const json = JSON.stringify(demo);
    assert.ok(!/"(start|end)Month":"[+-]?\d{1,3}"/.test(json), "unresolved relative month");
  }
});

test("demo data is deterministic apart from the export timestamp", () => {
  const strip = (v: Record<string, unknown>) => JSON.stringify({ ...v, exportedAt: null });
  assert.equal(strip(buildDemo(template, NOW)), strip(buildDemo(template, NOW)));
  const ids = buildDemo(template, NOW).data as Record<string, { id: string }[]>;
  assert.ok(ids.plans.every((p) => /^(demo-pos-\d+)$/.test(p.id)));
});

test("demo data covers the interesting edge cases", () => {
  const d = buildDemo(template, NOW).data as { budgets: Record<string, unknown>[]; categories: Record<string, unknown>[]; plans: Record<string, unknown>[]; transfers: Record<string, unknown>[] };
  const has = (rows: Record<string, unknown>[], f: (r: Record<string, unknown>) => boolean) => assert.ok(rows.some(f));
  for (const interval of ["MONTHLY", "QUARTERLY", "HALF_YEARLY", "YEARLY", "ONCE"]) has(d.plans, (p) => p.interval === interval);
  for (const cost of ["FIXED", "VARIABLE", null]) has(d.plans, (p) => p.kind === "EXPENSE" && p.costType === cost);
  has(d.plans, (p) => p.categoryId === null);
  has(d.plans, (p) => p.endMonth !== null);
  has(d.plans, (p) => p.active === false);
  has(d.plans, (p) => p.sharePerson1Percent !== 50 && p.sharePerson1Percent !== 60);
  has(d.plans, (p) => String(p.name).length > 80);
  has(d.categories, (c) => c.houseType === "PURCHASE");
  has(d.categories, (c) => c.houseType === "RENOVATION");
  has(d.categories, (c) => c.parentId !== null);
  has(d.budgets, (b) => b.archived === true);
  assert.ok(d.budgets.filter((b) => b.kind === "SHARED" && !b.archived).length >= 2);
  has(d.transfers, (t) => t.auto === true);
  has(d.transfers, (t) => !t.auto);
  has(d.transfers, (t) => t.sourceBudgetId === "person-1" && t.targetBudgetId === "person-2");
});

test("committed fixtures/demo.json is a valid backup", () => {
  assert.equal(validateBackup(read("demo.json")), null);
});

test("committed demo.json is up to date with the template", () => {
  const committed = read("demo.json");
  assert.match(committed.baseMonth, /^\d{4}-\d{2}$/);
  const strip = (v: Record<string, unknown>) => JSON.stringify({ ...v, exportedAt: null });
  assert.equal(strip(committed), strip(buildDemo(template, committed.baseMonth)), "Demodaten veraltet: bitte `npm run demo:build` ausführen und fixtures/demo.json committen.");
});
