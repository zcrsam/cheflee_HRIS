import React, { useState, useMemo } from "react";
import * as L from "lucide-react";
import { DOCS } from "./seed.js";
import { BIO_DEFAULTS, workDate, stamp, ymd } from "./biometric.js";

/* Chef Lee HRIS - Admin Dashboard (8 sections from the spec).
   - Charts (section 3 + department chart) can be hidden with the "Charts" toggle; the choice is remembered.
   - Layout adapts to the width of its own container (container queries), so when the sidebar
     collapses the dashboard automatically stretches to fill the whole screen. */

const EK = "employee-management:employee-directory";
const CK = "employee-records:document-checklist";
const LK = "leave-management:leave-applications";
const initials = (n = "") => n.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const hm = (ts) => String(ts).slice(11, 16);
const toMin = (t) => { const [h, m] = String(t || "0:0").split(":"); return +h * 60 + +m; };
const fmt12 = (t) => { if (!t) return "—"; const [h, m] = t.split(":"); const H = +h; return `${H % 12 || 12}:${m} ${H < 12 ? "AM" : "PM"}`; };
const addDays = (d, n) => { const x = new Date(d + "T00:00:00"); x.setDate(x.getDate() + n); return ymd(x); };
const nextOcc = (iso, from) => { // days until next birthday / anniversary
  if (!iso) return null; const d = new Date(iso + "T00:00:00"), f = new Date(from + "T00:00:00");
  let n = new Date(f.getFullYear(), d.getMonth(), d.getDate()); if (n < f) n = new Date(f.getFullYear() + 1, d.getMonth(), d.getDate());
  return { diff: Math.round((n - f) / 864e5), years: n.getFullYear() - d.getFullYear(), date: n };
};
const ORDER = ["Absent", "No time-out", "Late", "On leave", "On time", "No data"];
const BADGE = { "On time": "Completed", Late: "Pending", Absent: "Overdue", "No time-out": "Overdue", "On leave": "Inactive", "No data": "Inactive" };

function usePref(key, init) {
  const [v, setV] = useState(() => { try { const s = localStorage.getItem("cl:" + key); return s == null ? init : JSON.parse(s); } catch { return init; } });
  return [v, (x) => { setV(x); try { localStorage.setItem("cl:" + key, JSON.stringify(x)); } catch {} }];
}

function Sec({ title, count, to, go, children, cls = "" }) {
  return (
    <section className={`card dsh-sec ${cls}`}>
      <header className={to ? "click" : ""} onClick={() => to && go(...to)}>
        <h3>{title}{count != null && <span className="dsh-n">{count}</span>}</h3>
        {to && <span className="muted">View all <L.ChevronRight size={12} /></span>}
      </header>
      {children}
    </section>
  );
}
const Empty = ({ children }) => <p className="muted dsh-empty">{children}</p>;

export default function Dashboard({ data, alerts = [], session, go, audit = [] }) {
  const [charts, setCharts] = usePref("dash-charts", true);
  const [flt, setFlt] = useState("All");
  const today = ymd();

  const D = useMemo(() => {
    const cfg = { ...BIO_DEFAULTS, ...(data["bio:config"] || {}) };
    const logs = data["bio:logs"] || [];
    const emps = (data[EK] || []).filter((e) => e.status !== "Separated");
    const wd = workDate(stamp(), cfg.cutoff);
    const lateAfter = toMin(cfg.schedIn || "08:00") + Number(cfg.grace || 0);

    // date -> biometric no -> sorted punch times
    const byDay = {};
    logs.forEach((l) => { const d = workDate(l.ts, cfg.cutoff); ((byDay[d] ||= {})[String(l.no)] ||= []).push(hm(l.ts)); });
    Object.values(byDay).forEach((m) => Object.values(m).forEach((a) => a.sort()));

    const leaves = (data[LK] || []).filter((l) => l.status === "Approved");
    const onLeave = (name, d) => leaves.some((l) => l.title === name && l.due && l.due <= d && d <= addDays(l.due, Math.max(0, (+l.days || 1) - 1)));

    const rowFor = (e, d) => {
      const t = (byDay[d] || {})[String(e.ref)] || [];
      const lv = onLeave(e.title, d);
      if (t.length) {
        const late = toMin(t[0]) > lateAfter;
        return { e, in: t[0], out: t.length > 1 ? t[t.length - 1] : "", st: late ? "Late" : t.length < 2 ? "No time-out" : "On time", late, present: true, noOut: t.length < 2 };
      }
      return { e, in: "", out: "", st: lv ? "On leave" : logs.length ? "Absent" : "No data", present: false, leave: lv, nodata: !lv && !logs.length };
    };

    const rows = emps.map((e) => rowFor(e, wd));
    const present = rows.filter((r) => r.present).length, late = rows.filter((r) => r.late).length;
    const leave = rows.filter((r) => r.leave).length, absent = rows.filter((r) => !r.present && !r.leave && !r.nodata).length;
    const noOut = rows.filter((r) => r.noOut).length;
    const expected = Math.max(1, emps.length - leave);
    const lastSync = logs.reduce((m, l) => (l.ts > m ? l.ts : m), "");

    const week = [...Array(7)].map((_, i) => {
      const d = addDays(wd, i - 6), r = emps.map((e) => rowFor(e, d));
      return { d, label: new Date(d + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" }), present: r.filter((x) => x.present).length, late: r.filter((x) => x.late).length, absent: r.filter((x) => !x.present && !x.leave && !x.nodata).length };
    });

    const depts = {};
    rows.forEach((r) => { const k = r.e.dept || "—"; const o = (depts[k] ||= { p: 0, n: 0 }); o.n++; if (r.present) o.p++; });

    const all = data[EK] || [];
    const month = today.slice(0, 7);
    const check = data[CK] || [];
    const complete = check.filter((r) => r.docs.length === DOCS.length).length;
    const expiring = (data["employee-management:other-employment-documents"] || []).filter((r) => ["Expired", "Incomplete"].includes(r.status)).length;
    const missingDocs = check.reduce((a, r) => a + (DOCS.length - r.docs.length), 0);

    const events = [];
    all.forEach((e) => {
      const b = nextOcc(e.birth, today); if (b && b.diff <= 30) events.push({ k: "birthday", t: e.title, sub: "Birthday", diff: b.diff, date: b.date });
      const a = nextOcc(e.due, today); if (a && a.years >= 1 && a.diff <= 30) events.push({ k: "anniv", t: e.title, sub: `${a.years}-year anniversary`, diff: a.diff, date: a.date });
    });
    events.sort((x, y) => x.diff - y.diff);

    const pending = [
      ["Leave requests", (data[LK] || []).filter((l) => l.status === "Pending").length, ["leave-management", "leave-applications"], "Plane"],
      ["Employee requests", (data["employee-requests:requests"] || []).filter((l) => l.status === "Pending").length, ["employee-requests", "requests"], "Inbox"],
      ["Separation / clearance", (data["separation-management:separation-records"] || []).filter((l) => l.status === "Pending").length, ["separation-management", "separation-records"], "DoorOpen"],
      ["Attendance issues", noOut + absent, ["attendance-management"], "Clock"],
    ];

    return { rows, wd, present, late, leave, absent, noOut, expected, lastSync, hasLogs: logs.length > 0, week, depts, all, emps, complete, expiring, missingDocs, checkN: check.length,
      newHires: all.filter((e) => (e.due || "").startsWith(month)).length, trainee: all.filter((e) => e.status === "Trainee").length, resigned: all.filter((e) => e.status === "Separated").length,
      events, pending, pendingTotal: pending.reduce((a, p) => a + p[1], 0), byPos: Object.entries(emps.reduce((a, e) => ({ ...a, [e.dept || "No department"]: (a[e.dept || "No department"] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 5) };
  }, [data, today]);

  const hr = new Date().getHours(), hello = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
  const rate = D.hasLogs ? Math.round((D.present / D.expected) * 100) : null;
  const dash = (v) => (D.hasLogs ? v : "—");

  const kpis = [
    ["Total employees", D.emps.length, "Users", "active", ["employee-management", "employee-directory"]],
    ["Present today", dash(D.present), "UserCheck", rate != null ? rate + "% rate" : "no logs yet", ["attendance-management"]],
    ["Absent", dash(D.absent), "UserX", D.hasLogs ? "no punch" : "no logs yet", ["attendance-management"]],
    ["On leave", D.leave, "Plane", "approved", ["leave-management", "leave-applications"]],
    ["Late", dash(D.late), "AlarmClock", "arrivals", ["attendance-management"]],
    ["Pending", D.pendingTotal, "Inbox", "for HR review", ["notifications"]],
  ];

  const tbl = [...D.rows].sort((a, b) => ORDER.indexOf(a.st) - ORDER.indexOf(b.st))
    .filter((r) => flt === "All" || r.st === flt || (flt === "Issues" && ["Absent", "No time-out"].includes(r.st))).slice(0, 8);
  const maxWeek = Math.max(1, ...D.week.map((w) => w.present + w.absent));

  return (
    <div className="dsh">
      <div className="dsh-head">
        <div><h2>{hello}, {session.title.split(" ")[0]}</h2>
          <span className="muted">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · Today's overview</span></div>
        <button className="btn ghost dsh-tg" onClick={() => setCharts(!charts)} aria-pressed={charts} title="Show or hide charts">
          {charts ? <L.EyeOff size={14} /> : <L.BarChart3 size={14} />} {charts ? "Hide charts" : "Show charts"}</button>
      </div>

      {/* 1. Summary cards */}
      <div className="card dsh-kpis">
        {kpis.map(([l, v, i, sub, to]) => (
          <div key={l} className="dsh-kpi click" role="button" tabIndex={0} onClick={() => go(...to)} onKeyDown={(e) => e.key === "Enter" && go(...to)}>
            <span className="chip"><L.Circle size={0} />{React.createElement(L[i] || L.Circle, { size: 14 })}</span>
            <div><b>{v}</b><small className="muted">{l}</small></div>
            <span className="dsh-sub muted">{sub}</span>
          </div>))}
      </div>

      <div className="dsh-row a">
        <Sec title="Today's attendance" to={["attendance-management"]} go={go}>
          <div className="dsh-sync">
            <span className={`dsh-dot ${D.hasLogs ? "on" : ""}`} />{D.hasLogs ? "Biometric connected" : "No biometric logs yet"}
            {D.lastSync && <span className="muted"> · Last sync: {fmt12(hm(D.lastSync))}{D.lastSync.slice(0, 10) !== today ? " (" + D.lastSync.slice(0, 10) + ")" : ""}</span>}
            <span className="grow" />
            {D.noOut > 0 && <span className="badge Overdue">{D.noOut} no time-out</span>}
          </div>
          <div className="dsh-mini">
            {[["Scheduled", D.emps.length], ["Present", dash(D.present)], ["Absent", dash(D.absent)], ["Late", dash(D.late)], ["On leave", D.leave], ["No time-out", dash(D.noOut)]].map(([k, v]) => <span key={k}><b>{v}</b>{k}</span>)}
          </div>
          <div className="dsh-chips">{["All", "Issues", "Late", "On leave", "On time"].map((f) => <button key={f} className={flt === f ? "on" : ""} onClick={() => setFlt(f)}>{f}</button>)}</div>
          <div className="tbl dsh-t"><table><thead><tr><th>Employee</th><th>In</th><th className="o">Out</th><th>Status</th></tr></thead><tbody>
            {tbl.map((r) => <tr key={r.e.id} className="click" onClick={() => go("attendance-management")}>
              <td><b>{r.e.title}</b><small className="muted dsh-pos">{r.e.owner}</small></td><td>{fmt12(r.in)}</td><td className="o">{fmt12(r.out)}</td>
              <td><span className={`badge ${BADGE[r.st]}`}>{r.st}</span></td></tr>)}
            {!tbl.length && <tr><td colSpan={4} className="muted pad">{D.hasLogs ? "Nothing to show for this filter." : "Import biometric logs in Attendance Management to see today's attendance."}</td></tr>}
          </tbody></table></div>
        </Sec>
        <div className="dsh-stack">
        <Sec title="Pending HR requests" count={D.pendingTotal} go={go}>
          {D.pending.map(([l, n, to, ic]) => (
            <div key={l} className="dsh-li click" onClick={() => go(...to)}>
              <span className="chip">{React.createElement(L[ic] || L.Circle, { size: 14 })}</span><span>{l}</span>
              <span className={`badge ${n ? "Pending" : "Inactive"}`}>{n}</span></div>))}
          {alerts.length > 0 && <p className="dsh-al click" onClick={() => go("notifications")}><L.Bell size={13} /> {alerts.length} alert{alerts.length > 1 ? "s" : ""} · {alerts.filter((a) => a.lvl === "bad").length} urgent</p>}
        </Sec>
        <Sec title="Upcoming events" count={D.events.length || null} to={["employee-management", "birthdays"]} go={go}>
          {D.events.slice(0, 5).map((e, i) => (
            <div key={i} className="dsh-li"><span className="av sm">{initials(e.t)}</span><div><b>{e.t}</b><small className="muted">{e.sub}</small></div>
              <span className="pill">{e.diff === 0 ? "Today" : e.diff === 1 ? "Tomorrow" : e.date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></div>))}
          {!D.events.length && <Empty>No birthdays or anniversaries in the next 30 days.</Empty>}
        </Sec>
        </div>
      </div>
      {charts && (
        <div className="dsh-row b">
          <Sec title="Weekly attendance">
            {!D.hasLogs ? <Empty>No biometric logs yet.</Empty> : <>
              <div className="dsh-chart">{D.week.map((w) => (
                <div key={w.d} className="col" title={`${w.d}: ${w.present} present, ${w.late} late, ${w.absent} absent`}>
                  <div className="stack" style={{ height: ((w.present + w.absent) / maxWeek) * 100 + "%" }}>
                    <i className="ab" style={{ flex: w.absent }} /><i className="lt" style={{ flex: w.late }} /><i className="pr" style={{ flex: Math.max(0, w.present - w.late) }} /></div>
                  <small className="muted">{w.label}</small></div>))}</div>
              <div className="dsh-leg"><span><i className="pr" />Present</span><span><i className="lt" />Late</span><span><i className="ab" />Absent</span></div></>}
          </Sec>
          <Sec title="Attendance by department">
            {!D.hasLogs ? <Empty>No biometric logs yet.</Empty> : Object.entries(D.depts).map(([k, o]) => (
              <div key={k} className="dsh-bar"><span>{k}</span><div><i style={{ width: (o.p / o.n) * 100 + "%" }} /></div><b>{o.p}/{o.n}</b></div>))}
          </Sec>
        </div>)}
      <div className="dsh-row c">
        <Sec title="Employee overview" to={["employee-management", "employee-directory"]} go={go}>
          <div className="dsh-mini">
            {[["Active", D.all.filter((e) => e.status === "Active/Employed").length], ["Trainee", D.trainee], ["New hires", D.newHires], ["Resigned", D.resigned]].map(([k, v]) => <span key={k}><b>{v}</b>{k}</span>)}
          </div>
          {charts && D.byPos.map(([k, v]) => <div key={k} className="dsh-bar"><span>{k}</span><div><i style={{ width: (v / D.byPos[0][1]) * 100 + "%" }} /></div><b>{v}</b></div>)}
        </Sec>
        <Sec title="Employee records" to={["employee-management", "document-checklist"]} go={go}>
          <div className="dsh-mini">
            {[["Files", D.checkN], ["Complete", D.complete], ["Incomplete", Math.max(0, D.checkN - D.complete)], ["Missing", D.missingDocs], ["Expiring", D.expiring]].map(([k, v]) => <span key={k}><b>{v}</b>{k}</span>)}
          </div>
          {D.checkN > 0 && <div className="dsh-bar"><span>Files complete</span><div><i style={{ width: (D.complete / D.checkN) * 100 + "%" }} /></div><b>{Math.round((D.complete / D.checkN) * 100)}%</b></div>}
          <small className="muted">Status only. Open a record to view document contents.</small>
        </Sec>
        <Sec title="Recent activity" to={["audit-logs"]} go={go}>
          {audit.slice(0, 6).map((a, i) => <div key={i} className="dsh-act"><span className="dsh-tl" /><div><span>{a.action}</span><small className="muted">{a.who} · {a.at}</small></div></div>)}
          {!audit.length && <Empty>No activity logged yet.</Empty>}
        </Sec>
      </div>
    </div>
  );
}

export const DASH_CSS = `
/* let the page fill the whole content area (grows when the sidebar collapses) */
.cl .main{min-width:0;flex:1 1 0}
.cl .body:has(.dsh){max-width:none;width:100%}
.dsh{container-type:inline-size;container-name:dsh;width:100%;font-size:13px;display:flex;flex-direction:column;gap:12px}
.dsh h2{margin:0;font-size:18px;font-weight:700;letter-spacing:-.02em}
.dsh-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.dsh-head .muted{font-size:12px}
.dsh-tg{padding:6px 10px!important;font-size:12px!important;display:inline-flex;align-items:center;gap:6px}
.dsh .card{padding:0}
.dsh-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));overflow:hidden}
.dsh-kpi{display:grid;grid-template-columns:auto 1fr;grid-template-areas:"i v" "s s";gap:4px 10px;align-items:center;padding:12px 14px;border-right:1px solid var(--bd);border-bottom:1px solid var(--bd);margin:0 -1px -1px 0;transition:background .15s}
.dsh-kpi:hover{background:var(--soft)}
.dsh-kpi .chip{grid-area:i;width:30px;height:30px;display:grid;place-items:center;padding:0}
.dsh-kpi b{display:block;font-size:22px;line-height:1.05;letter-spacing:-.02em}
.dsh-kpi small{display:block;font-size:11px}
.dsh-sub{grid-area:s;font-size:11px}
.dsh .dsh-sec{padding:12px 14px;display:flex;flex-direction:column;gap:8px;min-width:0}
.dsh-sec>header{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dsh-sec h3{margin:0;font-size:13px;font-weight:700;display:flex;align-items:center;gap:6px}
.dsh-sec header .muted{font-size:11px;display:inline-flex;align-items:center;white-space:nowrap}
.dsh-n{font-size:11px;font-weight:600;background:var(--soft);color:var(--mut);padding:1px 8px;border-radius:999px}
.dsh-empty{margin:0;font-size:12px}
.dsh-sync{display:flex;align-items:center;gap:6px;font-size:12px;flex-wrap:wrap}
.dsh-sync .grow{flex:1}
.dsh-dot{width:8px;height:8px;border-radius:50%;background:var(--mut)}
.dsh-dot.on{background:#1D7A44;box-shadow:0 0 0 3px rgba(29,122,68,.18)}
.dsh-mini{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:6px}
.dsh-mini span{display:flex;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex-direction:column;font-size:11px;color:var(--mut);background:var(--soft);border-radius:10px;padding:6px 10px}
.dsh-mini b{font-size:16px;color:var(--ink);line-height:1.2}
.dsh-chips{display:flex;gap:6px;flex-wrap:wrap}
.dsh-chips button{font:inherit;font-size:11px;padding:3px 10px;border-radius:999px;border:1px solid var(--bd);background:transparent;color:var(--mut);cursor:pointer}
.dsh-chips button.on{background:var(--ink);color:var(--card);border-color:var(--ink)}
.dsh-t{overflow-x:auto;border:1px solid var(--bd);border-radius:10px}
.dsh-t table{width:100%}
.dsh-t th,.dsh-t td{padding:6px 10px!important;font-size:12px;white-space:nowrap}
.dsh-t th{font-size:10.5px!important}
.dsh-pos{display:block;font-size:10.5px}
.dsh-li{display:flex;align-items:center;gap:10px;padding:6px 4px;border-radius:8px}
.dsh-li.click:hover{background:var(--soft)}
.dsh-li>span:nth-child(2),.dsh-li>div{flex:1;min-width:0}
.dsh-li small{display:block;font-size:11px}
.dsh-li .chip{width:26px;height:26px;display:grid;place-items:center;padding:0;flex:none}
.dsh-li .av.sm{flex:none}
.dsh-al{margin:0;font-size:12px;display:flex;align-items:center;gap:6px;padding:6px 10px;background:var(--soft);border-left:3px solid var(--gold);border-radius:8px}
.dsh-chart{display:flex;align-items:flex-end;gap:8px;height:110px}
.dsh-chart .col{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;min-width:0}
.dsh-chart .stack{width:100%;max-width:34px;display:flex;flex-direction:column;border-radius:6px;overflow:hidden;min-height:2px}
.dsh-chart i,.dsh-leg i{display:block;min-height:0}
.pr{background:var(--gold)}.lt{background:#E3C363;opacity:.55}.ab{background:#B42318}
.dsh-chart .col small{font-size:10px}
.dsh-leg{display:flex;gap:12px;font-size:11px;color:var(--mut)}
.dsh-leg span{display:inline-flex;align-items:center;gap:5px}
.dsh-leg i{width:9px;height:9px;border-radius:3px}
.dsh-bar{display:grid;grid-template-columns:minmax(60px,110px) 1fr auto;align-items:center;gap:8px;font-size:12px}
.dsh-bar span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-bar>div{height:6px;background:var(--soft);border-radius:999px;overflow:hidden}
.dsh-bar i{display:block;height:100%;background:var(--gold);border-radius:999px}
.dsh-act{display:flex;gap:10px;align-items:flex-start;font-size:12px}
.dsh-act>div{min-width:0}
.dsh-act small{display:block;font-size:10.5px}
.dsh-tl{width:7px;height:7px;border-radius:50%;background:var(--gold);margin-top:5px;flex:none}
/* rows: stacked on narrow containers, side by side when there is room (follows the sidebar width) */
.dsh-row{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
.dsh-stack{display:flex;flex-direction:column;gap:12px;min-width:0}
.dsh-stack>.dsh-sec{flex:1}
@container dsh (min-width:760px){.dsh-row.a,.dsh-row.b{grid-template-columns:minmax(0,2fr) minmax(0,1fr)}.dsh-row.c{grid-template-columns:repeat(3,minmax(0,1fr))}}
@container dsh (min-width:560px) and (max-width:759px){.dsh-row.c{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container dsh (max-width:520px){.dsh-t .o{display:none}.dsh-kpis{grid-template-columns:repeat(2,1fr)}.dsh-chart{height:90px}}
`;