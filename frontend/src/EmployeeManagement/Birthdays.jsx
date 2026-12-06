import React, { useState, useEffect } from "react";
import * as L from "lucide-react";
import { pickExtra } from "../hris-extras.jsx";
import { EK, DEPTS, Modal } from "./Common.jsx";
import { apiBirthdays, fromApiBirthday, toApiBirthday } from "../api.js";

/* Employee Management → Birthdays — backed by the Laravel API (/api/birthdays).
   Month + day only (no birth year). Department/position are looked up from the Employee Directory by name.
   Two views: "Calendar" (birthday poster, 12 month cards) and "List" (the original table). */
const Existing = pickExtra("employee-records", "birthdays");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const TAB = ["#EDC25B", "#A8CF4B", "#7FD3C8", "#E8606A"]; // yellow, green, teal, coral — repeats every 4 months like the poster
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
// days until the next occurrence of month/day (null when day is unknown)
const daysUntil = (m, d) => {
  if (!d) return null;
  const t = today(), n = new Date(t.getFullYear(), m - 1, d);
  if (n < t) n.setFullYear(n.getFullYear() + 1);
  return Math.round((n - t) / 864e5);
};
const whenText = (d) => d === 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`;

const BD_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Nunito:wght@500;700&display=swap');
/* The poster fills the screen: its height is the viewport minus the top bar + toolbar (--bd-off), so the page never scrolls.
   If the page still scrolls a little on your layout, raise --bd-off (e.g. 160px); if there is a gap at the bottom, lower it. */
.bd-wrap{--bd-off:144px;container-type:inline-size;container-name:bd;width:100%;height:calc(100vh - var(--bd-off));height:calc(100dvh - var(--bd-off));min-height:420px}
.bd-poster{--ink:#3d2f26;position:relative;overflow:hidden;display:flex;flex-direction:column;width:100%;height:100%;padding:12px 24px 18px;border-radius:18px;color:var(--ink);font-family:'Nunito',system-ui,sans-serif;
  background:#FCE9D8;
  background-image:radial-gradient(circle at 12% 18%,#F4A9A0 0 3px,transparent 4px),radial-gradient(circle at 88% 12%,#F6D065 0 3px,transparent 4px),radial-gradient(circle at 6% 52%,#8ED8CC 0 3px,transparent 4px),radial-gradient(circle at 94% 46%,#B7D96A 0 3px,transparent 4px),radial-gradient(circle at 10% 86%,#F6D065 0 3px,transparent 4px),radial-gradient(circle at 90% 90%,#F4A9A0 0 3px,transparent 4px)}
.bd-poster *{box-sizing:border-box}

/* balloons on the edges (decoration only) */
.bd-bl{position:absolute;width:var(--s);height:calc(var(--s)*1.18);border-radius:50% 50% 48% 48%;background:var(--c);opacity:.92;pointer-events:none;z-index:0}
.bd-bl::before{content:"";position:absolute;left:22%;top:16%;width:22%;height:22%;border-radius:50%;background:rgba(255,255,255,.45)}
.bd-bl::after{content:"";position:absolute;left:50%;top:100%;width:1.5px;height:38px;background:rgba(61,47,38,.25);transform:rotate(var(--r,6deg));transform-origin:top}

/* compact title + ribbon */
.bd-hero{position:relative;z-index:1;flex:none;text-align:center;margin-bottom:16px}
.bd-hap{font:600 14px/1 'Fredoka',sans-serif;letter-spacing:.18em;color:#4FB5A5;margin:0 0 4px}
.bd-rib{position:relative;display:inline-block;padding:6px 46px;background:#7FD3C8;color:#fff;font:600 clamp(22px,3.2cqi,34px)/1 'Fredoka',sans-serif;letter-spacing:.12em;border-radius:6px;text-shadow:0 2px 0 rgba(0,0,0,.08)}
.bd-rib::before,.bd-rib::after{content:"";position:absolute;top:8px;width:28px;height:100%;background:#5FBFB1;z-index:-1}
.bd-rib::before{left:-18px;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,28% 50%)}
.bd-rib::after{right:-18px;clip-path:polygon(0 0,100% 0,72% 50%,100% 100%,0 100%)}
.bd-line{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px 12px;margin-top:10px}
.bd-sub{margin:0;font:600 11px/1 'Fredoka',sans-serif;letter-spacing:.18em;color:#4FB5A5}
.bd-next{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;background:#fff9;font-size:11.5px;font-weight:700}

/* month cards: the grid takes all the remaining height and splits it evenly */
.bd-grid{position:relative;z-index:1;flex:1;min-height:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));gap:22px 18px}
.bd-m{position:relative;display:flex;flex-direction:column;min-height:0;padding:19px 8px 8px;background:#FFFCF7;border-radius:10px;box-shadow:0 3px 10px rgba(120,80,40,.10)}
.bd-m.now{outline:2.5px solid var(--c);outline-offset:2px}
.bd-tab{position:absolute;left:50%;top:-10px;transform:translateX(-50%);min-width:62%;padding:3px 12px;border-radius:4px;background:var(--c);color:var(--ink);font:700 10.5px/1.2 'Nunito',sans-serif;letter-spacing:.1em;text-transform:uppercase;text-align:center;box-shadow:0 2px 4px rgba(0,0,0,.08)}
.bd-ul{flex:1;min-height:0;list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(61,47,38,.25) transparent}
.bd-it{flex:none;display:flex;align-items:center;gap:7px;padding:2px 4px;border-radius:8px;font-size:12.5px}
.bd-it:hover{background:rgba(237,194,91,.16)}
.bd-it.today{background:rgba(232,96,106,.12)}
.bd-d{flex:none;width:22px;height:22px;display:grid;place-items:center;border-radius:50%;background:var(--c);font:700 11px/1 'Nunito',sans-serif}
.bd-n{flex:1;min-width:0}
.bd-n b{display:block;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bd-n small{display:none;font-size:10.5px;opacity:.65;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bd-x{flex:none;display:flex;gap:2px;opacity:.35;transition:opacity .15s}
.bd-it:hover .bd-x,.bd-it:focus-within .bd-x{opacity:1}
.bd-x button{display:grid;place-items:center;width:20px;height:20px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--ink);cursor:pointer}
.bd-x button:hover{background:rgba(61,47,38,.1)}
.bd-none{margin:auto 0;text-align:center;font-size:12px;opacity:.35}

/* toolbar bits */
.bd-seg{display:inline-flex;border:1px solid var(--bd,#ddd);border-radius:10px;overflow:hidden}
.bd-seg button{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:12.5px;padding:6px 12px;border:0;background:transparent;color:inherit;cursor:pointer}
.bd-seg button.on{background:#C9A24A;color:#111;font-weight:600}

/* columns follow the width of the page area; the rows always share the full height (3x4, 4x3, 6x2) */
@container bd (max-width:999px){.bd-grid{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(4,minmax(0,1fr))}}
@container bd (max-width:700px){.bd-grid{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(6,minmax(0,1fr));gap:20px 12px}.bd-poster{padding:10px 14px 14px}.bd-bl{display:none}}
/* phone in portrait: 12 readable cards cannot fit one screen, so this is the one size that scrolls */
@container bd (max-width:480px){
  .bd-wrap{height:auto;min-height:0}
  .bd-poster{height:auto;padding:18px 14px 22px;border-radius:14px}
  .bd-grid{flex:none;grid-template-columns:minmax(0,1fr);grid-template-rows:none;gap:24px}
  .bd-m{min-height:80px}
  .bd-ul{overflow:visible}
  .bd-n small{display:block}
  .bd-rib{padding:6px 34px}
  .bd-x{opacity:1}
}
@media (prefers-reduced-motion:reduce){.bd-x{transition:none}}
`;

const BALLOONS = [ // t = % from the top
  { c: "#F08A92", s: 48, l: -12, t: 6, r: -8 }, { c: "#F6D065", s: 54, l: -16, t: 28, r: 8 }, { c: "#8ED8CC", s: 46, l: -10, t: 55, r: -6 },
  { c: "#F4A9A0", s: 40, l: -6, t: 80, r: 6 }, { c: "#B7D96A", s: 52, r2: -14, t: 10, r: 8 }, { c: "#F08A92", s: 42, r2: -8, t: 38, r: -8 },
  { c: "#8ED8CC", s: 52, r2: -16, t: 62, r: 6 }, { c: "#F6D065", s: 44, r2: -8, t: 84, r: -6 },
];

function BirthdayList({ data, can, log, notify }) {
  const rows = data[EK] || [];
  const [list, setList] = useState(null), [err, setErr] = useState("");
  const [q, setQ] = useState(""), [month, setMonth] = useState(""), [dept, setDept] = useState("");
  const [mode, setMode] = useState("calendar");
  const [edit, setEdit] = useState(null), [del, setDel] = useState(null), [busy, setBusy] = useState(false);

  const refresh = () => apiBirthdays.list()
    .then((l) => { const rs = l.map(fromApiBirthday); setList(rs); setErr(""); })
    .catch((e) => setErr(e.message));
  useEffect(() => { refresh(); }, []);

  const empOf = (name) => rows.find((e) => e.title.trim().toLowerCase() === String(name).trim().toLowerCase());
  const people = (list || []).map((b) => ({ b, emp: empOf(b.name), days: daysUntil(+b.month, b.day ? +b.day : null) }));
  const match = (p) => (!dept || p.emp?.dept === dept) && p.b.name.toLowerCase().includes(q.toLowerCase());
  let view = people.filter((p) => (!month || +p.b.month === +month) && match(p));
  view.sort((a, b2) => (a.days ?? 9999) - (b2.days ?? 9999) || +a.b.month - +b2.b.month || (a.b.day || 0) - (b2.b.day || 0) || a.b.name.localeCompare(b2.b.name));

  const byMonth = MONTHS.map((_, i) => people.filter((p) => +p.b.month === i + 1 && match(p)).sort((a, b2) => (a.b.day || 99) - (b2.b.day || 99) || a.b.name.localeCompare(b2.b.name)));
  const nextUp = people.filter((p) => p.days !== null).sort((a, b2) => a.days - b2.days)[0];
  const curMonth = new Date().getMonth();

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
    <style>{BD_CSS}</style>
    <div className="bar-t">
      <div className="bd-seg" role="group" aria-label="View">
        <button className={mode === "calendar" ? "on" : ""} onClick={() => setMode("calendar")}><L.CalendarDays size={14} /> Calendar</button>
        <button className={mode === "list" ? "on" : ""} onClick={() => setMode("list")}><L.List size={14} /> List</button>
      </div>
      <div className="search"><L.Search size={15} /><input placeholder="Search name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="grow" />
      {mode === "list" && <select value={month} onChange={(e) => setMonth(e.target.value)}><option value="">All months</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>}
      <select value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select>
      {can("create") && <button className="btn" onClick={() => setEdit({ name: "", month: new Date().getMonth() + 1, day: "" })}><L.Plus size={15} /> Add birthday</button>}
    </div>

    {mode === "calendar" ? (
      <div className="bd-wrap"><div className="bd-poster">
        {BALLOONS.map((b, i) => <span key={i} className="bd-bl" style={{ "--c": b.c, "--s": b.s + "px", "--r": b.r + "deg", top: b.t + "%", ...(b.r2 !== undefined ? { right: b.r2 } : { left: b.l }) }} />)}
        <div className="bd-hero">
          <p className="bd-hap">HAPPY</p>
          <div className="bd-rib">BIRTHDAY</div>
          <div className="bd-line">
            <p className="bd-sub">TO EVERYONE!</p>
            {nextUp && <div className="bd-next"><L.Cake size={13} /> Next: {nextUp.b.name} · {whenText(nextUp.days)}</div>}
          </div>
        </div>
        <div className="bd-grid">
          {MONTHS.map((m, i) => (
            <section key={m} className={`bd-m ${i === curMonth ? "now" : ""}`} style={{ "--c": TAB[i % 4] }}>
              <div className="bd-tab">{m}</div>
              {byMonth[i].length ? (
                <ul className="bd-ul">{byMonth[i].map(({ b, emp, days }) => (
                  <li key={b.id} className={`bd-it ${days === 0 ? "today" : ""}`}>
                    <span className="bd-d">{b.day || "–"}</span>
                    <span className="bd-n"><b title={b.name + (emp?.owner ? " · " + emp.owner : "")}>{b.name}</b>{(emp?.owner || emp?.dept) && <small>{emp.owner || emp.dept}</small>}</span>
                    {days === 0 && <L.Cake size={14} aria-label="Birthday today" />}
                    <span className="bd-x">
                      {can("edit") && <button title="Edit" onClick={() => setEdit(b)}><L.Pencil size={13} /></button>}
                      {can("delete") && <button title="Delete" onClick={() => setDel(b)}><L.Trash2 size={13} /></button>}
                    </span>
                  </li>))}
                </ul>
              ) : <p className="bd-none">—</p>}
            </section>))}
        </div>
      </div></div>
    ) : (
      <div className="card tbl"><table><thead><tr><th>Name</th><th>Department</th><th>Position</th><th>Birthday</th><th>When</th><th /></tr></thead><tbody>
        {view.map(({ b, emp, days }) => <tr key={b.id}>
          <td>{b.name}</td><td className="muted">{emp?.dept || "—"}</td><td className="muted">{emp?.owner || "—"}</td>
          <td>{MONTHS[+b.month - 1]}{b.day ? ` ${b.day}` : ""}</td>
          <td>{days === null ? <span className="muted">—</span> : days === 0 ? <span className="badge Approved">Today</span> : days <= 7 ? <span className="badge Pending">In {days} day{days === 1 ? "" : "s"}</span> : <span className="muted">In {days} days</span>}</td>
          <td className="act">{can("edit") && <button className="icon" title="Edit" onClick={() => setEdit(b)}><L.Pencil size={15} /></button>}
            {can("delete") && <button className="icon" title="Delete" onClick={() => setDel(b)}><L.Trash2 size={15} /></button>}</td></tr>)}
        {!view.length && <tr><td colSpan={6} className="muted pad">No birthdays match.</td></tr>}
      </tbody></table></div>
    )}
    {mode === "list" && <p className="muted">Birthdays are stored in the database. Department and position come from the Employee Directory when the name matches an employee record.</p>}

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