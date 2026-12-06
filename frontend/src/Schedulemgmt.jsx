import React, { useState, useMemo } from "react";
import * as L from "lucide-react";
import { BIO_DEFAULTS, schedFor } from "./biometric.js";
import { SchedFields, DAYS, schedText } from "./Attendance.jsx";
import { apiEmployees } from "./api.js";

/* Schedule Management: the one place that defines work schedules, who follows which, rest days and holidays.
   It writes the SAME data Attendance and Payroll read, so everything stays in sync:
     company default schedule  -> data["bio:config"]            (in1, out1, in2, out2, split)
     schedule templates        -> data["bio:templates"]         { id, name, in1, out1, in2, out2, split }
     one person's schedule     -> employee.sched                { in1.., split, rest: [0-6], tpl? }
     holidays                  -> data["bio:holidays"]          { id, date, name, type: Regular | Special | Company }
   Editing a template updates everyone assigned to it. Swap these keys for API calls when the backend is ready. */

const EK = "employee-management:employee-directory";
const TPL = "bio:templates", HOL = "bio:holidays";
const TIMES = ["in1", "out1", "in2", "out2", "split"];
const Modal = ({ title, close, children }) => <div className="scrim" onClick={close}><div className="modal card" onClick={(e) => e.stopPropagation()}><div className="mh"><h3>{title}</h3><button className="icon" onClick={close}><L.X size={16} /></button></div>{children}</div></div>;
const pick = (s) => Object.fromEntries(TIMES.map((k) => [k, s[k]]));
/** keep employee.sched only when it still holds something (times or rest days) */
const clean = (x, s) => { const { sched: _o, ...r } = x; return s && (s.in1 || (s.rest && s.rest.length)) ? { ...r, sched: s } : r; };
const upd = (data, setData, ids, fn) => {
  setData((d) => ({ ...d, [EK]: (d[EK] || []).map((x) => (ids.includes(x.id) ? fn(x) : x)) }));
  // persist the schedule change to the employees API as well
  (data[EK] || []).filter((x) => ids.includes(x.id)).forEach((x) => apiEmployees.update(x.id, { sched: fn(x).sched ?? null }).catch(() => {}));
};
const useCfg = (data) => { const raw = data["bio:config"]; return useMemo(() => ({ ...BIO_DEFAULTS, ...(raw || {}) }), [raw]); };
const people = (data) => (data[EK] || []).filter((e) => e.status !== "Separated");

export default function ScheduleMgmt(p) {
  const sub = p.sub || "work-schedules";
  return sub === "shift-assignment" ? <Assign {...p} /> : sub === "rest-days" ? <Rest {...p} /> : sub === "holiday-management" ? <Holidays {...p} /> : <Templates {...p} />;
}

/* ---------- Work Schedules ---------- */
function Templates({ data, setData, can, log, notify }) {
  const cfg = useCfg(data), tpls = data[TPL] || [], emps = people(data), edit = can("edit");
  const [ed, setEd] = useState(null), [del, setDel] = useState(null);
  const using = (id) => emps.filter((e) => e.sched?.tpl === id).length;
  const onDefault = emps.filter((e) => !e.sched?.in1).length;
  const saveTpl = (e) => {
    e.preventDefault(); const t = ed.t;
    if (ed.def) { setData((d) => ({ ...d, "bio:config": { ...BIO_DEFAULTS, ...(d["bio:config"] || {}), ...pick(t) } })); log("Company default schedule changed"); notify("Default schedule saved"); return setEd(null); }
    if (!String(t.name || "").trim()) return notify("Give the schedule a name.", true);
    const id = t.id || "t" + Date.now(), rec = { id, name: t.name.trim(), ...pick(t) };
    setData((d) => ({
      ...d, [TPL]: t.id ? (d[TPL] || []).map((x) => (x.id === id ? rec : x)) : [...(d[TPL] || []), rec],
      [EK]: (d[EK] || []).map((x) => (x.sched?.tpl === id ? { ...x, sched: { ...x.sched, ...pick(rec) } } : x)), // push the change to everyone on this template
    }));
    log(`Work schedule "${rec.name}" saved`); notify(t.id ? "Schedule updated for everyone assigned" : "Schedule added"); setEd(null);
  };
  const remove = () => {
    setData((d) => ({ ...d, [TPL]: (d[TPL] || []).filter((x) => x.id !== del.id), [EK]: (d[EK] || []).map((x) => (x.sched?.tpl === del.id ? { ...x, sched: { ...x.sched, tpl: undefined } } : x)) }));
    log(`Work schedule "${del.name}" deleted`); notify("Schedule deleted. Assigned employees keep their current times."); setDel(null);
  };
  return (<>
    <p className="muted">Define the shifts your restaurant uses, then assign them in Shift Assignment. Attendance (late, undertime, overtime) and Payroll use these times automatically.</p>
    <div className="bar-t"><div className="grow" />{can("create") && <button className="btn" onClick={() => setEd({ t: { name: "", in1: "08:00", out1: "12:00", in2: "13:00", out2: "17:00", split: true } })}><L.Plus size={15} /> Add schedule</button>}</div>
    <div className="card tbl"><table><thead><tr><th>Schedule</th><th>Times</th><th>Employees</th><th /></tr></thead><tbody>
      <tr><td><b>Company default</b> <span className="badge Inactive">Default</span></td><td>{schedText(cfg)}</td><td>{onDefault}</td>
        <td className="act">{edit && <button className="icon" title="Edit" onClick={() => setEd({ def: true, t: cfg })}><L.Pencil size={15} /></button>}</td></tr>
      {tpls.map((t) => <tr key={t.id}><td>{t.name}</td><td>{schedText(t)}</td><td>{using(t.id)}</td>
        <td className="act">{edit && <button className="icon" title="Edit" onClick={() => setEd({ t })}><L.Pencil size={15} /></button>}{can("delete") && <button className="icon" title="Delete" onClick={() => setDel(t)}><L.Trash2 size={15} /></button>}</td></tr>)}
    </tbody></table></div>
    {ed && <Modal title={ed.def ? "Company default schedule" : ed.t.id ? "Edit schedule" : "Add schedule"} close={() => setEd(null)}><form className="form" onSubmit={saveTpl}>
      {!ed.def && <label>Name<input value={ed.t.name} placeholder="e.g. Kitchen opening" onChange={(e) => setEd({ ...ed, t: { ...ed.t, name: e.target.value } })} /></label>}
      <SchedFields noRest s={ed.t} onChange={(patch) => setEd({ ...ed, t: { ...ed.t, ...patch } })} />
      {!ed.def && ed.t.id && using(ed.t.id) > 0 && <p className="att-note">This also changes the schedule of the {using(ed.t.id)} employee(s) assigned to it.</p>}
      <button className="btn">Save schedule</button></form></Modal>}
    {del && <Modal title="Delete schedule?" close={() => setDel(null)}><p>"{del.name}" will be removed. The {using(del.id)} employee(s) using it keep their current times.</p><div className="row"><button className="btn ghost" onClick={() => setDel(null)}>Cancel</button><button className="btn" onClick={remove}>Delete</button></div></Modal>}
  </>);
}

/* ---------- Shift Assignment ---------- */
function Assign({ data, setData, can, log, notify }) {
  const cfg = useCfg(data), tpls = data[TPL] || [], emps = people(data), edit = can("edit");
  const [q, setQ] = useState(""), [dept, setDept] = useState(""), [bulk, setBulk] = useState("");
  const depts = [...new Set(emps.map((e) => e.dept).filter(Boolean))];
  const list = emps.filter((e) => (!dept || e.dept === dept) && e.title.toLowerCase().includes(q.toLowerCase()));
  const cur = (e) => e.sched?.tpl && tpls.some((t) => t.id === e.sched.tpl) ? e.sched.tpl : e.sched?.in1 ? "custom" : "";
  const assign = (ids, id) => {
    const t = tpls.find((x) => x.id === id);
    upd(data, setData, ids, (x) => clean(x, t ? { ...x.sched, ...pick(t), tpl: t.id } : { rest: x.sched?.rest || [] }));
    log(`Shift ${t ? `"${t.name}"` : "default"} assigned to ${ids.length} employee(s)`); notify(`Shift assigned to ${ids.length}`);
  };
  return (<>
    <p className="muted">Pick a schedule for each person. Anyone on "Company default" follows the default. A one-off schedule set in Attendance → Schedules shows as "Custom".</p>
    <div className="bar-t">
      <div className="search"><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <select value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
      <div className="grow" />
      {edit && <><select value={bulk} onChange={(e) => setBulk(e.target.value)}><option value="">Company default</option>{tpls.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        <button className="btn" disabled={!list.length} onClick={() => assign(list.map((e) => e.id), bulk)}><L.Users size={15} /> Apply to {list.length} shown</button></>}</div>
    <div className="card tbl"><table><thead><tr><th>Employee</th><th>Department</th><th>Schedule</th><th>Times now</th></tr></thead><tbody>
      {list.map((e) => <tr key={e.id}><td>{e.title}</td><td>{e.dept || "—"}</td>
        <td>{edit ? <select value={cur(e)} onChange={(ev) => ev.target.value !== "custom" && assign([e.id], ev.target.value)}><option value="">Company default</option>{tpls.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}{cur(e) === "custom" && <option value="custom">Custom</option>}</select> : cur(e) === "custom" ? "Custom" : tpls.find((t) => t.id === cur(e))?.name || "Company default"}</td>
        <td>{schedText(schedFor(cfg, e))}</td></tr>)}
      {!list.length && <tr><td colSpan={4} className="muted pad">No employees found.</td></tr>}</tbody></table></div>
  </>);
}

/* ---------- Rest Days ---------- */
function Rest({ data, setData, can, log, notify }) {
  const emps = people(data), edit = can("edit");
  const [q, setQ] = useState(""), [dept, setDept] = useState(""), [days, setDays] = useState([]);
  const depts = [...new Set(emps.map((e) => e.dept).filter(Boolean))];
  const list = emps.filter((e) => (!dept || e.dept === dept) && e.title.toLowerCase().includes(q.toLowerCase()));
  const toggle = (e, d) => { const r = e.sched?.rest || []; upd(data, setData, [e.id], (x) => clean(x, { ...(x.sched || {}), rest: r.includes(d) ? r.filter((n) => n !== d) : [...r, d] })); log(`Rest day ${DAYS[d]} toggled for ${e.title}`); };
  const apply = () => { upd(data, setData, list.map((e) => e.id), (x) => clean(x, { ...(x.sched || {}), rest: [...days] })); log(`Rest days set for ${list.length} employee(s)`); notify(`Rest days set for ${list.length}`); };
  return (<>
    <p className="muted">A day with no punches on a rest day shows as "Rest day" in Attendance instead of "No punch". Rest days are per person.</p>
    {edit && <div className="bar-t"><span className="muted">Set for all shown:</span>
      {DAYS.map((d, i) => <label key={d} className="att-sync"><input type="checkbox" checked={days.includes(i)} onChange={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i])} /> {d}</label>)}
      <button className="btn" disabled={!list.length} onClick={apply}>Apply to {list.length} shown</button></div>}
    <div className="bar-t">
      <div className="search"><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <select value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select></div>
    <div className="card tbl"><table><thead><tr><th>Employee</th><th>Department</th>{DAYS.map((d) => <th key={d}>{d}</th>)}</tr></thead><tbody>
      {list.map((e) => <tr key={e.id}><td>{e.title}</td><td>{e.dept || "—"}</td>{DAYS.map((d, i) => <td key={d}><input type="checkbox" disabled={!edit} checked={(e.sched?.rest || []).includes(i)} onChange={() => toggle(e, i)} /></td>)}</tr>)}
      {!list.length && <tr><td colSpan={9} className="muted pad">No employees found.</td></tr>}</tbody></table></div>
  </>);
}

/* ---------- Holiday Management ---------- */
const HTYPES = [["Regular", "Regular holiday"], ["Special", "Special non-working"], ["Company", "Company holiday"]];
const FIXED = [["01-01", "New Year's Day", "Regular"], ["04-09", "Araw ng Kagitingan", "Regular"], ["05-01", "Labor Day", "Regular"], ["06-12", "Independence Day", "Regular"], ["11-30", "Bonifacio Day", "Regular"], ["12-25", "Christmas Day", "Regular"], ["12-30", "Rizal Day", "Regular"], ["08-21", "Ninoy Aquino Day", "Special"], ["11-01", "All Saints' Day", "Special"], ["12-08", "Feast of the Immaculate Conception", "Special"]];
function Holidays({ data, setData, can, log, notify }) {
  const rows = data[HOL] || [], edit = can("edit");
  const [year, setYear] = useState(String(new Date().getFullYear())), [ed, setEd] = useState(null), [del, setDel] = useState(null);
  const list = rows.filter((h) => !year || h.date.startsWith(year)).sort((a, b) => a.date.localeCompare(b.date));
  const save = (e) => {
    e.preventDefault(); const h = ed;
    if (!h.date || !String(h.name || "").trim()) return notify("Date and name are required.", true);
    if (rows.some((x) => x.date === h.date && x.id !== h.id)) return notify("There is already a holiday on that date.", true);
    const rec = { id: h.id || "h" + Date.now(), date: h.date, name: h.name.trim(), type: h.type };
    setData((d) => ({ ...d, [HOL]: h.id ? (d[HOL] || []).map((x) => (x.id === rec.id ? rec : x)) : [...(d[HOL] || []), rec] }));
    log(`Holiday ${rec.date} ${rec.name} saved`); notify("Holiday saved"); setEd(null);
  };
  const seed = () => {
    const have = new Set(rows.map((h) => h.date)), add = FIXED.map(([md, name, type]) => ({ id: `h${year}${md}`, date: `${year}-${md}`, name, type })).filter((h) => !have.has(h.date));
    setData((d) => ({ ...d, [HOL]: [...(d[HOL] || []), ...add] })); log(`Added ${add.length} fixed-date holidays for ${year}`); notify(`Added ${add.length} holidays`);
  };
  return (<>
    <p className="muted">Holidays show in Attendance (no punch on a holiday is not "absent") and drive holiday pay in Payroll. Rates are set in Payroll Processing → Pay rules.</p>
    <div className="bar-t">
      <label>Year <input type="number" style={{ width: 90 }} value={year} onChange={(e) => setYear(e.target.value)} /></label><div className="grow" />
      {can("create") && <button className="btn ghost" onClick={seed}><L.CalendarPlus size={15} /> Add fixed-date holidays for {year}</button>}
      {can("create") && <button className="btn" onClick={() => setEd({ date: `${year}-01-01`, name: "", type: "Regular" })}><L.Plus size={15} /> Add holiday</button>}</div>
    <div className="card tbl"><table><thead><tr><th>Date</th><th>Day</th><th>Holiday</th><th>Type</th><th /></tr></thead><tbody>
      {list.map((h) => <tr key={h.id}><td>{h.date}</td><td>{DAYS[new Date(h.date + "T00:00").getDay()]}</td><td>{h.name}</td><td><span className={`badge ${h.type === "Regular" ? "Overdue" : h.type === "Special" ? "Pending" : "Inactive"}`}>{HTYPES.find((t) => t[0] === h.type)?.[1]}</span></td>
        <td className="act">{edit && <button className="icon" title="Edit" onClick={() => setEd(h)}><L.Pencil size={15} /></button>}{can("delete") && <button className="icon" title="Delete" onClick={() => setDel(h)}><L.Trash2 size={15} /></button>}</td></tr>)}
      {!list.length && <tr><td colSpan={5} className="muted pad">No holidays for {year}.</td></tr>}</tbody></table></div>
    <p className="muted">The quick-add button only adds holidays that fall on the same date every year. Movable ones (Holy Week, National Heroes Day, Eid) and special days declared by proclamation must be added by hand. Check the official proclamation for the exact type.</p>
    {ed && <Modal title={ed.id ? "Edit holiday" : "Add holiday"} close={() => setEd(null)}><form className="form" onSubmit={save}>
      <label>Date<input type="date" value={ed.date} onChange={(e) => setEd({ ...ed, date: e.target.value })} required /></label>
      <label>Name<input value={ed.name} onChange={(e) => setEd({ ...ed, name: e.target.value })} required /></label>
      <label>Type<select value={ed.type} onChange={(e) => setEd({ ...ed, type: e.target.value })}>{HTYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <button className="btn">Save holiday</button></form></Modal>}
    {del && <Modal title="Delete holiday?" close={() => setDel(null)}><p>"{del.name}" ({del.date}) will be removed.</p><div className="row"><button className="btn ghost" onClick={() => setDel(null)}>Cancel</button><button className="btn" onClick={() => { setData((d) => ({ ...d, [HOL]: (d[HOL] || []).filter((x) => x.id !== del.id) })); log(`Holiday ${del.name} deleted`); notify("Holiday deleted"); setDel(null); }}>Delete</button></div></Modal>}
  </>);
}