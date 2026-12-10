import React, { useState, useEffect, useMemo } from "react";
import * as L from "lucide-react";
import { Modal, EK, sc, download, toCSV, today } from "../EmployeeManagement/Common.jsx";
import { apiLeaves, fromApiLeave, toApiLeave } from "../api.js";
import { addDays } from "../biometric.js";

/* Leave Management → Leave Applications — backed by the Laravel API (/api/leave-applications).
   Employees are picked from the Employee Directory; approved leaves are also written into
   data["leave-management:leave-applications"] so Attendance, Payroll and the Dashboard see them. */
const KEY = "leave-management:leave-applications";
export const LEAVE_TYPES = ["Vacation Leave", "Sick Leave", "Emergency Leave", "Maternity Leave", "Paternity Leave", "Bereavement Leave", "Others"];
const STATUSES = ["Pending", "Approved", "Rejected", "Completed"];
const initials = (n = "") => n.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export default function LeaveApplications({ data, setData, can, log, notify, session }) {
  const [list, setList] = useState(null), [err, setErr] = useState("");
  const [q, setQ] = useState(""), [st, setSt] = useState(""), [eq, setEq] = useState("");
  const [edit, setEdit] = useState(null), [del, setDel] = useState(null), [busy, setBusy] = useState(false);

  const emps = useMemo(() => (data[EK] || []).filter((e) => e.status !== "Separated"), [data]);
  const empOf = (name) => emps.find((e) => e.title.trim().toLowerCase() === String(name).trim().toLowerCase());

  // keep the shared local copy in sync so Attendance DTR, Payroll and Dashboard pick up approved leaves
  const sync = (rs) => setData((d) => ({ ...d, [KEY]: rs }));
  const refresh = () => apiLeaves.list()
    .then((l) => {
      const rs = l.map((x) => ({ ...fromApiLeave(x), apiId: x.id }));
      setList(rs); sync(rs); setErr("");
    })
    .catch((e) => setErr(e.message));
  useEffect(() => { refresh(); }, []);

  const view = (list || []).filter((r) =>
    (!st || r.status === st) &&
    (r.title + " " + (r.ref || "") + " " + (r.notes || "")).toLowerCase().includes(q.toLowerCase()));

  const endDate = (r) => (r.due && r.days ? addDays(r.due, Math.max(0, +r.days - 1)) : "");

  const submit = async (e) => {
    e.preventDefault(); const r = edit;
    if (!r.empId) return notify("Choose an employee.", true);
    if (!r.due) return notify("Choose a start date.", true);
    const emp = emps.find((x) => String(x.id) === String(r.empId));
    if (!emp) return notify("Employee not found in the directory.", true);
    const payload = { ...r, title: emp.title, ref: r.ref, owner: r.owner || session?.title || "HR", branch: emp.branch || r.branch || "", days: Math.max(1, +r.days || 1) };
    setBusy(true);
    try {
      if (r.apiId) await apiLeaves.update(r.apiId, toApiLeave(payload));
      else await apiLeaves.create(toApiLeave({ ...payload, empId: emp.id }));
      log(`Leave ${r.apiId ? "updated" : "encoded"}: ${emp.title} — ${r.ref} (${r.due}, ${payload.days}d)`);
      notify("Leave application saved"); setEdit(null); await refresh();
    } catch (er) { notify("Save failed: " + er.message, true); }
    setBusy(false);
  };

  const setStatus = async (r, status) => {
    try {
      await apiLeaves.update(r.apiId, { status });
      log(`Leave ${status.toLowerCase()}: ${r.title} — ${r.ref} (${r.due})`);
      notify(`Leave ${status.toLowerCase()}`); await refresh();
    } catch (er) { notify("Update failed: " + er.message, true); }
  };

  const doDelete = async () => {
    setBusy(true);
    try { await apiLeaves.remove(del.apiId); log(`Leave deleted: ${del.title} — ${del.ref}`); notify("Leave application deleted"); setDel(null); await refresh(); }
    catch (er) { notify("Delete failed: " + er.message, true); }
    setBusy(false);
  };

  const exp = () => {
    download("leave-applications.csv", toCSV(view, [
      { key: "title", label: "Employee" }, { key: "ref", label: "Leave Type" }, { key: "due", label: "Start" },
      { key: "days", label: "Days" }, { key: "status", label: "Status" }, { key: "owner", label: "Approver" }, { key: "notes", label: "Reason" },
    ])); log("Exported leave applications");
  };

  const pickEmp = (id) => {
    const emp = emps.find((x) => String(x.id) === String(id));
    return { empId: id, title: emp?.title || "", branch: emp?.branch || "" };
  };
  const blankForm = (empId = "") => ({ ...(empId ? pickEmp(empId) : {}), ref: LEAVE_TYPES[0], owner: session?.title || "HR", branch: emps.find((x) => String(x.id) === String(empId))?.branch || "", due: today, days: 1, status: "Pending", notes: "" });
  const empList = emps.filter((e) => (e.title + " " + (e.dept || "") + " " + (e.owner || "")).toLowerCase().includes(eq.toLowerCase()));

  if (list === null && !err) return <div className="card"><p className="muted pad">Loading leave applications…</p></div>;
  if (err) return <div className="card empty"><L.AlertCircle size={28} /><h3>Couldn't reach the server</h3><p>{err}</p><button className="btn" onClick={refresh}>Retry</button></div>;

  const pending = view.filter((r) => r.status === "Pending").length;

  return (<>
    <div className="bar-t">
      <div className="search"><L.Search size={15} /><input placeholder="Search employee, type or reason" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <select value={st} onChange={(e) => setSt(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      <div className="grow" />
      {pending > 0 && <span className="badge Pending">{pending} pending</span>}
      {can("export") && <button className="btn ghost" onClick={exp}><L.Download size={15} /> Export CSV</button>}
      {can("create") && <button className="btn" onClick={() => setEdit(blankForm())}><L.Plus size={15} /> Encode leave</button>}
    </div>

    {/* Employee directory — pick an employee to encode their leave */}
    <div className="card">
      <div className="mh"><h3>Employees</h3>
        <div className="search" style={{ maxWidth: 260 }}><L.Search size={15} /><input placeholder="Search employee" value={eq} onChange={(e) => setEq(e.target.value)} /></div></div>
      <div className="tbl"><table><thead><tr><th>Employee</th><th>Department</th><th>Position</th><th /></tr></thead><tbody>
        {empList.map((e) => <tr key={e.id}>
          <td><span className="av sm">{initials(e.title)}</span> {e.title}</td>
          <td className="muted">{e.dept || "—"}</td><td className="muted">{e.owner || "—"}</td>
          <td className="act">{can("create") && <button className="btn ghost" onClick={() => setEdit(blankForm(e.id))}><L.Plus size={14} /> File leave</button>}</td></tr>)}
        {!empList.length && <tr><td colSpan={4} className="muted pad">No employees found.</td></tr>}
      </tbody></table></div>
    </div>

    <div className="card tbl"><table><thead><tr><th>Employee</th><th>Leave type</th><th>Start</th><th>End</th><th>Days</th><th>Status</th><th>Approver</th><th /></tr></thead><tbody>
      {view.map((r) => <tr key={r.id}>
        <td><span className="av sm">{initials(r.title)}</span> {r.title}<small className="muted" style={{ display: "block" }}>{r.dept || r.branch || ""}</small></td>
        <td>{r.ref}</td><td>{r.due}</td><td>{endDate(r) || "—"}</td><td>{r.days}</td>
        <td><span className={`badge ${sc(r.status)}`}>{r.status}</span></td>
        <td className="muted">{r.owner || "—"}</td>
        <td className="act">
          {can("approve") && r.status === "Pending" && <button className="icon" title="Approve" onClick={() => setStatus(r, "Approved")}><L.Check size={15} /></button>}
          {can("approve") && r.status === "Pending" && <button className="icon" title="Reject" onClick={() => setStatus(r, "Rejected")}><L.X size={15} /></button>}
          {can("edit") && <button className="icon" title="Edit" onClick={() => setEdit(r)}><L.Pencil size={15} /></button>}
          {can("delete") && <button className="icon" title="Delete" onClick={() => setDel(r)}><L.Trash2 size={15} /></button>}
        </td></tr>)}
      {!view.length && <tr><td colSpan={8} className="muted pad">No leave applications yet. {can("create") ? "Encode one to get started." : ""}</td></tr>}
    </tbody></table></div>
    <p className="muted">Leave requests are encoded by HR from employees. Approved leaves automatically show as "On leave" in Attendance and are excluded from payroll deductions for those days.</p>

    {edit && <Modal title={edit.apiId ? "Edit leave application" : "Encode leave application"} close={() => setEdit(null)}><form className="form" onSubmit={submit}>
      <label>Employee
        <select value={edit.empId || ""} onChange={(e) => setEdit({ ...edit, ...pickEmp(e.target.value) })} required>
          <option value="">Choose employee…</option>
          {emps.map((x) => <option key={x.id} value={x.id}>{x.title}{x.dept ? ` · ${x.dept}` : ""}</option>)}
        </select></label>
      <label>Leave type<select value={edit.ref} onChange={(e) => setEdit({ ...edit, ref: e.target.value })}>{LEAVE_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label>Start date<input type="date" value={edit.due} onChange={(e) => setEdit({ ...edit, due: e.target.value })} required /></label>
      <label>Days<input type="number" min="1" max="365" value={edit.days} onChange={(e) => setEdit({ ...edit, days: e.target.value })} required /></label>
      <label>End date<input value={endDate(edit) || "—"} disabled /></label>
      <label>Approver / encoded by<input value={edit.owner || ""} onChange={(e) => setEdit({ ...edit, owner: e.target.value })} /></label>
      <label>Status<select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label>Reason / details<textarea rows={3} value={edit.notes || ""} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} placeholder="e.g. Family emergency, hospital confinement…" /></label>
      <button className="btn" disabled={busy}>Save application</button></form></Modal>}

    {del && <Modal title="Delete leave application?" close={() => setDel(null)}><p>"{del.title}" — {del.ref} starting {del.due} will be permanently removed.</p>
      <div className="row"><button className="btn ghost" onClick={() => setDel(null)}>Cancel</button><button className="btn" disabled={busy} onClick={doDelete}>Delete</button></div></Modal>}
  </>);
}
