import React, { useState } from "react";
import * as L from "lucide-react";
import { pickExtra } from "../hris-extras.jsx";
import { EK, DEPTS } from "./Common.jsx";

/* Employee Management → Birthdays.
   If hris-extras.jsx already provides a birthdays page it is used as-is (so nothing changes);
   otherwise the built-in list below is shown. Birth dates are edited here or in the Employee Directory form. */
const Existing = pickExtra("employee-records", "birthdays");

const nb = (b) => {
  if (!b) return null;
  const d = new Date(b + "T00:00:00"); if (isNaN(d)) return null;
  const n0 = new Date(), t = new Date(n0.getFullYear(), n0.getMonth(), n0.getDate());
  let n = new Date(t.getFullYear(), d.getMonth(), d.getDate()); if (n < t) n = new Date(t.getFullYear() + 1, d.getMonth(), d.getDate());
  return { m: d.getMonth() + 1, d, days: Math.round((n - t) / 864e5), turns: n.getFullYear() - d.getFullYear() };
};
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function BirthdayList({ data, setData, can, log }) {
  const rows = data[EK] || [];
  const [q, setQ] = useState(""), [month, setMonth] = useState(""), [dept, setDept] = useState(""), [tab, setTab] = useState("upcoming");
  const people = rows.map((r) => ({ r, i: nb(r.birth) }));
  const missing = people.filter((p) => !p.i).length;
  let list = tab === "missing" ? people.filter((p) => !p.i) : people.filter((p) => p.i && (tab === "all" || p.i.days <= 30)).sort((a, b) => a.i.days - b.i.days);
  list = list.filter((p) => (!month || p.i?.m === +month) && (!dept || p.r.dept === dept) && p.r.title.toLowerCase().includes(q.toLowerCase()));
  const setBirth = (id, v) => setData({ ...data, [EK]: rows.map((x) => (x.id === id ? { ...x, birth: v } : x)) });
  const tabBtn = (id, label) => <button key={id} className={`btn ${tab === id ? "" : "ghost"}`} onClick={() => setTab(id)}>{label}</button>;
  return (<>
    <div className="bar-t">
      <div className="search"><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {tabBtn("upcoming", "Next 30 days")}{tabBtn("all", "All birthdays")}{tabBtn("missing", `No birth date (${missing})`)}
      <div className="grow" />
      {tab !== "missing" && <select value={month} onChange={(e) => setMonth(e.target.value)}><option value="">All months</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>}
      <select value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select>
    </div>
    <div className="card tbl"><table><thead><tr><th>Name</th><th>Department</th><th>Position</th><th>Birth date</th><th>Turns</th><th>When</th></tr></thead><tbody>
      {list.map(({ r, i }) => <tr key={r.id}>
        <td>{r.title}</td><td className="muted">{r.dept}</td><td className="muted">{r.owner}</td>
        <td><input type="date" value={r.birth || ""} disabled={!can("edit")} onChange={(e) => setBirth(r.id, e.target.value)} onBlur={() => log(`Birth date updated for ${r.title}`)} /></td>
        <td>{i ? i.turns : "—"}</td>
        <td>{i ? (i.days === 0 ? <span className="badge Approved">Today</span> : i.days <= 7 ? <span className="badge Pending">In {i.days} day{i.days === 1 ? "" : "s"}</span> : <span className="muted">In {i.days} days</span>) : "—"}</td></tr>)}
      {!list.length && <tr><td colSpan={6} className="muted pad">{tab === "upcoming" ? "No birthdays in the next 30 days." : tab === "missing" ? "Every employee has a birth date." : "No birthdays match."}</td></tr>}
    </tbody></table></div>
    <p className="muted">Birth dates come from the Employee Directory. Employees with a birthday in the next 7 days also appear in Notifications.</p></>);
}

export default function Birthdays(props) {
  return Existing ? <Existing {...props} sub="birthdays" /> : <BirthdayList {...props} />;
}