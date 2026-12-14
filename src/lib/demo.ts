import { shiftMonth } from "./finance.ts";

/** "-14" / "0" / "+3" are months relative to `now` (YYYY-MM); real months and null stay untouched. */
export function resolveMonth(value: unknown, now: string): unknown {
  if (typeof value !== "string" || !/^[+-]?\d{1,3}$/.test(value)) return value;
  return shiftMonth(now, Number(value));
}

type Json = Record<string, unknown>;

/** Turns the demo template (relative months) into a regular backup with real months. */
export function buildDemo(template: Json, now: string): Json {
  const data = template.data as Record<string, Json[]>;
  const fix = (rows: Json[]) => rows.map((row) => ({ ...row, ...("startMonth" in row ? { startMonth: resolveMonth(row.startMonth, now) } : {}), ...("endMonth" in row ? { endMonth: resolveMonth(row.endMonth, now) } : {}) }));
  const { description: _description, ...rest } = template;
  void _description;
  return { ...rest, baseMonth: now, exportedAt: new Date().toISOString(), data: { ...data, plans: fix(data.plans), transfers: fix(data.transfers) } };
}

export const currentMonth = (date: Date = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit" }).format(date);
