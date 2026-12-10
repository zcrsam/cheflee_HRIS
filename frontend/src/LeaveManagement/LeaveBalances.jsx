import React, { useState, useEffect, useMemo } from "react";
import * as L from "lucide-react";
import { EK, Modal, download, toCSV } from "../EmployeeManagement/Common.jsx";
import { apiLeaveBalances, apiLeaves, fromApiBalance, toApiBalance, fromApiLeave } from "../api.js";
import { LEAVE_TYPES } from "./LeaveApplications.jsx";

/* Leave Management → Leave Balances — backed by /api/leave-balances (credits per employee+type)
   and /api/leave-applications (used days = Approved/Completed applications).
   Every employee is listed even before filing leave; default credits apply until HR sets them. */
const APP_KEY = "leave-management:leave-applications";
// default credits shown until HR encodes a different balance
const DEFAULT_CREDITS = { "Vacation Leave": 15, "Sick Leave": 15 };
const USED_STATUS = ["Approved", "Completed"];
const initials = (n = "") => n.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export default function LeaveBalances({ data, setData, can, log, notify }) {
  const [bals, setBals] = useState(null), [apps, setApps] = useState(null), [err, setErr] = useState("");
  const [q, setQ] = useState(""), [edit, setEdit] = useState(null), [busy, setBusy] = useState(false);

  const refresh = () => Promise.all([apiLeaveBalances.list(), apiLeaves.list()])
    .then(([bs, ls]) => {
      setBals(bs.map(fromApiBalance));
      const rs = ls.map((x) => ({ ...fromApiLeave(x), apiId: x.id }));
      setApps(rs);
      setData((d) => ({ ...d, [APP_KEY]: rs })); // keep Attendance/Payroll/Dashboard in sync
      setErr("");
    })
    .catch((e) => setErr(e.message));
  useEffect(() => { refresh(); }, []);

  const emps = useMemo(() => (data[EK] || []).filter((e) => e.status !== "Separated"), [data]);
  const empList = emps.filter((e) => (e.title + " " + (e.dept || "")).toLowerCase().includes(q.toLowerCase()));

  const balOf = (empId, type) => (bals || []).find((b) => String(b.empId) === String(empId) && b.leaveType === type);
  const creditsOf = (empId, type) => { const b = balOf(empId, type); return b ? b.credits : (DEFAULT_CREDITS[type] ?? null); };
  const usedOf = (emp, type) => (apps || [])
    .filter((a) => USED_STATUS.includes(a.status) && a.ref === type &&
      (a.empId != null ? String(a.empId) === String(emp.id) : a.title === emp.title))
    .reduce((s, a) => s + (+a.days || 0), 0);

  const openEdit = (emp, type) => setEdit({ emp, type, credits: creditsOf(emp.id, type) ?? "" });
  const submit = async (e) => {
    e.preventDefault(); const { emp, type, credits } = edit;
    if (credits === "" || isNaN(+credits)) return notify("Enter the total credits.", true);
    setBusy(true);
    try {
      await apiLeaveBalances.create(toApiBalance({ empId: emp.id, leaveType: type, credits }));
      log(`Leave balance set: ${emp.title} — ${type}: ${credits} credits`);
      notify("Leave balance saved"); setEdit(null); await refresh();
    } catch (er) { notify("Save failed: " + er.message, true); }
    setBusy(false);
  };

  const exp = () => {
    const rows = [];
    empList.forEach((e) => LEAVE_TYPES.forEach((t) => {
      const c = creditsOf(e.id, t), u = usedOf(e, t);
      rows.push({ employee: e.title, dept: e.dept || "", branch: e.branch || "", "leave type": t, credits: c ?? "", used: u, remaining: c == null ? "" : c - u });
    }));
    download("leave-balances.csv", toCSV(rows, [
      { key: "employee", label: "Employee" }, { key: "dept", label: "Department" }, { key: "branch", label: "Branch" },
      { key: "leave type", label: "Leave Type" }, { key: "credits", label: "Credits" }, { key: "used", label: "Used" }, { key: "remaining", label: "Remaining" }]));
    log("Exported leave-balances.csv");
  };

  if ((bals === null || apps === null) && !err) return <div className="card"><p className="muted pad">Loading balances…</p></div>;
  if (err) return <div className="card empty"><L.AlertCircle size={28} /><h3>Couldn't reach the server</h3><p>{err}</p><button className="btn" onClick={refresh}>Retry</button></div>;

  return (<>
    <div className="card">
      <div className="mh"><h3>Leave balances</h3>
        <div className="grow" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <div className="search" style={{ maxWidth: 240 }}><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {can("export") && <button className="btn ghost" onClick={exp}><L.Download size={15} /></button>}
        </div></div>
      <div className="tbl"><table><thead><tr><th>Employee</th>{LEAVE_TYPES.map((t) => <th key={t} style={{ textAlign: "center" }}>{t.replace(" Leave", "")}</th>)}</tr></thead><tbody>
        {empList.map((e) => <tr key={e.id}>
          <td><span className="av sm">{initials(e.title)}</span> {e.title}<small className="muted" style={{ display: "block" }}>{e.dept || e.branch || ""}</small></td>
          {LEAVE_TYPES.map((t) => {
            const c = creditsOf(e.id, t), u = usedOf(e, t);
            if (c == null) return <td key={t} style={{ textAlign: "center" }}>{can("edit")
              ? <button className="tick" style={{ cursor: "pointer", opacity: .6 }} title={`Set ${t} credits for ${e.title}`} onClick={() => openEdit(e, t)}>+ Set</button>
              : <span className="muted">—</span>}</td>;
            const rem = c - u;
            return <td key={t} style={{ textAlign: "center" }}>
              <button className="tick" style={{ cursor: can("edit") ? "pointer" : "default", borderColor: rem < 0 ? "var(--bad, #c0392b)" : undefined, color: rem < 0 ? "var(--bad, #c0392b)" : undefined }}
                title={`${u} used of ${c} credits — click to edit credits`} onClick={() => can("edit") && openEdit(e, t)}>
                {rem}<small className="muted"> /{c}</small></button>
            </td>;
          })}
        </tr>)}
        {!empList.length && <tr><td colSpan={LEAVE_TYPES.length + 1} className="muted pad">No employees found.</td></tr>}
      </tbody></table></div>
      <p className="muted" style={{ padding: "0 14px 12px" }}>Cell shows <b>remaining / total credits</b>. Used = approved &amp; completed leave days. Click a cell to set credits. Defaults: Vacation 15, Sick 15 until HR sets them.</p>
    </div>

    {edit && <Modal title={`Leave balance — ${edit.emp.title} · ${edit.type}`} close={() => setEdit(null)}><form className="form" onSubmit={submit}>
      <p className="muted">Used: <b>{usedOf(edit.emp, edit.type)}</b> day(s) from approved/completed applications.</p>
      <label>Total credits<input type="number" min="0" step="0.5" value={edit.credits} onChange={(e) => setEdit({ ...edit, credits: e.target.value })} required /></label>
      <p className="muted">Remaining after save: <b>{edit.credits === "" ? "—" : (+edit.credits || 0) - usedOf(edit.emp, edit.type)}</b></p>
      <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn" disabled={busy}>Save</button></div></form></Modal>}
  </>);
}
