import React, { useState, useEffect, useMemo, useRef } from "react";
import * as L from "lucide-react";
import { BIO_DEFAULTS, SCHED_KEYS, adapters, mergePunches, parsePunchFile, dtr, workDate, stamp, ymd, addDays, idk, unknownIds, schedFor, schedSrc } from "./biometric.js";
import { apiEmployees } from "./api.js";

/* Attendance Management — Today / Daily records / Punch logs / Biometric IDs / Schedules / Devices & sync.
   Reads and writes only: data["bio:logs"], data["bio:config"] (company default schedule),
   employee.ref (= scanner user ID) and employee.sched (= that person's own schedule). */

const EK = "employee-management:employee-directory";
const TABS = [["today", "Today"], ["daily", "Daily records"], ["logs", "Punch logs"], ["ids", "Biometric IDs"], ["sched", "Schedules"], ["devices", "Devices & sync"]];
const BC = { Present: "Completed", Late: "Pending", Working: "Active", Incomplete: "Overdue", "No punch": "Overdue", "Not in yet": "Inactive", "On leave": "Approved", "Rest day": "Inactive" };
const STATES = Object.keys(BC);
export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const t12 = (ts) => { if (!ts) return "—"; const h = +ts.slice(11, 13); return `${h % 12 || 12}:${ts.slice(14, 16)} ${h < 12 ? "AM" : "PM"}`; };
const tm = (ts, date) => (ts ? t12(ts) + (ts.slice(0, 10) !== date ? " (+1)" : "") : "—");
const h12 = (s = "") => { const [h, m] = s.split(":"); return `${(+h % 12) || 12}:${m} ${+h < 12 ? "AM" : "PM"}`; };
const dur = (m) => (m ? `${Math.floor(m / 60)}h ${m % 60}m` : "—");
const initials = (n = "") => n.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const q2 = (c) => `"${String(c ?? "").replace(/"/g, '""')}"`;
const download = (name, rows) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map(q2).join(",")).join("\n")], { type: "text/csv" })); a.download = name; a.click(); };
const Modal = ({ title, close, children }) => <div className="scrim" onClick={close}><div className="modal card" onClick={(e) => e.stopPropagation()}><div className="mh"><h3>{title}</h3><button className="icon" onClick={close}><L.X size={16} /></button></div>{children}</div></div>;
const Pager = ({ n, pg, setPg, per }) => { const pages = Math.ceil(n / per) || 1; return <div className="pager"><span className="muted">{n} records</span><button className="icon" disabled={pg === 0} onClick={() => setPg(pg - 1)}><L.ChevronLeft size={16} /></button><span>{pg + 1} / {pages}</span><button className="icon" disabled={pg + 1 >= pages} onClick={() => setPg(pg + 1)}><L.ChevronRight size={16} /></button></div>; };
export const schedText = (s) => (s.split === false ? `${h12(s.in1)} – ${h12(s.out2)}` : `${h12(s.in1)} – ${h12(s.out1)} · ${h12(s.in2)} – ${h12(s.out2)}`);

/** Time fields for one schedule (used for the company default and for one employee). */
export function SchedFields({ s, onChange, disabled, noRest }) {
  const split = s.split !== false, rest = s.rest || [];
  const T = (k, label) => <label>{label}<input type="time" disabled={disabled} value={s[k] || ""} onChange={(e) => onChange({ [k]: e.target.value })} /></label>;
  return (<>
    <label className="att-sync"><input type="checkbox" disabled={disabled} checked={split} onChange={(e) => onChange({ split: e.target.checked })} /> Split shift (morning and afternoon, with a break)</label>
    {split ? <>{T("in1", "Morning in")}{T("out1", "Morning out")}{T("in2", "Afternoon in")}{T("out2", "Afternoon out")}</> : <>{T("in1", "Shift starts")}{T("out2", "Shift ends")}</>}
    {!noRest && <div><div className="muted">Rest days</div><div className="att-sync">{DAYS.map((d, i) => <label key={d} className="att-sync"><input type="checkbox" disabled={disabled} checked={rest.includes(i)} onChange={() => onChange({ rest: rest.includes(i) ? rest.filter((x) => x !== i) : [...rest, i] })} /> {d}</label>)}</div></div>}
  </>);
}

export default function Attendance({ data, setData, can, log, notify }) {
  const [tab, setTab] = useState("today");
  const [busy, setBusy] = useState(false), [devices, setDevices] = useState(null), [imp, setImp] = useState(null);
  const busyRef = useRef(false), dataRef = useRef(data), runRef = useRef(), fileRef = useRef();
  dataRef.current = data;
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);

  const rawCfg = data["bio:config"];
  const cfg = useMemo(() => ({ ...BIO_DEFAULTS, ...(rawCfg || {}) }), [rawCfg]);
  const set = (patch) => setData((d) => ({ ...d, "bio:config": { ...BIO_DEFAULTS, ...(d["bio:config"] || {}), ...patch } }));
  const emps = data[EK] || [], logs = data["bio:logs"] || [];
  const allLeaves = data["leave-management:leave-applications"];
  const leaves = useMemo(() => (allLeaves || []).filter((l) => l.status === "Approved"), [allLeaves]);

  const run = async (quiet) => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try {
      const res = await adapters[cfg.mode].pull({ cfg, employees: dataRef.current[EK] || [], since: cfg.cursor });
      const m = mergePunches(dataRef.current["bio:logs"] || [], res.punches);
      setData((d) => ({ ...d, "bio:logs": m.logs }));
      const msg = res.note || `${m.added} new punch${m.added === 1 ? "" : "es"}`;
      set({ ...(res.cursor != null ? { cursor: res.cursor } : {}), lastSync: stamp(), lastMsg: msg, lastOk: true });
      log(`Biometric sync: ${msg}`);
      if (!quiet) notify(msg);
    } catch (e) {
      set({ lastSync: stamp(), lastMsg: e.message || "Sync failed", lastOk: false });
      if (!quiet) notify(e.message || "Sync failed", true);
    } finally { busyRef.current = false; setBusy(false); }
  };
  runRef.current = run;
  useEffect(() => {
    if (!cfg.auto || cfg.mode === "file") return;
    const t = setInterval(() => runRef.current(true), cfg.auto * 60000);
    return () => clearInterval(t);
  }, [cfg.auto, cfg.mode]);

  const onFile = async (e) => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    const { punches, bad } = parsePunchFile(await f.text());
    setImp({ name: f.name, punches, bad });
  };
  const saveId = (e, v) => {
    v = v.trim(); if (v === String(e.ref || "")) return;
    const clash = v && emps.find((x) => x.id !== e.id && idk(x.ref) === idk(v));
    if (clash) return notify(`ID ${v} already belongs to ${clash.title}.`, true);
    setData((d) => ({ ...d, [EK]: (d[EK] || []).map((x) => (x.id === e.id ? { ...x, ref: v } : x)) }));
    apiEmployees.update(e.id, { ref: v }).catch(() => {});
    log(`Biometric ID for ${e.title}: ${v || "cleared"}`); notify("Biometric ID saved");
  };
  /** sched = object to save, or null to go back to the company default. */
  const saveSched = (ids, sched) => {
    setData((d) => ({ ...d, [EK]: (d[EK] || []).map((x) => { if (!ids.includes(x.id)) return x; const { sched: _o, ...rest } = x; return sched ? { ...rest, sched } : rest; }) }));
    ids.forEach((id) => apiEmployees.update(id, { sched: sched || null }).catch(() => {}));
    log(`Schedule ${sched ? "set" : "reset"} for ${ids.length} employee(s)`); notify("Schedule saved");
  };

  const c = { data, setData, can, log, notify, cfg, set, emps, logs, leaves, now, setTab, saveId, saveSched, busy, run, devices, setDevices, fileRef };
  return (<>
    <style>{ATT_CSS}</style>
    <div className="att-tabs">{TABS.map(([id, l]) => <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>{l}</button>)}</div>
    {tab === "today" && <Today c={c} />}
    {tab === "daily" && <Daily c={c} />}
    {tab === "logs" && <Logs c={c} />}
    {tab === "ids" && <Ids c={c} />}
    {tab === "sched" && <Schedules c={c} />}
    {tab === "devices" && <Devices c={c} />}
    <input ref={fileRef} type="file" accept=".dat,.csv,.txt,.log" hidden onChange={onFile} />
    {imp && (() => { const m = mergePunches(logs, imp.punches); const unk = unknownIds(imp.punches, emps).length; return (
      <Modal title="Import punches" close={() => setImp(null)}>
        <p><b>{imp.name}</b></p>
        <p>{imp.punches.length} punches read · <b>{m.added} new</b> · {imp.punches.length - m.added} already saved · {imp.bad.length} lines skipped</p>
        {unk > 0 && <p className="att-note">{unk} ID(s) in this file don't match an employee yet. You can assign them in the Biometric IDs tab after importing.</p>}
        <div className="row"><button className="btn ghost" onClick={() => setImp(null)}>Cancel</button>
          <button className="btn" disabled={!m.added} onClick={() => { setData((d) => ({ ...d, "bio:logs": mergePunches(d["bio:logs"] || [], imp.punches).logs })); set({ lastSync: stamp(), lastMsg: `Imported ${m.added} punches from ${imp.name}`, lastOk: true }); log(`Imported ${m.added} punches from ${imp.name}`); notify(`Imported ${m.added} punches`); setImp(null); }}>Import {m.added}</button></div>
      </Modal>); })()}
  </>);
}

/* The six punch cells shared by Today and Daily records */
const PunchCells = ({ r }) => <><td>{tm(r.p.in1, r.date)}</td><td>{tm(r.p.out1, r.date)}</td><td>{tm(r.p.in2, r.date)}</td><td>{tm(r.p.out2, r.date)}</td><td>{tm(r.p.otIn, r.date)}</td><td>{tm(r.p.otOut, r.date)}</td></>;
const PunchHead = () => <><th>Morning in</th><th>Morning out</th><th>Afternoon in</th><th>Afternoon out</th><th>OT in</th><th>OT out</th></>;

/* ---------- Today ---------- */
function Today({ c }) {
  const { emps, logs, cfg, leaves, now, setTab } = c;
  const [q, setQ] = useState(""), [dept, setDept] = useState(""), [st, setSt] = useState("");
  const wd = workDate(stamp(now), cfg.cutoff);
  const rows = useMemo(() => dtr({ logs, employees: emps, from: wd, to: wd, cfg, leaves, now }), [logs, emps, cfg, leaves, wd, now]);
  const noId = emps.filter((e) => !e.ref && e.status !== "Separated").length;
  const unk = useMemo(() => unknownIds(logs, emps).length, [logs, emps]);
  const depts = [...new Set(emps.map((e) => e.dept).filter(Boolean))];
  const list = rows.filter((r) => (!dept || r.emp.dept === dept) && (!st || r.status === st) && r.emp.title.toLowerCase().includes(q.toLowerCase()));
  const kpis = [
    ["Present", rows.filter((r) => r.in).length, "UserCheck", "punched in", null],
    ["Late", rows.filter((r) => r.late).length, "Clock", `after the shift start + grace`, null],
    ["Not in", rows.filter((r) => !r.in && r.status !== "On leave" && r.status !== "Rest day").length, "UserX", "no punch yet", null],
    ["No Biometric ID", noId, "IdCard", "not listed here", "ids"],
    ["Unknown IDs", unk, "HelpCircle", "in the logs", "ids"],
  ];
  return (<>
    <div className="card kpis">{kpis.map(([l, v, i, sub, go]) => (
      <div key={l} className={`kpi ${go ? "click" : ""}`} onClick={go ? () => setTab(go) : undefined}>
        <div className="kl"><span className="chip">{React.createElement(L[i] || L.Circle, { size: 16 })}</span>{l}</div><b>{v}</b><span className="pill">{sub}</span></div>))}</div>
    {!logs.length && <div className="card empty"><L.Fingerprint size={28} /><h3>No punches yet</h3><p>Connect the scanner or import a file to start seeing attendance here.</p><button className="btn" onClick={() => setTab("devices")}>Set up devices & sync</button></div>}
    {noId > 0 && !!logs.length && <p className="att-note">{noId} employee(s) have no Biometric ID, so they can't be matched to punches. <a href="#ids" onClick={(e) => { e.preventDefault(); setTab("ids"); }}>Assign IDs</a></p>}
    <div className="bar-t">
      <div className="search"><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <select value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
      <select value={st} onChange={(e) => setSt(e.target.value)}><option value="">All statuses</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select>
      <div className="grow" /><span className="muted">{new Date(wd + "T00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</span></div>
    <div className="card tbl"><table><thead><tr><th>Employee</th><PunchHead /><th>Paid</th><th>OT</th><th>Late</th><th>Status</th></tr></thead><tbody>
      {list.map((r) => <tr key={r.id}><td><span className="av sm">{initials(r.emp.title)}</span> {r.emp.title} <small className="muted">{r.emp.dept}</small></td><PunchCells r={r} /><td>{dur(r.paid)}</td><td>{dur(r.ot)}</td><td>{r.late ? `${r.late} min` : "—"}</td><td><span className={`badge ${BC[r.status]}`}>{r.status}</span></td></tr>)}
      {!list.length && <tr><td colSpan={12} className="muted pad">No employees to show.</td></tr>}</tbody></table></div></>);
}

/* ---------- Daily records ---------- */
function Daily({ c }) {
  const { emps, logs, cfg, leaves, can, log } = c;
  const [from, setFrom] = useState(addDays(ymd(), -6)), [to, setTo] = useState(ymd());
  const [q, setQ] = useState(""), [dept, setDept] = useState(""), [st, setSt] = useState(""), [pg, setPg] = useState(0);
  const rows = useMemo(() => dtr({ logs, employees: emps, from, to, cfg, leaves, now: new Date() }), [logs, emps, from, to, cfg, leaves]);
  const depts = [...new Set(emps.map((e) => e.dept).filter(Boolean))];
  const list = rows.filter((r) => (!dept || r.emp.dept === dept) && (!st || r.status === st) && r.emp.title.toLowerCase().includes(q.toLowerCase()));
  const per = 25, view = list.slice(pg * per, pg * per + per);
  const hm = (ts) => (ts ? ts.slice(11, 16) : "");
  const exp = () => { download(`attendance-${from}_${to}.csv`, [["Date", "Employee", "Department", "Morning in", "Morning out", "Afternoon in", "Afternoon out", "OT in", "OT out", "Paid (min)", "Late (min)", "Undertime (min)", "OT (min)", "Status"], ...list.map((r) => [r.date, r.emp.title, r.emp.dept, hm(r.p.in1), hm(r.p.out1), hm(r.p.in2), hm(r.p.out2), hm(r.p.otIn), hm(r.p.otOut), r.paid, r.late, r.under, r.ot, r.status])]); log("Exported daily attendance"); };
  const f = (fn) => (e) => { fn(e.target.value); setPg(0); };
  return (<>
    <div className="bar-t">
      <label>From <input type="date" value={from} max={to} onChange={f(setFrom)} /></label>
      <label>To <input type="date" value={to} min={from} onChange={f(setTo)} /></label>
      <div className="search"><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={f(setQ)} /></div>
      <select value={dept} onChange={f(setDept)}><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
      <select value={st} onChange={f(setSt)}><option value="">All statuses</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select>
      <div className="grow" />{can("export") && <button className="btn ghost" onClick={exp}><L.Download size={15} /> Export CSV</button>}</div>
    <p className="muted">Shows up to 93 days. Punches are read in order: morning in/out, afternoon in/out, then overtime in/out. "No punch" is not marked absent automatically; set rest days in Schedules.</p>
    <div className="card tbl"><table><thead><tr><th>Date</th><th>Employee</th><PunchHead /><th>Paid</th><th>Late</th><th>Undertime</th><th>OT</th><th>Status</th></tr></thead><tbody>
      {view.map((r) => <tr key={r.id}><td>{r.date}</td><td>{r.emp.title}</td><PunchCells r={r} /><td>{dur(r.paid)}</td><td>{r.late ? `${r.late} min` : "—"}</td><td>{r.under ? `${r.under} min` : "—"}</td><td>{dur(r.ot)}</td><td><span className={`badge ${BC[r.status]}`}>{r.status}</span></td></tr>)}
      {!view.length && <tr><td colSpan={14} className="muted pad">No records for this range.</td></tr>}</tbody></table></div>
    <Pager n={list.length} pg={pg} setPg={setPg} per={per} /></>);
}

/* ---------- Punch logs ---------- */
function Logs({ c }) {
  const { emps, logs, can, setData, log, notify, fileRef } = c;
  const [q, setQ] = useState(""), [day, setDay] = useState(""), [pg, setPg] = useState(0), [man, setMan] = useState(null);
  const byId = useMemo(() => new Map(emps.filter((e) => e.ref).map((e) => [idk(e.ref), e])), [emps]);
  const list = logs.filter((l) => (!day || l.ts.startsWith(day)) && (String(l.no) + (byId.get(idk(l.no))?.title || "")).toLowerCase().includes(q.toLowerCase()));
  const per = 25, view = list.slice(pg * per, pg * per + per);
  const mapped = emps.filter((e) => e.ref && e.status !== "Separated");
  const add = (e) => {
    e.preventDefault(); const emp = emps.find((x) => x.id === man.emp); if (!emp) return notify("Choose an employee.", true);
    const ts = `${man.date} ${man.time}:00`, no = String(emp.ref);
    const m = mergePunches(logs, [{ no, ts, device: "manual", src: "manual" }]);
    if (!m.added) return notify("That punch already exists.", true);
    setData((d) => ({ ...d, "bio:logs": mergePunches(d["bio:logs"] || [], [{ no, ts, device: "manual", src: "manual" }]).logs }));
    log(`Manual punch for ${emp.title} at ${ts}`); notify("Punch added"); setMan(null);
  };
  const del = (l) => { setData((d) => ({ ...d, "bio:logs": (d["bio:logs"] || []).filter((x) => x.id !== l.id) })); log(`Deleted punch ${l.no} ${l.ts}`); notify("Punch deleted"); };
  return (<>
    <div className="bar-t">
      <div className="search"><L.Search size={15} /><input placeholder="Search ID or name" value={q} onChange={(e) => { setQ(e.target.value); setPg(0); }} /></div>
      <input type="date" value={day} onChange={(e) => { setDay(e.target.value); setPg(0); }} />
      <div className="grow" />
      {can("import") && <button className="btn ghost" onClick={() => fileRef.current.click()}><L.Upload size={15} /> Import file</button>}
      {can("export") && <button className="btn ghost" onClick={() => download("punch-logs.csv", [["ID", "Employee", "Date & time", "Device", "Source"], ...list.map((l) => [l.no, byId.get(idk(l.no))?.title || "", l.ts, l.device, l.src])])}><L.Download size={15} /> Export CSV</button>}
      {can("create") && <button className="btn" onClick={() => setMan({ emp: mapped[0]?.id || "", date: ymd(), time: "08:00" })}><L.Plus size={15} /> Manual punch</button>}</div>
    <div className="card tbl"><table><thead><tr><th>Date & time</th><th>ID</th><th>Employee</th><th>Device</th><th>Source</th><th /></tr></thead><tbody>
      {view.map((l) => { const e = byId.get(idk(l.no)); return <tr key={l.id}><td>{l.ts}</td><td>{l.no}</td><td>{e ? e.title : <span className="badge Overdue">Unknown ID</span>}</td><td>{l.device || "—"}</td><td>{l.src || "—"}</td>
        <td className="act">{can("delete") && <button className="icon" title="Delete punch" onClick={() => del(l)}><L.Trash2 size={15} /></button>}</td></tr>; })}
      {!view.length && <tr><td colSpan={6} className="muted pad">No punches found.</td></tr>}</tbody></table></div>
    <Pager n={list.length} pg={pg} setPg={setPg} per={per} />
    {man && <Modal title="Manual punch" close={() => setMan(null)}><form className="form" onSubmit={add}>
      <label>Employee<select value={man.emp} onChange={(e) => setMan({ ...man, emp: e.target.value })}>{mapped.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select></label>
      <label>Date<input type="date" value={man.date} onChange={(e) => setMan({ ...man, date: e.target.value })} required /></label>
      <label>Time<input type="time" value={man.time} onChange={(e) => setMan({ ...man, time: e.target.value })} required /></label>
      <p className="muted">Add a missing punch here. The system places it in order: morning in/out, afternoon in/out, then OT in/out.</p>
      {!mapped.length && <p className="att-note">No employee has a Biometric ID yet. Assign one first.</p>}
      <button className="btn" disabled={!mapped.length}>Add punch</button></form></Modal>}</>);
}

/* ---------- Biometric IDs ---------- */
function Ids({ c }) {
  const { emps, logs, can, saveId } = c;
  const [q, setQ] = useState(""), [only, setOnly] = useState(false), [pg, setPg] = useState(0);
  const last = useMemo(() => { const m = new Map(); logs.forEach((l) => { const k = idk(l.no); if (!m.has(k) || l.ts > m.get(k)) m.set(k, l.ts); }); return m; }, [logs]);
  const unk = useMemo(() => unknownIds(logs, emps), [logs, emps]);
  const free = emps.filter((e) => !e.ref && e.status !== "Separated");
  const list = emps.filter((e) => (!only || !e.ref) && e.title.toLowerCase().includes(q.toLowerCase()));
  const per = 25, view = list.slice(pg * per, pg * per + per);
  return (<>
    {unk.length > 0 && <div className="card tbl"><p className="pad"><b>Unknown IDs found in the logs</b> <span className="muted">— the scanner has these users but no employee matches. Pick who they are.</span></p>
      <table><thead><tr><th>Scanner ID</th><th>Punches</th><th>Last punch</th><th>Assign to</th></tr></thead><tbody>
        {unk.slice(0, 20).map((u) => <tr key={u.no}><td>{u.no}</td><td>{u.n}</td><td>{u.last}</td>
          <td>{can("edit") ? <select value="" onChange={(e) => { const emp = emps.find((x) => x.id === e.target.value); if (emp) saveId(emp, String(u.no)); }}><option value="">Choose employee…</option>{free.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select> : "—"}</td></tr>)}</tbody></table></div>}
    <div className="bar-t">
      <div className="search"><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={(e) => { setQ(e.target.value); setPg(0); }} /></div>
      <label className="att-sync"><input type="checkbox" checked={only} onChange={(e) => { setOnly(e.target.checked); setPg(0); }} /> Only without ID</label></div>
    <div className="card tbl"><table><thead><tr><th>Employee</th><th>Department</th><th>Biometric ID (Employee No.)</th><th>Last punch</th></tr></thead><tbody>
      {view.map((e) => <tr key={e.id + (e.ref || "")}><td>{e.title}</td><td>{e.dept || "—"}</td>
        <td>{can("edit") ? <input className="att-id" defaultValue={e.ref || ""} placeholder="e.g. 12" onBlur={(ev) => saveId(e, ev.target.value)} onKeyDown={(ev) => ev.key === "Enter" && ev.target.blur()} /> : e.ref || "—"}</td>
        <td>{last.get(idk(e.ref)) || "—"}</td></tr>)}
      {!view.length && <tr><td colSpan={4} className="muted pad">No employees found.</td></tr>}</tbody></table></div>
    <Pager n={list.length} pg={pg} setPg={setPg} per={per} />
    <p className="muted">The ID must be the same number the employee was enrolled with on the scanner. Leading zeros are ignored (007 = 7).</p></>);
}

/* ---------- Schedules (per employee) ---------- */
function Schedules({ c }) {
  const { emps, cfg, can, saveSched, set, log, notify } = c;
  const [q, setQ] = useState(""), [dept, setDept] = useState(""), [pg, setPg] = useState(0), [ed, setEd] = useState(null), [dEd, setDEd] = useState(null), [rEd, setREd] = useState(null);
  const depts = [...new Set(emps.map((e) => e.dept).filter(Boolean))];
  const list = emps.filter((e) => e.status !== "Separated" && (!dept || e.dept === dept) && e.title.toLowerCase().includes(q.toLowerCase()));
  const per = 25, view = list.slice(pg * per, pg * per + per);
  const open = (e) => setEd({ e, s: schedFor(cfg, e), dept: false });
  const save = () => {
    const s = {}; SCHED_KEYS.forEach((k) => { s[k] = ed.s[k]; });
    const ids = ed.dept && ed.e.dept ? emps.filter((x) => x.dept === ed.e.dept && x.status !== "Separated").map((x) => x.id) : [ed.e.id];
    saveSched(ids, s); setEd(null);
  };
  const deptScheds = cfg.dept || {};
  const saveDept = () => {
    const s = {}; SCHED_KEYS.forEach((k) => { s[k] = dEd.s[k]; });
    set({ dept: { ...deptScheds, [dEd.dept]: s } });
    log(`Department schedule set for ${dEd.dept}`); notify(`Schedule saved for ${dEd.dept}`); setDEd(null);
  };
  const resetDept = (d) => {
    const next = { ...deptScheds }; delete next[d];
    set({ dept: next }); log(`Department schedule reset for ${d}`); notify(`Schedule reset for ${d}`);
  };
  const openDept = (d) => setDEd({ dept: d, s: schedFor(cfg, { dept: d }) });
  const saveRest = () => { saveSched([rEd.e.id], { ...(rEd.e.sched || {}), rest: rEd.rest }); setREd(null); };
  return (<>
    <p className="muted">Schedules cascade: an employee's own schedule wins, then their department's, then the company default (Devices & sync). Late, undertime, overtime and payroll all use the schedule shown. For people in the same department with different shifts (e.g. FOH opening vs closing), give them their own schedule.</p>
    <div className="card tbl"><table><thead><tr><th>Department</th><th>Schedule</th><th>Rest days</th><th /></tr></thead><tbody>
      {depts.map((d) => { const s = schedFor(cfg, { dept: d }); return <tr key={d}><td>{d}</td><td>{schedText(s)}</td><td>{(s.rest || []).length ? s.rest.map((x) => DAYS[x]).join(", ") : "—"}</td>
        <td className="act">{can("edit") && <button className="icon" title="Edit department schedule" onClick={() => openDept(d)}><L.Pencil size={15} /></button>}
          {can("edit") && deptScheds[d] && <button className="icon" title="Back to company default" onClick={() => resetDept(d)}><L.RotateCcw size={15} /></button>}</td></tr>; })}
      {!depts.length && <tr><td colSpan={4} className="muted pad">No departments found.</td></tr>}</tbody></table></div>
    <div className="bar-t" style={{ marginTop: 14 }}>
      <div className="search"><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={(e) => { setQ(e.target.value); setPg(0); }} /></div>
      <select value={dept} onChange={(e) => { setDept(e.target.value); setPg(0); }}><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select></div>
    <div className="card tbl"><table><thead><tr><th>Employee</th><th>Department</th><th>Schedule</th><th>Rest days</th><th>Source</th><th /></tr></thead><tbody>
      {view.map((e) => { const s = schedFor(cfg, e), src = schedSrc(cfg, e); return <tr key={e.id}><td>{e.title}</td><td>{e.dept || "—"}</td><td>{schedText(s)}</td>
        <td>{(s.rest || []).length ? s.rest.map((d) => DAYS[d]).join(", ") : "—"}{can("edit") && <button className="icon" title="Edit rest days" onClick={() => setREd({ e, rest: [...(s.rest || [])] })}><L.CalendarDays size={14} /></button>}</td>
        <td><span className={`badge ${src === "Custom" ? "Pending" : src === "Dept" ? "Approved" : "Inactive"}`}>{src}</span></td>
        <td className="act">{can("edit") && <button className="icon" title="Edit schedule" onClick={() => open(e)}><L.Pencil size={15} /></button>}
          {can("edit") && e.sched && <button className="icon" title="Back to default" onClick={() => saveSched([e.id], null)}><L.RotateCcw size={15} /></button>}</td></tr>; })}
      {!view.length && <tr><td colSpan={6} className="muted pad">No employees found.</td></tr>}</tbody></table></div>
    <Pager n={list.length} pg={pg} setPg={setPg} per={per} />
    {dEd && <Modal title={`Department schedule · ${dEd.dept}`} close={() => setDEd(null)}><div className="form">
      <SchedFields s={dEd.s} onChange={(patch) => setDEd({ ...dEd, s: { ...dEd.s, ...patch } })} />
      <button className="btn" onClick={saveDept}>Save schedule</button></div></Modal>}
    {rEd && <Modal title={`Rest days · ${rEd.e.title}`} close={() => setREd(null)}><div className="form">
      <div className="att-sync">{DAYS.map((d, i) => <label key={d} className="att-sync"><input type="checkbox" checked={rEd.rest.includes(i)} onChange={() => setREd({ ...rEd, rest: rEd.rest.includes(i) ? rEd.rest.filter((x) => x !== i) : [...rEd.rest, i].sort() })} /> {d}</label>)}</div>
      <p className="muted">Only rest days change — shift times still come from the employee, department or company schedule.</p>
      <button className="btn" onClick={saveRest}>Save rest days</button></div></Modal>}
    {ed && <Modal title={`Schedule · ${ed.e.title}`} close={() => setEd(null)}><div className="form">
      <SchedFields s={ed.s} onChange={(patch) => setEd({ ...ed, s: { ...ed.s, ...patch } })} />
      {ed.e.dept && <label className="att-sync"><input type="checkbox" checked={ed.dept} onChange={(e) => setEd({ ...ed, dept: e.target.checked })} /> Apply to everyone in {ed.e.dept}</label>}
      <button className="btn" onClick={save}>Save schedule</button></div></Modal>}</>);
}

/* ---------- Devices & sync ---------- */
function Devices({ c }) {
  const { cfg, set, can, busy, run, devices, setDevices, notify, fileRef } = c;
  const edit = can("edit"), sync = can("import");
  const test = async () => { try { const r = await adapters[cfg.mode].test(cfg); setDevices(r.devices); notify(`Connected · ${r.devices.length} device(s)`); } catch (e) { setDevices(null); notify(e.message, true); } };
  const num = (k) => (e) => set({ [k]: Math.max(0, +e.target.value || 0) });
  return (<div className="att-grid">
    <div className="card form"><h3>Connection</h3>
      <label>How do punches get here?<select disabled={!edit} value={cfg.mode} onChange={(e) => { set({ mode: e.target.value, cursor: "" }); setDevices(null); }}>{Object.entries(adapters).map(([k, a]) => <option key={k} value={k}>{a.label}</option>)}</select></label>
      {cfg.mode === "http" && <>
        <label>Server URL<input disabled={!edit} placeholder="https://your-server.com/api/biometric" value={cfg.baseUrl} onChange={(e) => set({ baseUrl: e.target.value.trim() })} /></label>
        <label>Access token<input disabled={!edit} type="password" value={cfg.token} onChange={(e) => set({ token: e.target.value.trim() })} /></label>
        <label className="att-sync"><input type="checkbox" disabled={!edit} checked={cfg.trigger} onChange={(e) => set({ trigger: e.target.checked })} /> Ask the server to pull from the scanner before each sync</label></>}
      {cfg.mode !== "file" && <label>Auto-sync while this page is open<select disabled={!edit} value={cfg.auto} onChange={(e) => set({ auto: +e.target.value })}><option value={0}>Off</option><option value={1}>Every minute</option><option value={5}>Every 5 minutes</option><option value={15}>Every 15 minutes</option></select></label>}
      <div className="att-sync">
        {cfg.mode !== "file" && sync && <button className="btn" disabled={busy} onClick={() => run(false)}><L.RefreshCw size={15} /> {busy ? "Syncing…" : "Sync now"}</button>}
        {cfg.mode !== "file" && <button className="btn ghost" onClick={test}><L.Plug size={15} /> Test connection</button>}
        {sync && <button className="btn ghost" onClick={() => fileRef.current.click()}><L.Upload size={15} /> Import file</button>}</div>
      <p className="muted"><span className={`att-dot ${cfg.lastSync ? (cfg.lastOk ? "ok" : "bad") : ""}`} /> {cfg.lastSync ? `Last sync ${cfg.lastSync} · ${cfg.lastMsg}` : "Not synced yet."}</p>
      {devices && <div className="tbl small"><table><thead><tr><th>Device</th><th>Branch</th><th>Status</th><th>Last seen</th></tr></thead><tbody>
        {devices.map((d) => <tr key={d.id || d.name}><td>{d.name}</td><td>{d.branch || "—"}</td><td>{d.status || "—"}</td><td>{d.lastSeen || "—"}</td></tr>)}
        {!devices.length && <tr><td colSpan={4} className="muted pad">The server returned no devices.</td></tr>}</tbody></table></div>}
    </div>
    <div className="card form"><h3>Default work schedule</h3>
      <SchedFields s={cfg} disabled={!edit} onChange={set} />
      <label>Grace period (minutes)<input type="number" min="0" disabled={!edit} value={cfg.grace} onChange={num("grace")} /></label>
      <label>Straight-shift unpaid break (minutes, deducted after 5 hours)<input type="number" min="0" disabled={!edit} value={cfg.breakMin} onChange={num("breakMin")} /></label>
      <label>Ignore overtime shorter than (minutes)<input type="number" min="0" disabled={!edit} value={cfg.otMin} onChange={num("otMin")} /></label>
      <label>New work day starts at<input type="time" disabled={!edit} value={cfg.cutoff} onChange={(e) => set({ cutoff: e.target.value })} /></label>
      <p className="muted">This applies to everyone without their own schedule. Give individuals a different schedule in the Schedules tab. Punches before the cutoff time count toward the previous day, so late-night closers stay on one record.</p></div>
    {cfg.mode === "http" && <div className="card"><h3>What your server needs to provide</h3>
      <pre className="att-pre">{`GET  {url}/devices
  -> { "devices": [{ "id", "name", "branch", "status", "lastSeen" }] }

GET  {url}/punches?since=CURSOR
  -> { "punches": [{ "no": "12", "ts": "2026-12-05 08:03:11", "device": "main" }],
       "cursor": "last-id-or-time", "more": false }

POST {url}/sync      (optional) pull from the scanner now

Header: Authorization: Bearer <token>   ·   Enable CORS for this site.`}</pre></div>}
  </div>);
}

const ATT_CSS = `
.att-tabs{display:flex;gap:4px;border-bottom:1px solid var(--bd);margin-bottom:14px;overflow-x:auto}
.att-tabs button{background:none;border:0;border-bottom:2px solid transparent;padding:10px 14px;color:var(--mut);cursor:pointer;font:inherit;white-space:nowrap}
.att-tabs button.on{color:var(--ink);border-bottom-color:var(--red);font-weight:600}
.att-note{padding:10px 14px;border-radius:8px;background:rgba(127,127,127,.12);font-size:13px;margin:0 0 12px}
.att-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;align-items:start}
.att-grid .card:last-child:nth-child(odd){grid-column:1/-1}
.att-id{width:130px}
.att-sync{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.att-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#9ca3af}
.att-dot.ok{background:#16a34a}.att-dot.bad{background:#dc2626}
.att-pre{margin:0;padding:12px;border-radius:8px;background:rgba(127,127,127,.12);font-size:12px;overflow-x:auto;white-space:pre}
`;