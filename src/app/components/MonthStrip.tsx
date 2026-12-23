import { eur, monthStrip, type Plan, type Transfer } from "@/lib/finance";

const LETTERS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const NAMES = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

/** 12 cells (Jan-Dec): filled in the months in which the item is in effect, current month outlined. */
export default function MonthStrip({ item, year, currentMonth }: { item: Plan | Transfer; year: number; currentMonth: string }) {
  const cells = monthStrip(item, year);
  const first = cells.findIndex((c) => c.active), last = cells.map((c) => c.active).lastIndexOf(true);
  const label = first < 0 ? "in diesem Jahr nicht aktiv" : first === 0 && last === 11 ? "ganzes Jahr aktiv" : `aktiv ${NAMES[first]} bis ${NAMES[last]}`;
  return <span className="month-strip" role="img" aria-label={label} title={label}>
    {cells.map((cell, i) => <i key={cell.month} className={`${cell.active ? "on" : ""} ${cell.month === currentMonth ? "now" : ""}`} title={`${NAMES[i]}: ${cell.active ? (cell.cents ? eur(cell.cents) : "aktiv, keine Zahlung") : "nicht aktiv"}`}><b aria-hidden="true">{LETTERS[i]}</b></i>)}
  </span>;
}
