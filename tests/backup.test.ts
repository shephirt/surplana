import { test } from "node:test";
import assert from "node:assert/strict";
import { validateBackup, BACKUP_FORMAT, BACKUP_VERSION } from "../lib/backup.ts";

const valid = () => ({
  format: BACKUP_FORMAT, version: BACKUP_VERSION,
  data: {
    budgets: [{ id: "b1", name: "A", kind: "PERSONAL", active: true, archived: false }],
    categories: [{ id: "c1", name: "Wohnen", parentId: null, kind: "EXPENSE", active: true }],
    plans: [{ id: "p1", name: "Miete", budgetId: "b1", categoryId: "c1", kind: "EXPENSE", amountCents: "1000", interval: "MONTHLY", sharePerson1Percent: 50, sharePerson2Percent: 50, startMonth: "2026-01", endMonth: null, note: "", active: true }],
    transfers: [], occurrences: [],
  },
});

test("accepts a valid backup", () => assert.equal(validateBackup(valid()), null));
test("accepts backups from before the rename", () => assert.equal(validateBackup({ ...valid(), format: "financeview-backup" }), null));
test("rejects foreign files and versions", () => {
  assert.ok(validateBackup({}));
  assert.ok(validateBackup({ ...valid(), format: "x" }));
  assert.ok(validateBackup({ ...valid(), version: 99 }));
  assert.ok(validateBackup(null));
});
test("rejects broken references and values", () => {
  const a = valid(); a.data.plans[0].budgetId = "missing"; assert.ok(validateBackup(a));
  const b = valid(); b.data.plans[0].sharePerson1Percent = 70; assert.ok(validateBackup(b));
  const c = valid(); c.data.plans[0].interval = "BOGUS"; assert.ok(validateBackup(c));
  const d = valid(); d.data.budgets.push({ ...d.data.budgets[0] }); assert.ok(validateBackup(d));
});

test("validates category icons", () => {
  const ok = valid(); (ok.data.categories[0] as Record<string, unknown>).icon = "House"; assert.equal(validateBackup(ok), null);
  const bad = valid(); (bad.data.categories[0] as Record<string, unknown>).icon = "Nope"; assert.ok(validateBackup(bad));
});
