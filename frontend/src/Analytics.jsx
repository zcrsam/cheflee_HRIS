import React, { useMemo } from "react";
import * as L from "lucide-react";
import { EK } from "./EmployeeManagement/Common.jsx";

/* Reports & Analytics → HR Analytics — a simple, friendly overview for HR.
   Big numbers first, plain-language charts second. Everything is computed live
   from the same data the other modules write (directory, leave, requests). */
const LK = "leave-management:leave-applications";
const RK = "employee-requests:requests";
const initials = (n = "") => n.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

const addDays = (d, n) => { const x = new Date(d + "T00:00:00"); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const nextOcc = (iso, from) => {
  if (!iso) return null;
  const d = new Date(String(iso).slice(0, 10) + "T00:00:00"), f = new Date(from + "T00:00:00");
  if (isNaN(d)) return null;
  let n = new Date(f.getFullYear(), d.getMonth(), d.getDate()); if (n < f) n = new Date(f.getFullYear() + 1, d.getMonth(), d.getDate());
  return { diff: Math.round((n - f) / 864e5), date: n };
};

function Sec({ title, count, to, go, children }) {
  return (
    <section className="card dsh-sec">
      <header className={to ? "click" : ""} onClick={() => to && go(...to)}>
        <h3>{title}{count != null && <span className="dsh-n">{count}</span>}</h3>
        {to && <span className="muted">Open <L.ChevronRight size={12} /></span>}
      </header>
      {children}
    </section>);
}
const Bar = ({ label, value, max, suffix = "" }) => (
  <div className="dsh-bar"><span>{label}</span><div><i style={{ width: (value / Math.max(1, max)) * 100 + "%" }} /></div><b>{value}{suffix}</b></div>);

export default function Analytics({ data, go }) {
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);

  const D = useMemo(() => {
    const all = data[EK] || [];
    const emps = all.filter((e) => e.status !== "Separated");
    const leaves = data[LK] || [];
    const approved = leaves.filter((l) => ["Approved", "Completed"].includes(l.status));
    const pendingLeaves = leaves.filter((l) => l.status === "Pending");
    const requests = (data[RK] || []).filter((r) => r.status === "Pending");

    const onLeaveToday = approved.filter((l) => l.due && l.due <= today && today <= addDays(l.due, Math.max(0, (+l.days || 1) - 1))).length;
    const usedByType = {};
    approved.forEach((l) => { const k = l.ref || "Others"; usedByType[k] = (usedByType[k] || 0) + (+l.days || 0); });

    const byDept = {}, byBranch = {};
    emps.forEach((e) => { byDept[e.dept || "No department"] = (byDept[e.dept || "No department"] || 0) + 1; byBranch[e.branch || "—"] = (byBranch[e.branch || "—"] || 0) + 1; });
    const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);

    const monthLeaves = approved.filter((l) => (l.due || "").startsWith(month)).reduce((s, l) => s + (+l.days || 0), 0);
    const newHires = all.filter((e) => (e.due || "").startsWith(month)).length;

    const events = [];
    emps.forEach((e) => { const b = nextOcc(e.birth, today); if (b && b.diff <= 60) events.push({ t: e.title, sub: "Birthday", diff: b.diff, date: b.date }); });
    events.sort((a, b) => a.diff - b.diff);

    const expiring = (data["employee-management:other-employment-documents"] || []).filter((r) => ["Expired", "Incomplete"].includes(r.status)).length;

    return { emps, all, active: emps.filter((e) => /active/i.test(e.status || "")).length, trainee: emps.filter((e) => e.status === "Trainee").length,
      resigned: all.filter((e) => e.status === "Separated").length, onLeaveToday, pendingLeaves: pendingLeaves.length, pendingRequests: requests.length,
      pendingTotal: pendingLeaves.length + requests.length, usedByType, byDept: top(byDept), byBranch: top(byBranch), monthLeaves, newHires, events, expiring };
  }, [data, today, month]);

  const hr = new Date().getHours(), hello = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";

  const kpis = [
    ["Total staff", D.emps.length, "Users", "in the directory", ["employee-management", "employee-directory"]],
    ["Active", D.active, "UserCheck", "currently employed", ["employee-management", "employee-directory"]],
    ["On leave today", D.onLeaveToday, "Plane", "approved leave", ["leave-management", "leave-applications"]],
    ["Pending requests", D.pendingTotal, "Inbox", "need HR review", ["notifications"]],
    ["Leave days used", D.monthLeaves, "CalendarDays", "this month", ["leave-management", "leave-history"]],
    ["Birthdays soon", D.events.filter((e) => e.diff <= 30).length, "Cake", "next 30 days", ["employee-management", "birthdays"]],
  ];
  const maxDept = Math.max(1, ...D.byDept.map((x) => x[1]));
  const maxType = Math.max(1, ...Object.values(D.usedByType));

  return (
    <div className="dsh">
      <div className="dsh-head">
        <div><h2>{hello}</h2>
          <span className="muted">Here’s what’s happening across HR — {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</span></div>
      </div>

      {/* 1. Big friendly numbers */}
      <div className="card dsh-kpis">
        {kpis.map(([l, v, i, sub, to]) => (
          <div key={l} className="dsh-kpi click" role="button" tabIndex={0} onClick={() => go(...to)} onKeyDown={(e) => e.key === "Enter" && go(...to)}>
            <span className="chip"><L.Circle size={0} />{React.createElement(L[i] || L.Circle, { size: 14 })}</span>
            <div><b>{v}</b><small className="muted">{l}</small></div>
            <span className="dsh-sub muted">{sub}</span>
          </div>))}
      </div>

      <div className="dsh-row a">
        <Sec title="Staff by department" to={["employee-management", "employee-directory"]} go={go}>
          {D.byDept.map(([k, v]) => <Bar key={k} label={k} value={v} max={maxDept} />)}
          {!D.byDept.length && <p className="muted dsh-empty">No employees yet.</p>}
        </Sec>
        <Sec title="Leave used by type" to={["leave-management", "leave-history"]} go={go}>
          {Object.entries(D.usedByType).sort((a, b) => b[1] - a[1]).map(([k, v]) => <Bar key={k} label={k.replace(" Leave", "")} value={v} max={maxType} suffix="d" />)}
          {!Object.keys(D.usedByType).length && <p className="muted dsh-empty">No approved leave yet.</p>}
          <small className="muted">Approved &amp; completed days, all time.</small>
        </Sec>
      </div>

      <div className="dsh-row c">
        <Sec title="Needs attention" count={D.pendingTotal || null} to={["notifications"]} go={go}>
          {[
            ["Leave applications", D.pendingLeaves, ["leave-management", "leave-applications"], "Plane"],
            ["Employee requests", D.pendingRequests, ["employee-requests", "requests"], "Inbox"],
            ["Expiring / incomplete docs", D.expiring, ["employee-management", "other-employment-documents"], "FileWarning"],
          ].map(([l, n, to, ic]) => (
            <div key={l} className="dsh-li click" onClick={() => go(...to)}>
              <span className="chip">{React.createElement(L[ic] || L.Circle, { size: 14 })}</span><span>{l}</span>
              <span className={`badge ${n ? "Pending" : "Inactive"}`}>{n}</span></div>))}
        </Sec>
        <Sec title="Upcoming birthdays" to={["employee-management", "birthdays"]} go={go}>
          {D.events.slice(0, 6).map((e, i) => (
            <div key={i} className="dsh-li"><span className="av sm">{initials(e.t)}</span><div><b>{e.t}</b><small className="muted">{e.sub}</small></div>
              <span className="pill">{e.diff === 0 ? "Today" : e.diff === 1 ? "Tomorrow" : e.date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></div>))}
          {!D.events.length && <p className="muted dsh-empty">No birthdays in the next 60 days.</p>}
        </Sec>
        <Sec title="Workforce snapshot">
          <div className="dsh-mini">
            {[["Active", D.active], ["Trainee", D.trainee], ["New hires", D.newHires], ["Resigned", D.resigned]].map(([k, v]) => <span key={k}><b>{v}</b>{k}</span>)}
          </div>
          {D.byBranch.map(([k, v]) => <Bar key={k} label={k} value={v} max={Math.max(1, ...D.byBranch.map((x) => x[1]))} />)}
        </Sec>
      </div>
    </div>
  );
}
