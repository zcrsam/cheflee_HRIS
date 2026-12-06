import React, { useState } from "react";
import * as L from "lucide-react";
import { Modal } from "../EmployeeManagement/Common.jsx";
import { DAYS, names } from "./ScheduleCommon.jsx";
import { REST_SEED } from "./scheduleSeed.js";

/* Schedule Management → Rest Days
   The weekly day-off board: who is off on each day of the week (the "CLM Employee's Day Off" sheet).
   Dated day-offs for Commissary / LKG / FOH / Kitchen are in Work Schedules (the "Day Off" columns).
   Saved in data["sched:restdays"] = { Monday: [names], ... } (falls back to scheduleSeed.js until edited). */
const KEY = "sched:restdays";
const ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function RestDays({ data, setData, can, log, notify }) {
  const board = data[KEY] || REST_SEED;
  const todayName = DAYS[new Date().getDay()];
  const [edit, setEdit] = useState(null); // { day, text }
  const offToday = board[todayName] || [];
  const total = ORDER.reduce((a, d) => a + (board[d] || []).length, 0);

  const save = (e) => {
    e.preventDefault();
    setData((d) => ({ ...d, [KEY]: { ...REST_SEED, ...(d[KEY] || {}), [edit.day]: names(edit.text) } }));
    log(`Rest days updated: ${edit.day}`); notify("Rest days saved"); setEdit(null);
  };

  return (<>
    <div className="bar-t">
      <span className="muted">{total} day-offs across the week</span>
    </div>

    <div className="card sch-now">
      <b>Off today · {todayName}</b>
      {offToday.length ? offToday.map((n, i) => <span key={n + i} className="sch-chip">{n}</span>) : <span className="muted">No one</span>}
    </div>

    <div className="sch-week">
      {ORDER.map((day) => {
        const list = board[day] || [];
        return (
          <section key={day} className={`card sch-c ${day === todayName ? "today" : ""}`}>
            <header>
              <h3>{day}</h3>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                {day === todayName && <span className="sch-tag">Today</span>}
                <span className="sch-n">{list.length}</span>
                {can("edit") && <button className="icon" title={`Edit ${day}`} onClick={() => setEdit({ day, text: list.join("\n") })}><L.Pencil size={13} /></button>}
              </span>
            </header>
            {list.length ? <div className="sch-chips">{list.map((n, i) => <span key={n + i} className="sch-chip">{n}</span>)}</div> : <p className="sch-none">None</p>}
          </section>);
      })}
    </div>
    <p className="muted sch-note" style={{ marginTop: 12 }}>Dated day-offs (Commissary, LKG, FOH, Kitchen) are in Work Schedules, in the Day Off columns.</p>

    {edit && <Modal title={`${edit.day} day-offs`} close={() => setEdit(null)}><form className="form" onSubmit={save}>
      <label>Employees off on {edit.day} (one per line)<textarea rows={8} value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} /></label>
      <button className="btn">Save</button></form></Modal>}
  </>);
}