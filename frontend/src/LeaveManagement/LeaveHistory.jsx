import React, { useState, useEffect, useMemo } from "react";
import * as L from "lucide-react";
import { EK, sc, download, toCSV } from "../EmployeeManagement/Common.jsx";
import { apiLeaves, fromApiLeave } from "../api.js";
import { addDays } from "../biometric.js";
import { LEAVE_TYPES } from "./LeaveApplications.jsx";

/* Leave Management → Leave History — read-only record of every leave application
   (pending, approved, rejected, completed), backed by /api/leave-applications. */
const STATUSES = ["Pending", "Approved", "Rejected", "Completed"];
const initials = (n = "") => n.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export default function LeaveHistory({ data, can, log }) {
  const [list, setList] = useState(null), [err, setErr] = useState("");
  const [q, setQ] = useState(""), [eq, setEq] = useState(""), [ty, setTy] = useState(""), [st, setSt] = useState("");

  useEffect(() => { apiLeaves.list().then((l) => { setList(l.map((x) => ({ ...fromApiLeave(x), apiId: x.id }))); setErr(""); }).catch((e) => setErr(e.message)); }, []);

  const emps = useMemo(() => (data[EK] || []).filter((e) => e.status !== "Separated"), [data]);
  const empName = (r) => r.title || emps.find((e) => String(e.id) === String(r.empId))?.title || "—";

  const view = (list || []).filter((r) =>
    (!eq || String(r.empId || "") === eq) && (!ty || r.ref === ty) && (!st || r.status === st) &&
    (empName(r) + " " + (r.ref || "") + " " + (r.notes || "") + " " + (r.owner || "")).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => String(b.due || "").localeCompare(String(a.due || "")));

  const endDate = (r) => (r.due && r.days ? addDays(r.due, Math.max(0, +r.days - 1)) : "");

  const exp = () => {
    download("leave-history.csv", toCSV(view.map((r) => ({
      employee: empName(r), "leave type": r.ref || "", "start date": r.due || "", "end date": endDate(r),
      days: r.days, status: r.status, approver: r.owner || "", reason: r.notes || "",
    })), [
      { key: "employee", label: "Employee" }, { key: "leave type", label: "Leave Type" }, { key: "start date", label: "Start Date" },
      { key: "end date", label: "End Date" }, { key: "days", label: "Days" }, { key: "status", label: "Status" },
      { key: "approver", label: "Approver" }, { key: "reason", label: "Reason" }]));
    log("Exported leave-history.csv");
  };

  if (list === null && !err) return <div className="card"><p className="muted pad">Loading history…</p></div>;
  if (err) return <div className="card empty"><L.AlertCircle size={28} /><h3>Couldn't reach the server</h3><p>{err}</p><button className="btn" onClick={() => window.location.reload()}>Retry</button></div>;

  return <div className="card">
    <div className="mh"><h3>Leave history</h3>
      <div className="grow" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <div className="search" style={{ maxWidth: 200 }}><L.Search size={15} /><input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select value={eq} onChange={(e) => setEq(e.target.value)} style={{ maxWidth: 180 }}><option value="">All employees</option>
          {emps.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select>
        <select value={ty} onChange={(e) => setTy(e.target.value)}><option value="">All types</option>{LEAVE_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <select value={st} onChange={(e) => setSt(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        {can("export") && <button className="btn ghost" onClick={exp}><L.Download size={15} /></button>}
      </div></div>
    <div className="tbl"><table><thead><tr><th>Employee</th><th>Leave type</th><th>Start</th><th>End</th><th>Days</th><th>Status</th><th>Approver</th><th>Reason</th></tr></thead><tbody>
      {view.map((r) => <tr key={r.id}>
        <td><span className="av sm">{initials(empName(r))}</span> {empName(r)}</td>
        <td>{r.ref || "—"}</td><td>{r.due || "—"}</td><td>{endDate(r) || "—"}</td><td>{r.days}</td>
        <td><span className={`badge ${sc(r.status)}`}>{r.status}</span></td>
        <td className="muted">{r.owner || "—"}</td><td className="muted">{r.notes || "—"}</td></tr>)}
      {!view.length && <tr><td colSpan={8} className="muted pad">No leave records yet.</td></tr>}
    </tbody></table></div>
  </div>;
}
