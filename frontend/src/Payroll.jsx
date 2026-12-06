import React, { useState, useMemo } from "react";
import * as L from "lucide-react";
import { BIO_DEFAULTS, dtr, ymd } from "./biometric.js";
import { PAY_DEFAULTS, SAL_KEY, peso, periodRange, computePayroll } from "./payroll.js";

/* Payroll Processing + Payslips. Reads: bio:logs, bio:config, employee directory, leave applications,
   Salary Information. Writes: pay:config (rules) and pay:adj:<from>_<to> (manual adjustments).
   Admin-only editing of rules is enforced by `can("edit")` + the Admin check below.

   OT RATE: always computed per employee from that employee's own daily salary:
       OT per hour = (daily salary ÷ hours per day) × (1 + OT premium %)
   e.g. Sarah ₱480/day ÷ 8 = ₱60/hr, Executive ₱1,000/day ÷ 8 = ₱125/hr.
   Change an employee's salary in Salary Information and their OT rate follows automatically.
   The old global "OT rate override" is no longer used (it is forced to 0 below). */

const EK = "employee-management:employee-directory";
const q2 = (c) => `"${String(c ?? "").replace(/"/g, '""')}"`;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const hrs = (m) => `${Math.floor(m / 60)}h ${m % 60}m`;
const Modal = ({ title, close, children }) => <div className="scrim" onClick={close}><div className="modal card" onClick={(e) => e.stopPropagation()}><div className="mh"><h3>{title}</h3><button className="icon" onClick={close}><L.X size={16} /></button></div>{children}</div></div>;

function printSlip(l, from, to) {
  const row = (a, b) => `<tr><td>${a}</td><td style="text-align:right">${b}</td></tr>`;
  const w = window.open("", "_blank"); if (!w) return;
  w.document.write(`<html><head><title>Payslip ${esc(l.title)}</title><style>body{font:14px system-ui;max-width:460px;margin:30px auto}table{width:100%;border-collapse:collapse}td{padding:6px 0;border-bottom:1px solid #ddd}h2,h3{margin:0 0 6px}</style></head><body>
  <h2>Chef Lee Korean Restaurant</h2><h3>Payslip</h3><p>${esc(l.title)} · ${esc(l.pos)}<br>Period: ${from} to ${to}</p><table>
  ${row(`Basic pay (${l.type} ${peso(l.rate)}, ${l.daysPaid} paid days)`, peso(l.basic))}
  ${row(`Overtime (${l.otHours} h × ${peso(l.otPerHour)})`, peso(l.otPay))}
  ${row(`Late / undertime deduction`, "-" + peso(l.lateDed))}
  ${row(`Adjustment ${esc(l.adjNote)}`, peso(l.adj))}
  <tr><td><b>Net pay</b></td><td style="text-align:right"><b>${peso(l.net)}</b></td></tr></table>
  <p style="color:#666;font-size:12px">Late ${l.lateMin} min · Undertime ${l.underMin} min. Government contributions and tax are not included.</p>
  <script>window.print()</script></body></html>`);
  w.document.close();
}

export default function Payroll({ sub, data, setData, can, log, notify, session }) {
  const slips = sub === "payslips";
  const isAdmin = session.owner === "Admin", edit = can("edit");
  const [month, setMonth] = useState(ymd().slice(0, 7));
  const [kind, setKind] = useState(new Date().getDate() <= 15 ? "first" : "second");
  const [q, setQ] = useState(""), [view, setView] = useState(null);
  const [from, to] = periodRange(month, kind);

  const rawCfg = data["bio:config"], rawPay = data["pay:config"], rawEmps = data[EK], rawLv = data["leave-management:leave-applications"];
  const cfg = useMemo(() => ({ ...BIO_DEFAULTS, ...(rawCfg || {}) }), [rawCfg]);
  const pay = useMemo(() => ({ ...PAY_DEFAULTS, ...(rawPay || {}) }), [rawPay]);
  // OT is always per employee (daily salary ÷ hours per day), so any saved global override is ignored
  const payCalc = useMemo(() => ({ ...pay, otRate: 0 }), [pay]);
  const emps = useMemo(() => (rawEmps || []).filter((e) => e.status !== "Separated"), [rawEmps]);
  const leaves = useMemo(() => (rawLv || []).filter((l) => l.status === "Approved"), [rawLv]);
  const logs = data["bio:logs"] || [], salaries = data[SAL_KEY] || [];
  const adjKey = `pay:adj:${from}_${to}`, adj = data[adjKey] || {};

  const rows = useMemo(() => dtr({ logs, employees: emps, from, to, cfg, leaves, now: new Date() }), [logs, emps, from, to, cfg, leaves]);
  const { lines, totals } = useMemo(() => computePayroll({ employees: emps, salaries, rows, pay: payCalc, adj, from, to }), [emps, salaries, rows, payCalc, adj, from, to]);
  const list = lines.filter((l) => l.title.toLowerCase().includes(q.toLowerCase()));

  const setPay = (k, v) => setData((d) => ({ ...d, "pay:config": { ...PAY_DEFAULTS, ...(d["pay:config"] || {}), [k]: Math.max(0, +v || 0) } }));
  const setAdj = (id, patch) => setData((d) => ({ ...d, [adjKey]: { ...(d[adjKey] || {}), [id]: { ...((d[adjKey] || {})[id] || {}), ...patch } } }));
  const exp = () => {
    const head = ["Employee No.", "Employee", "Department", "Salary type", "Rate", "Days", "Paid days", "Late (min)", "Undertime (min)", "OT hours", "OT rate/hr", "Basic", "Late deduction", "OT pay", "Adjustment", "Net pay", "Notes"];
    const body = list.map((l) => [l.ref, l.title, l.dept, l.type, l.rate, l.days, l.daysPaid, l.lateMin, l.underMin, l.otHours, l.otPerHour, l.basic, l.lateDed, l.otPay, l.adj, l.net, l.flags.join("; ")]);
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([[head, ...body].map((r) => r.map(q2).join(",")).join("\n")], { type: "text/csv" }));
    a.download = `payroll-${from}_${to}.csv`; a.click(); log(`Exported payroll ${from} to ${to}`);
  };
  const perHr = (daily) => peso((daily / (pay.hoursPerDay || 8)) * (1 + pay.otPremium / 100));
  const otExample = `${peso(480)}/day → ${perHr(480)}/hr · ${peso(1000)}/day → ${perHr(1000)}/hr`;

  return (<>
    <div className="bar-t">
      <label>Month <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></label>
      <select value={kind} onChange={(e) => setKind(e.target.value)}><option value="first">1st – 15th</option><option value="second">16th – end</option><option value="whole">Whole month</option></select>
      <div className="search"><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="grow" /><span className="muted">{from} to {to}</span>
      {can("export") && !slips && <button className="btn ghost" onClick={exp}><L.Download size={15} /> Export CSV</button>}</div>

    {!slips && <div className="card form" style={{ marginBottom: 14 }}>
      <h3>Pay rules</h3>
      <label>Hours per day (OT rate per hour = each employee's daily salary ÷ this)<input type="number" min="1" disabled={!isAdmin} value={pay.hoursPerDay} onChange={(e) => setPay("hoursPerDay", e.target.value)} /></label>
      <label>Overtime premium (%) — 0 means OT is paid at the regular hourly rate<input type="number" min="0" disabled={!isAdmin} value={pay.otPremium} onChange={(e) => setPay("otPremium", e.target.value)} /></label>
      <label>Working days per month (monthly staff)<input type="number" min="1" disabled={!isAdmin} value={pay.workingDays} onChange={(e) => setPay("workingDays", e.target.value)} /></label>
      <p className="muted">OT per hour: {otExample}. Each employee's OT follows their own salary; the Admin edits salaries in Salary Information. Work schedules are set per employee in Attendance Management → Schedules.</p></div>}

    {!logs.length && <div className="card empty"><L.Fingerprint size={28} /><h3>No attendance yet</h3><p>Sync or import punches in Attendance Management, then payroll fills in automatically.</p></div>}

    {!slips && <div className="card tbl"><table><thead><tr><th>Employee</th><th>Rate</th><th>Days</th><th>Late</th><th>Undertime</th><th>OT</th><th>OT / hr</th><th>Basic</th><th>Late ded.</th><th>OT pay</th><th>Adjustment</th><th>Net pay</th><th /></tr></thead><tbody>
      {list.map((l) => <tr key={l.id}><td>{l.title}<small className="muted" style={{ display: "block" }}>{l.type} · {l.dept || l.pos}</small></td>
        <td>{l.rate ? peso(l.rate) : "—"}</td><td>{l.daysPaid}<small className="muted"> /{l.days}</small></td><td>{l.lateMin ? `${l.lateMin} min` : "—"}</td><td>{l.underMin ? `${l.underMin} min` : "—"}</td><td>{l.otMin ? hrs(l.otMin) : "—"}</td>
        <td>{l.otPerHour ? peso(l.otPerHour) : "—"}</td>
        <td>{peso(l.basic)}</td><td>{l.lateDed ? "-" + peso(l.lateDed) : "—"}</td><td>{l.otPay ? peso(l.otPay) : "—"}</td>
        <td>{edit ? <input style={{ width: 90 }} type="number" step="0.01" defaultValue={l.adj || ""} placeholder="0" key={adjKey + l.id} onBlur={(e) => +e.target.value !== l.adj && setAdj(l.id, { amt: +e.target.value || 0 })} /> : peso(l.adj)}</td>
        <td><b>{peso(l.net)}</b>{l.flags.map((f) => <span key={f} className="badge Overdue" style={{ display: "block", marginTop: 3 }}>{f}</span>)}</td>
        <td className="act"><button className="icon" title="Payslip" onClick={() => setView(l)}><L.FileText size={15} /></button></td></tr>)}
      {!list.length && <tr><td colSpan={13} className="muted pad">No employees found.</td></tr>}
      {list.length > 0 && <tr className="grp-r"><td colSpan={7}>Total ({totals.paid} paid)</td><td>{peso(totals.basic)}</td><td>{totals.lateDed ? "-" + peso(totals.lateDed) : "—"}</td><td>{peso(totals.otPay)}</td><td /><td colSpan={2}><b>{peso(totals.net)}</b></td></tr>}
    </tbody></table></div>}

    {slips && <div className="card tbl"><table><thead><tr><th>Employee</th><th>Period</th><th>Net pay</th><th /></tr></thead><tbody>
      {list.map((l) => <tr key={l.id}><td>{l.title}</td><td>{from} to {to}</td><td>{peso(l.net)}</td><td className="act"><button className="icon" title="View payslip" onClick={() => setView(l)}><L.Eye size={15} /></button></td></tr>)}
      {!list.length && <tr><td colSpan={4} className="muted pad">No employees found.</td></tr>}</tbody></table></div>}

    {!slips && <p className="muted">Only complete days count (all in/out punches present). Days with missing punches are flagged "incomplete": fix them in Attendance → Punch logs. SSS, PhilHealth, Pag-IBIG, tax, holiday pay and 13th month are not computed; use Adjustment.</p>}

    {view && <Modal title={`Payslip · ${view.title}`} close={() => setView(null)}>
      <p className="muted">{from} to {to} · {view.pos} · {view.type} {peso(view.rate)}</p>
      <div className="tbl small"><table><tbody>
        <tr><td>Basic pay ({view.daysPaid} paid days of {view.days})</td><td>{peso(view.basic)}</td></tr>
        <tr><td>Overtime ({view.otHours} h × {peso(view.otPerHour)})</td><td>{peso(view.otPay)}</td></tr>
        <tr><td>Late / undertime deduction ({view.lateMin} + {view.underMin} min)</td><td>-{peso(view.lateDed)}</td></tr>
        <tr><td>Adjustment{view.adjNote ? ` (${view.adjNote})` : ""}</td><td>{peso(view.adj)}</td></tr>
        <tr><td><b>Net pay</b></td><td><b>{peso(view.net)}</b></td></tr></tbody></table></div>
      {edit && !slips && <label className="form">Adjustment note<input defaultValue={view.adjNote} onBlur={(e) => setAdj(view.id, { note: e.target.value })} placeholder="e.g. SSS loan" /></label>}
      <div className="row"><button className="btn ghost" onClick={() => setView(null)}>Close</button>{can("export") && <button className="btn" onClick={() => { printSlip(view, from, to); log(`Printed payslip ${view.title}`); }}><L.Printer size={15} /> Print</button>}</div>
    </Modal>}
  </>);
}