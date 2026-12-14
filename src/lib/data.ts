import type { Pool } from "pg";

export async function loadAll(pool: Pool) {
  const [budgets, categories, plans, transfers, occurrences, settingRows] = await Promise.all([
    pool.query("SELECT id,name,kind,active,archived FROM budgets ORDER BY kind, CASE WHEN kind='PERSONAL' THEN id END, name"),
    pool.query("SELECT id,name,parent_id AS \"parentId\",kind,icon,house_type AS \"houseType\",active FROM categories ORDER BY name"),
    pool.query("SELECT id,name,budget_id AS \"budgetId\",category_id AS \"categoryId\",kind,amount_cents::text AS \"amountCents\",interval,share_person1_percent AS \"sharePerson1Percent\",share_person2_percent AS \"sharePerson2Percent\",cost_type AS \"costType\",save_up AS \"saveUp\",start_month AS \"startMonth\",end_month AS \"endMonth\",note,active FROM plan_items ORDER BY name"),
    pool.query("SELECT id,name,source_budget_id AS \"sourceBudgetId\",target_budget_id AS \"targetBudgetId\",amount_cents::text AS \"amountCents\",interval,auto_share AS auto,start_month AS \"startMonth\",end_month AS \"endMonth\",active FROM transfer_plans ORDER BY name"),
    pool.query("SELECT id,transfer_plan_id AS \"transferPlanId\",month,actual_cents::text AS \"actualCents\",executed FROM transfer_occurrences"),
    pool.query("SELECT key,value FROM app_settings"),
  ]);
  const stored = Number(settingRows.rows.find((row) => row.key === "defaultSharePerson1Percent")?.value);
  const settings = { defaultSharePerson1Percent: Number.isInteger(stored) && stored >= 0 && stored <= 100 ? stored : 50 };
  return { budgets: budgets.rows, categories: categories.rows, plans: plans.rows, transfers: transfers.rows, occurrences: occurrences.rows, settings };
}
