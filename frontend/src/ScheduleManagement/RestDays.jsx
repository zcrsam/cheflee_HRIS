import React, { useState } from "react";
import * as L from "lucide-react";
import { Modal } from "../EmployeeManagement/Common.jsx";
import { DAYS } from "./ScheduleCommon.jsx";
import { REST_SEED } from "./scheduleSeed.js";

/* One name per line. Names are "Last, First" so commas must NOT split them. */
const parseNames = (text) =>
  String(text || "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

/* Schedule Management → Rest Days
   The weekly day-off board: who is off on each day of the week (the "CLM Employee's Day Off" sheet).
   Dated day-offs for Commissary / LKG / FOH / Kitchen are in Work Schedules (the "Day Off" columns).
   Saved in data["sched:restdays"] = { Monday: [names], ... } (falls back to scheduleSeed.js until edited). */
const KEY = "sched:restdays";
const ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const CSS = `
.rd-week{
  display:grid;
  grid-template-columns:repeat(auto-fill,minmax(200px,1fr));
  gap:14px;
  align-items:start;
}
.rd-col{
  min-width:0;
  padding:14px;
  border-radius:16px;
  box-sizing:border-box;
}
.rd-col.today{
  border:2px solid #c0a14e;
  box-shadow:0 0 0 3px rgba(192,161,78,.15);
}
.rd-head{
  display:flex;
  flex-direction:column;
  gap:8px;
  margin-bottom:12px;
}
.rd-top{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:8px;
  min-width:0;
}
.rd-top h3{
  margin:0;
  font-size:16px;
  font-weight:700;
  min-width:0;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
.rd-edit{
  flex:0 0 auto;
  width:28px;
  height:28px;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  padding:0;
  border-radius:8px;
  border:1px solid transparent;
  background:transparent;
  color:inherit;
  cursor:pointer;
  opacity:.7;
  transition:background .15s, opacity .15s;
}
.rd-edit:hover{ background:rgba(127,127,127,.15); opacity:1; }
.rd-meta{
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:6px;
}
.rd-n{
  min-width:24px;
  padding:2px 9px;
  border-radius:999px;
  font-size:12px;
  font-weight:600;
  text-align:center;
  background:rgba(127,127,127,.15);
}
.rd-tag{
  padding:2px 10px;
  border-radius:999px;
  font-size:11px;
  font-weight:700;
  letter-spacing:.02em;
  background:#c0a14e;
  color:#fff;
}
.rd-chips{
  display:flex;
  flex-direction:column;
  gap:6px;
}
.rd-chip{
  display:block;
  padding:7px 12px;
  border-radius:10px;
  font-size:14px;
  line-height:1.3;
  background:rgba(127,127,127,.12);
  overflow-wrap:break-word;
}
.rd-none{
  margin:0;
  font-size:14px;
  opacity:.55;
}
.rd-now{
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:8px;
  padding:14px 18px;
  margin-bottom:16px;
}
.rd-now b{ margin-right:4px; }
`;

export default function RestDays({ data, setData, can, log, notify }) {
  const board = data[KEY] || REST_SEED;
  const todayName = DAYS[new Date().getDay()];
  const [edit, setEdit] = useState(null); // { day, text }
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const offToday = board[todayName] || [];
  const total = ORDER.reduce((a, d) => a + (board[d] || []).length, 0);
  // employee -> days off, for the search results
  const hits = {};
  if (query) ORDER.forEach((d) => (board[d] || []).forEach((n) => { if (n.toLowerCase().includes(query)) (hits[n] = hits[n] || []).push(d); }));
  const hitList = Object.entries(hits);

  const save = (e) => {
    e.preventDefault();
    setData((d) => ({ ...d, [KEY]: { ...REST_SEED, ...(d[KEY] || {}), [edit.day]: parseNames(edit.text) } }));
    log(`Rest days updated: ${edit.day}`); notify("Rest days saved"); setEdit(null);
  };

  return (<>
    <style>{CSS}</style>

    <div className="bar-t">
      <span className="muted">{total} day-offs across the week</span>
      <div className="search"><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    </div>

    {query && <div className="card rd-now">
      <b>Day-offs matching “{q.trim()}”</b>
      {hitList.length
        ? hitList.map(([n, ds]) => <span key={n} className="rd-chip" style={{ display: "inline-block" }}>{n} · {ds.join(", ")}</span>)
        : <span className="muted">No matches</span>}
    </div>}

    <div className="card rd-now">
      <b>Off today · {todayName}</b>
      {offToday.length
        ? offToday.map((n, i) => <span key={n + i} className="rd-chip" style={{ display: "inline-block" }}>{n}</span>)
        : <span className="muted">No one</span>}
    </div>

    <div className="rd-week">
      {ORDER.map((day) => {
        const all = board[day] || [];
        const list = query ? all.filter((n) => n.toLowerCase().includes(query)) : all;
        const isToday = day === todayName;
        return (
          <section key={day} className={`card rd-col ${isToday ? "today" : ""}`}>
            <header className="rd-head">
              <div className="rd-top">
                <h3>{day}</h3>
                {can("edit") && (
                  <button type="button" className="rd-edit" title={`Edit ${day}`} aria-label={`Edit ${day}`}
                    onClick={() => setEdit({ day, text: all.join("\n") })}>
                    <L.Pencil size={14} />
                  </button>
                )}
              </div>
              <div className="rd-meta">
                <span className="rd-n">{list.length}{query && list.length !== all.length ? `/${all.length}` : ""}</span>
                {isToday && <span className="rd-tag">Today</span>}
              </div>
            </header>
            {list.length
              ? <div className="rd-chips">{list.map((n, i) => <span key={n + i} className="rd-chip">{n}</span>)}</div>
              : <p className="rd-none">{query ? "No match" : "None"}</p>}
          </section>);
      })}
    </div>

    <p className="muted sch-note" style={{ marginTop: 12 }}>Dated day-offs (Commissary, LKG, FOH, Kitchen) are in Work Schedules, in the Day Off columns.</p>

    {edit && <Modal title={`${edit.day} day-offs`} close={() => setEdit(null)}><form className="form" onSubmit={save}>
      <label>Employees off on {edit.day} (one per line)<textarea rows={8} value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} /></label>
      <button className="btn">Save</button></form></Modal>}
  </>);
}