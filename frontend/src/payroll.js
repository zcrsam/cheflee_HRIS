/* =====================================================================
   Payroll computation (plain JS, no React), fed by the attendance rows from biometric.js `dtr()`.

   Daily-rate staff : basic = daily rate x paid days. A day counts as paid minutes / that employee's scheduled
                      minutes (capped at 1), so late, undertime and half days are already reflected.
   Monthly staff    : basic = monthly rate x share of the month (1st-15th and 16th-end are half each).
                      Short hours are deducted at (monthly rate / working days) per missing day.
   Overtime         : OT hours x hourly rate x (1 + premium%).
                      hourly rate = daily rate / hours per day   (daily rate = monthly rate / working days)
                      Example: P480 daily / 8 h = P60 per hour = 12.5% of the daily rate, with 0% premium.
                      Set "OT rate override" to a fixed amount per hour to ignore this formula.
   Not included     : SSS, PhilHealth, Pag-IBIG, withholding tax, holiday pay, 13th month, paid leave,
                      absence deductions for monthly staff. Use the Adjustment column for those.
   ===================================================================== */
import { idk, toDate, pad } from "./biometric.js";

export const PAY_DEFAULTS = { otPremium: 0, hoursPerDay: 8, workingDays: 26, otRate: 0 };
export const SAL_KEY = "payroll-management:salary-information";
export const peso = (n) => "₱" + (+n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = (n) => Math.round((+n || 0) * 100) / 100;

/** month = "YYYY-MM", kind = "first" | "second" | "whole" */
export function periodRange(month, kind) {
  const [y, m] = month.split("-").map(Number), last = new Date(y, m, 0).getDate();
  const d = (n) => `${y}-${pad(m)}-${pad(n)}`;
  return kind === "first" ? [d(1), d(15)] : kind === "second" ? [d(16), d(last)] : [d(1), d(last)];
}

export function monthlyShare(from, to) {
  const [y, m, d1] = from.split("-").map(Number), d2 = +to.slice(8), last = new Date(y, m, 0).getDate();
  if (from.slice(0, 7) === to.slice(0, 7)) {
    if (d1 === 1 && d2 === 15) return 0.5;
    if (d1 === 16 && d2 === last) return 0.5;
    if (d1 === 1 && d2 === last) return 1;
  }
  return ((toDate(to + " 00:00:00") - toDate(from + " 00:00:00")) / 864e5 + 1) / 30;
}

export const salaryRows = (emp, rows) => rows.filter((s) => (emp.ref && s.ref && idk(s.ref) === idk(emp.ref)) || (s.title && String(s.title).trim().toLowerCase() === String(emp.title).trim().toLowerCase()));
export const currentSalary = (emp, rows, to) => salaryRows(emp, rows)
  .filter((s) => s.status !== "Inactive" && (!s.due || s.due <= to) && +s.rate > 0)
  .sort((a, b) => String(b.due || "").localeCompare(String(a.due || "")))[0] || null;

export function computePayroll({ employees, salaries, rows, pay, adj = {}, from, to }) {
  const wd = +pay.workingDays || 26, hpd = +pay.hoursPerDay || 8, prem = +pay.otPremium || 0;
  const by = new Map();
  rows.forEach((r) => { const a = by.get(r.emp.id) || []; a.push(r); by.set(r.emp.id, a); });
  const lines = employees.map((e) => {
    const mine = by.get(e.id) || [], done = mine.filter((r) => r.complete && r.sr > 0);
    const incomplete = mine.filter((r) => r.status === "Incomplete").length;
    const otOnly = mine.filter((r) => r.complete && r.ot > 0 && !(r.sr > 0));
    const sal = currentSalary(e, salaries, to), rate = sal ? +sal.rate : 0, type = sal?.type || "Daily";
    const factor = done.reduce((a, r) => a + Math.min(1, r.paid / r.sr), 0);
    const sum = (k) => [...done, ...otOnly].reduce((a, r) => a + r[k], 0);
    const a = adj[e.id] || {}, adjAmt = +a.amt || 0;
    const daily = type === "Monthly" ? rate / wd : rate, hourly = daily / hpd;
    const otPerHour = +pay.otRate > 0 ? +pay.otRate : hourly * (1 + prem / 100);
    let basic = 0, lateDed = 0;
    if (rate) {
      if (type === "Monthly") { basic = rate * monthlyShare(from, to); lateDed = daily * (done.length - factor); }
      else basic = rate * factor;
    }
    const otHours = sum("ot") / 60, otPay = rate ? otHours * otPerHour : 0;
    const flags = [];
    if (!e.ref) flags.push("No Biometric ID");
    if (!sal) flags.push("No salary rate");
    if (incomplete) flags.push(`${incomplete} incomplete day${incomplete > 1 ? "s" : ""}`);
    if (e.ref && !done.length && !incomplete) flags.push("No attendance");
    return {
      id: e.id, ref: e.ref || "", title: e.title, pos: e.owner || "", dept: e.dept || "", type, rate, hourly: r2(hourly), otPerHour: r2(otPerHour),
      days: done.length, daysPaid: r2(factor), lateMin: sum("late"), underMin: sum("under"), otMin: sum("ot"), otHours: r2(otHours),
      basic: r2(basic), lateDed: r2(lateDed), otPay: r2(otPay), adj: r2(adjAmt), adjNote: a.note || "",
      net: r2(basic - lateDed + otPay + adjAmt), flags, incomplete,
    };
  });
  const sum = (k) => r2(lines.reduce((a, l) => a + l[k], 0));
  return { lines, totals: { net: sum("net"), basic: sum("basic"), otPay: sum("otPay"), otHours: sum("otHours"), lateDed: sum("lateDed"), paid: lines.filter((l) => l.net !== 0).length } };
}