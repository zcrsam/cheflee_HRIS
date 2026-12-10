import React, { useState, useEffect, useMemo } from "react";
import * as L from "lucide-react";
import { EK, today } from "../EmployeeManagement/Common.jsx";
import { SAL_KEY, peso } from "../payroll.js";
import { idk } from "../biometric.js";

/* Payroll Management → Salary Information — one row per Employee Directory entry.
   Every employee starts at ₱480/day (Daily rate) until HR edits it.
   Saved into data["payroll-management:salary-information"], which Payroll Processing reads. */
const DEFAULT_RATE = 480;
const match = (emp, s) => (emp.ref && s.ref && idk(s.ref) === idk(emp.ref)) || (s.title && String(s.title).trim().toLowerCase() === String(emp.title).trim().toLowerCase());

export default function SalaryInformation({ data, setData, can, log, notify }) {
  const emps = useMemo(() => (data[EK] || []).filter((e) => e.status !== "Separated"), [data]);
  const saved = data[SAL_KEY] || [];
  const [rows, setRows] = useState(null); // { [empId]: { rate, type, due, status } }
  const [q, setQ] = useState(""), [dirty, setDirty] = useState(false);

  // initialise once the employee list arrives: existing salary wins, otherwise ₱480 Daily
  useEffect(() => {
    if (rows !== null || !emps.length) return;
    const init = {};
    emps.forEach((e) => {
      const s = saved.find((x) => match(e, x));
      init[e.id] = { rate: s && +s.rate > 0 ? +s.rate : DEFAULT_RATE, type: s?.type || "Daily", status: s?.status || "Active" };
    });
    setRows(init);
  }, [emps.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = emps.filter((e) => (e.title + " " + (e.dept || "") + " " + (e.owner || "")).toLowerCase().includes(q.toLowerCase()));
  const edit = can("edit");
  const set = (id, patch) => { setRows((r) => ({ ...r, [id]: { ...r[id], ...patch } })); setDirty(true); };

  const save = () => {
    const mine = emps.map((e) => {
      const s = rows[e.id] || {};
      const old = saved.find((x) => match(e, x));
      return { id: old?.id || "sal" + e.id, title: e.title, ref: e.ref || "", owner: e.owner || "", branch: e.branch || "", due: old?.due || today, rate: +s.rate || 0, type: s.type || "Daily", status: s.status || "Active" };
    });
    // keep salary rows for people no longer in the directory
    const rest = saved.filter((x) => !emps.some((e) => match(e, x)));
    setData((d) => ({ ...d, [SAL_KEY]: [...mine, ...rest] }));
    log(`Salary information saved for ${mine.length} employees`); notify("Salary information saved"); setDirty(false);
  };

  if (!rows) return <div className="card"><p className="muted pad">Loading salary information…</p></div>;

  return (<>
    <div className="bar-t">
      <div className="search"><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="grow" /><span className="muted">{list.length} employees · default ₱{DEFAULT_RATE}/day</span>
      {edit && <button className="btn" disabled={!dirty} onClick={save}><L.Save size={15} /> Save salaries</button>}
    </div>
    <div className="card tbl"><table><thead><tr><th>Employee</th><th>Department</th><th>Position</th><th>Type</th><th>Rate (₱)</th><th>Status</th></tr></thead><tbody>
      {list.map((e) => { const s = rows[e.id] || {}; return <tr key={e.id}>
        <td><b>{e.title}</b>{e.ref ? <small className="muted" style={{ display: "block" }}>ID {e.ref}</small> : null}</td>
        <td className="muted">{e.dept || "—"}</td><td className="muted">{e.owner || "—"}</td>
        <td>{edit ? <select value={s.type || "Daily"} onChange={(ev) => set(e.id, { type: ev.target.value })}><option>Daily</option><option>Monthly</option></select> : s.type}</td>
        <td>{edit ? <input style={{ width: 110 }} type="number" min="0" step="0.01" value={s.rate ?? ""} onChange={(ev) => set(e.id, { rate: ev.target.value })} /> : peso(s.rate)}</td>
        <td>{edit ? <select value={s.status || "Active"} onChange={(ev) => set(e.id, { status: ev.target.value })}><option>Active</option><option>Inactive</option></select> : <span className={`badge ${s.status === "Active" ? "Approved" : "Inactive"}`}>{s.status}</span>}</td>
      </tr>; })}
      {!list.length && <tr><td colSpan={6} className="muted pad">No employees found.</td></tr>}
    </tbody></table></div>
    <p className="muted">Rates feed Payroll Processing directly — OT per hour is each employee's daily rate ÷ hours per day. Monthly rates are divided by working days per month. Save to apply changes.</p>
  </>);
}
