import React, { useState, useEffect } from "react";
import * as L from "lucide-react";
import { pickExtra } from "../hris-extras.jsx";
import { EK, DEPTS, Modal } from "./Common.jsx";
import { apiBirthdays, fromApiBirthday, toApiBirthday } from "../api.js";

/* Employee Management → Birthdays — backed by the Laravel API (/api/birthdays).
   Month + day only (no birth year). Department/position are looked up from the Employee Directory by name. */
const Existing = pickExtra("employee-records", "birthdays");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
// days until the next occurrence of month/day (null when day is unknown)
const daysUntil = (m, d) => {
  if (!d) return null;
  const t = today(), n = new Date(t.getFullYear(), m - 1, d);
  if (n < t) n.setFullYear(n.getFullYear() + 1);
  return Math.round((n - t) / 864e5);
};

function BirthdayList({ data, can, log, notify }) {
  const rows = data[EK] || [];
  const [list, setList] = useState(null), [err, setErr] = useState("");
  const [q, setQ] = useState(""), [month, setMonth] = useState(""), [dept, setDept] = useState("");
  const [edit, setEdit] = useState(null), [del, setDel] = useState(null), [busy, setBusy] = useState(false);

  const refresh = () => apiBirthdays.list()
    .then((l) => { const rs = l.map(fromApiBirthday); setList(rs); setErr(""); })
    .catch((e) => setErr(e.message));
  useEffect(() => { refresh(); }, []);

  const empOf = (name) => rows.find((e) => e.title.trim().toLowerCase() === String(name).trim().toLowerCase());
  const people = (list || []).map((b) => ({ b, emp: empOf(b.name), days: daysUntil(+b.month, b.day ? +b.day : null) }));
  let view = people.filter((p) => (!month || +p.b.month === +month) && (!dept || p.emp?.dept === dept) && p.b.name.toLowerCase().includes(q.toLowerCase()));
  view.sort((a, b2) => (a.days ?? 9999) - (b2.days ?? 9999) || +a.b.month - +b2.b.month || (a.b.day || 0) - (b2.b.day || 0) || a.b.name.localeCompare(b2.b.name));

  const submit = async (e) => {
    e.preventDefault(); const b = edit;
    if (!String(b.name || "").trim()) return notify("Name is required.", true);
    if (!b.month) return notify("Pick a month.", true);
    setBusy(true);
    try {
      if (b.id) await apiBirthdays.update(b.id, toApiBirthday(b)); else await apiBirthdays.create(toApiBirthday(b));
      log(`Birthday ${b.id ? "updated" : "added"}: ${b.name}`); notify("Birthday saved"); setEdit(null); await refresh();
    } catch (er) { notify("Save failed: " + er.message, true); }
    setBusy(false);
  };
  const doDelete = async () => {
    setBusy(true);
    try { await apiBirthdays.remove(del.id); log(`Birthday deleted: ${del.name}`); notify("Birthday deleted"); setDel(null); await refresh(); }
    catch (er) { notify("Delete failed: " + er.message, true); }
    setBusy(false);
  };

  if (list === null && !err) return <div className="card"><p className="muted pad">Loading birthdays…</p></div>;
  if (err) return <div className="card empty"><L.AlertCircle size={28} /><h3>Couldn't reach the server</h3><p>{err}</p><button className="btn" onClick={refresh}>Retry</button></div>;

  return (<>
    <div className="bar-t">
      <div className="search"><L.Search size={15} /><input placeholder="Search name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="grow" />
      <select value={month} onChange={(e) => setMonth(e.target.value)}><option value="">All months</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>
      <select value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select>
      {can("create") && <button className="btn" onClick={() => setEdit({ name: "", month: new Date().getMonth() + 1, day: "" })}><L.Plus size={15} /> Add birthday</button>}
    </div>
    <div className="card tbl"><table><thead><tr><th>Name</th><th>Department</th><th>Position</th><th>Birthday</th><th>When</th><th /></tr></thead><tbody>
      {view.map(({ b, emp, days }) => <tr key={b.id}>
        <td>{b.name}</td><td className="muted">{emp?.dept || "—"}</td><td className="muted">{emp?.owner || "—"}</td>
        <td>{MONTHS[+b.month - 1]}{b.day ? ` ${b.day}` : ""}</td>
        <td>{days === null ? <span className="muted">—</span> : days === 0 ? <span className="badge Approved">Today</span> : days <= 7 ? <span className="badge Pending">In {days} day{days === 1 ? "" : "s"}</span> : <span className="muted">In {days} days</span>}</td>
        <td className="act">{can("edit") && <button className="icon" title="Edit" onClick={() => setEdit(b)}><L.Pencil size={15} /></button>}
          {can("delete") && <button className="icon" title="Delete" onClick={() => setDel(b)}><L.Trash2 size={15} /></button>}</td></tr>)}
      {!view.length && <tr><td colSpan={6} className="muted pad">No birthdays match.</td></tr>}
    </tbody></table></div>
    <p className="muted">Birthdays are stored in the database. Department and position come from the Employee Directory when the name matches an employee record.</p>

    {edit && <Modal title={edit.id ? "Edit birthday" : "Add birthday"} close={() => setEdit(null)}><form className="form" onSubmit={submit}>
      <label>Name<input list="emp-names" value={edit.name} placeholder="Employee name" onChange={(e) => setEdit({ ...edit, name: e.target.value })} required />
        <datalist id="emp-names">{rows.map((e) => <option key={e.id} value={e.title} />)}</datalist></label>
      <label>Month<select value={edit.month} onChange={(e) => setEdit({ ...edit, month: e.target.value })}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
      <label>Day (optional)<input type="number" min="1" max="31" value={edit.day ?? ""} placeholder="e.g. 17" onChange={(e) => setEdit({ ...edit, day: e.target.value === "" ? "" : +e.target.value })} /></label>
      <button className="btn" disabled={busy}>Save birthday</button></form></Modal>}
    {del && <Modal title="Delete birthday?" close={() => setDel(null)}><p>"{del.name}" ({MONTHS[+del.month - 1]}{del.day ? ` ${del.day}` : ""}) will be permanently removed.</p><div className="row"><button className="btn ghost" onClick={() => setDel(null)}>Cancel</button><button className="btn" disabled={busy} onClick={doDelete}>Delete</button></div></Modal>}
  </>);
}

export default function Birthdays(props) {
  return Existing ? <Existing {...props} sub="birthdays" /> : <BirthdayList {...props} />;
}
