import React, { useState, useEffect, useMemo, useRef } from "react";
import * as L from "lucide-react";
import { CSS } from "./styles.js";
import { EMP, DOCS, HIRED } from "./seed.js";
import { pickExtra } from "./hris-extras.jsx";
import Attendance from "./Attendance.jsx";
import { BIO_DEFAULTS, dtr, workDate, stamp, ymd, unknownIds } from "./biometric.js";

/* Chef Lee HRIS — frontend demo (Vite + React + lucide-react). Data lives in localStorage; swap `useStore` for Laravel API calls. */
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const ACTIONS = ["view", "create", "edit", "delete", "approve", "export", "import"];
// local dates (toISOString is UTC and shows yesterday before 8 AM in the Philippines)
const today = ymd();
const plus = (d) => ymd(new Date(Date.now() + d * 864e5));
const EK = "employee-management:employee-directory";
// storage key -> [module id, sub id] used for navigation ("main" = module has no sub-page)
const dest = (k) => { const [m, s] = k.split(":"); return [m, s === "main" ? undefined : s]; };

/* ---------- Sidebar (removed: 201 Files, Document Management, Missing Requirements, Employment Contracts,
   Gov IDs, Onboarding, Training, Benefits, Document Tracking, Government Compliance -> now inside Employee Records) ---------- */
const M = (label, icon, group, subs = [], extra = {}) => ({ id: slug(label), label, icon, group, subs, ...extra });
const MODULES = [
  M("Dashboard", "LayoutDashboard", "Main Menu", [], { fixed: true }),
  M("Employee Management", "Users", "Human Resource", ["Employee Directory", "Other Employment Documents", "Document Checklist", "Birthdays"]),
  M("Attendance Management", "Clock", "Human Resource"),
  M("Schedule Management", "CalendarDays", "Human Resource", ["Work Schedules", "Shift Assignment", "Rest Days", "Holiday Management"]),
  M("Leave Management", "Plane", "Human Resource", ["Leave Applications", "Leave Balances", "Leave History"]),
  M("Payroll Management", "Wallet", "Human Resource", ["Salary Information", "Payroll Processing", "Payslips"], { restricted: true }),
  M("Recruitment", "UserSearch", "Human Resource", ["Job Vacancies", "Applicants", "Interview Records"]),
  M("Performance Management", "TrendingUp", "Human Resource", ["Performance Evaluations", "Performance Documents"]),
  M("Disciplinary Management", "Gavel", "Human Resource", ["Disciplinary Cases", "Disciplinary Documents"]),
  M("Memo Management", "FileText", "Human Resource", ["Memo Records"]),
  M("Employee Requests", "Inbox", "Human Resource", ["Requests", "Request Attachments"]),
  M("Separation Management", "DoorOpen", "Human Resource", ["Separation Records", "Separation Documents"]),
  M("Company Forms", "ClipboardList", "Administrative Assistant", ["Forms Library"]),
  M("Meeting Minutes", "NotebookPen", "Administrative Assistant"),
  M("Inventory", "Boxes", "Administrative Assistant"),
  M("Office Supplies", "Paperclip", "Administrative Assistant"),
  M("Suppliers & Purchasing", "Truck", "Administrative Assistant"),
  M("Department Checklists", "ListChecks", "Administrative Assistant"),
  M("Maintenance & Equipment", "Wrench", "Administrative Assistant"),
  M("Visitor Log", "DoorClosed", "Administrative Assistant"),
  M("Daily Tasks & Follow-Ups", "CheckSquare", "Administrative Assistant"),
  M("Bills & Payments", "Receipt", "Administrative Assistant"),
  M("Announcements", "Megaphone", "Communication"),
  M("Notifications", "Bell", "Communication", [], { fixed: true }),
  M("HR Analytics", "BarChart3", "Reports & Analytics", [], { fixed: true }),
  M("Reports", "Printer", "Reports & Analytics", [], { fixed: true }),
  M("User Management", "UserCog", "System", [], { adminOnly: true }),
  M("Roles & Permissions", "KeyRound", "System", [], { adminOnly: true, fixed: true }),
  M("Audit Logs", "ScrollText", "System", [], { adminOnly: true, fixed: true }),
  M("System Settings", "Settings", "System", [], { adminOnly: true, fixed: true }),
];

const DEPTS = ["ADMIN", "LKG", "FOH", "KITCHEN", "COMMISSARY", "MAINTENANCE", "UTILITY", "PART-TIME", "TRAINEE"];
const BR = ["Chef Lee Main", "Chef Lee Jr."];
const F = (key, label, type = "text", options) => ({ key, label, type, options });
const EMP_STATUS = ["Active/Employed", "Trainee", "Separated"];
const sc = (s) => ({ "Active/Employed": "Active", Trainee: "Pending", Separated: "Inactive", Submitted: "Completed", "Not Submitted": "Overdue", Incomplete: "Pending", Expired: "Overdue", Open: "Active", Closed: "Inactive", Rejected: "Overdue", Accepted: "Approved" }[s] || s);
const STATUS = ["Active", "Pending", "Approved", "Completed", "Overdue", "Inactive"];
const DEFAULT = [F("title", "Title"), F("ref", "Reference No."), F("owner", "Assigned To"), F("branch", "Branch", "select", BR), F("due", "Date", "date"), F("status", "Status", "select", STATUS), F("notes", "Notes", "textarea")];
const DOCSTAT = ["Submitted", "Pending", "Incomplete", "Not Submitted", "Expired"];
const PIPE = ["New Application", "Initial Screening", "For Interview", "Interview Completed", "For Assessment", "For Final Evaluation", "Accepted", "Rejected", "Withdrawn"];
const SCHEMAS = {
  "employee-management": [F("title", "Full Name"), F("ref", "Employee No. (Biometric ID)"), F("owner", "Position"), F("branch", "Branch", "select", BR), F("due", "Date Hired", "date"), F("status", "Status", "select", EMP_STATUS), F("notes", "Notes", "textarea"), { ...F("dept", "Department", "select", DEPTS), hidden: true }, { ...F("birth", "Birth Date", "date"), hidden: true }, { ...F("contact", "Contact No."), hidden: true }, { ...F("emergency", "Emergency Contact"), hidden: true }],
  "leave-management": [F("title", "Employee"), F("ref", "Leave Type"), F("owner", "Approver"), F("branch", "Branch", "select", BR), F("due", "Start Date", "date"), F("days", "Days", "number"), F("status", "Status", "select", ["Pending", "Approved", "Rejected", "Completed"]), F("notes", "Reason", "textarea")],
  "inventory": [F("title", "Item Name"), F("ref", "Category"), F("qty", "Current Stock", "number"), F("min", "Minimum", "number"), F("unit", "Unit"), F("branch", "Branch", "select", BR), F("due", "Date Added", "date"), F("status", "Status", "select", ["Active", "Inactive"]), F("notes", "Remarks", "textarea")],
  "employee-records": [F("title", "Employee"), F("ref", "Requirement"), F("owner", "Handled By"), F("branch", "Branch", "select", BR), F("due", "Expiry / Due", "date"), F("status", "Status", "select", DOCSTAT), F("notes", "Notes", "textarea")],
  "recruitment": [F("title", "Applicant / Vacancy"), F("ref", "Position"), F("owner", "Interviewer"), F("branch", "Branch", "select", BR), F("due", "Date / Deadline", "date"), F("status", "Stage / Status", "select", [...PIPE, "Open", "Closed", "On Hold"]), F("notes", "Notes / Qualifications", "textarea")],
  "payroll-management": [F("title", "Employee"), F("ref", "Employee No."), F("rate", "Salary Rate", "number"), F("type", "Salary Type", "select", ["Daily", "Monthly"]), F("branch", "Branch", "select", BR), F("due", "Effective Date", "date"), F("status", "Status", "select", ["Active", "Inactive"])],
  "meeting-minutes": [F("due", "Date", "date"), F("title", "What Was Discussed", "textarea")],
  "visitor-log": [F("title", "Visitor"), F("ref", "Company"), F("owner", "Person to Visit"), F("branch", "Purpose"), F("due", "Date", "date"), F("tin", "Time In", "time"), F("tout", "Time Out", "time")],
  "user-management": [F("title", "Name"), F("ref", "Email", "email"), F("owner", "Role", "select", ["Admin", "HR"]), F("status", "Status", "select", ["Active", "Inactive"])],
};
const schemaFor = (m, sub) => (m.id === "employee-management" && sub !== "employee-directory" ? SCHEMAS["employee-records"] : SCHEMAS[m.id]) || DEFAULT;

const EMPR = EMP.map((l) => l);
const TRAINEES = ["Abane, Sarah C."];
const CHECK_ROWS = EMPR.map(([n, p, d, docs], i) => ({ id: "c" + i, title: n, owner: p, dept: d, docs: docs ? docs.split(",") : [] }));
const EMP_ROWS = () => EMPR.map(([n, p, d], i) => ({ id: "s" + i, title: n, ref: "", owner: p, branch: "Chef Lee Main", due: HIRED[n] || "", status: TRAINEES.includes(n) ? "Trainee" : "Active/Employed", dept: d, birth: "" }));
const INIT_DATA = () => ({
  [EK]: EMP_ROWS(), "employee-records:document-checklist": CHECK_ROWS,
  "leave-management:leave-applications": [{ id: "l1", title: "Sample Employee", ref: "Sick Leave", owner: "HR Manager", branch: "Chef Lee Jr.", due: plus(3), days: 1, status: "Pending" }],
  "inventory:main": [{ id: "i1", title: "Gochujang 2kg", ref: "Sauces", qty: 4, min: 10, unit: "pack", branch: "Chef Lee Main", due: today, status: "Active" }, { id: "i2", title: "Kimchi tubs", ref: "Prep", qty: 3, min: 8, unit: "tub", branch: "Chef Lee Jr.", due: today, status: "Active" }],
  "bills-payments:main": [{ id: "b1", title: "Electricity bill", ref: "BILL-12", owner: "Admin", branch: "Chef Lee Main", due: plus(4), status: "Pending" }],
});
const DEFAULT_PERMS = Object.fromEntries(MODULES.filter((m) => !m.adminOnly).map((m) => [m.id, m.restricted ? [] : m.fixed ? ["view", "export"] : ["view", "create", "edit", "export", "import", "approve"]]));
const INIT_USERS = [{ id: "u1", title: "Sarah Admin", ref: "admin@chef-lee.ph", owner: "Admin", status: "Active" }, { id: "u2", title: "Hana HR", ref: "hr@chef-lee.ph", owner: "HR", status: "Active" }];

function useStore(key, init) {
  const [v, setV] = useState(() => { try { const s = localStorage.getItem("cl:" + key); return s ? JSON.parse(s) : init; } catch { return init; } });
  useEffect(() => { try { localStorage.setItem("cl:" + key, JSON.stringify(v)); } catch {} }, [key, v]);
  return [v, setV];
}
const Icon = ({ n, ...p }) => { const C = L[n] || L.Circle; return <C size={18} {...p} />; };
const q2 = (c) => `"${String(c ?? "").replace(/"/g, '""')}"`;
const toCSV = (rows, fs) => [fs.map((f) => f.label), ...rows.map((r) => fs.map((f) => r[f.key] ?? ""))].map((r) => r.map(q2).join(",")).join("\n");
const parseCSV = (t) => t.trim().split(/\r?\n/).map((l) => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"')));
const download = (name, text, type = "text/csv") => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); };

/* ================== APP ================== */
export default function App() {
  const [session, setSession] = useStore("session", null);
  const [theme, setTheme] = useStore("theme", "light");
  const [users, setUsers] = useStore("users", INIT_USERS);
  const [perms, setPerms] = useStore("perms", DEFAULT_PERMS);
  const [data, setData] = useStore("data", INIT_DATA());
  const [audit, setAudit] = useStore("audit", []);
  const [read, setRead] = useStore("read", []);
  const [toast, setToast] = useState(null);
  useEffect(() => { document.documentElement.style.colorScheme = theme; document.body.style.background = theme === "dark" ? "#18181b" : "#fff"; }, [theme]);
  // one-time migrations for data saved by older versions
  useEffect(() => { try { if (localStorage.getItem("cl:mig-v4")) return; localStorage.setItem("cl:mig-v4", "1");
    setData((d) => ({ ...INIT_DATA(), ...d, [EK]: (d[EK] || EMP_ROWS()).map((r) => ({ birth: "", ref: "", ...r })) })); } catch {} }, []);
  useEffect(() => { try { if (localStorage.getItem("cl:mig-v5")) return; localStorage.setItem("cl:mig-v5", "1");
    setData((d) => (d[EK] ? { ...d, [EK]: d[EK].map((r) => (r.due ? r : { ...r, due: HIRED[r.title] || "" })) } : d)); } catch {} }, []);
  const notify = (msg, bad) => { setToast({ msg, bad }); setTimeout(() => setToast(null), 2800); };
  const log = (action) => setAudit((a) => [{ at: new Date().toLocaleString(), who: session?.title || "System", action }, ...a].slice(0, 300));
  const ctx = { session, users, setUsers, perms, setPerms, data, setData, audit, log, notify, read, setRead, theme, setTheme };
  return (
    <div className={`cl ${theme}`}>
      <style>{CSS}</style>
      {session ? <Shell {...ctx} out={() => { log("Logged out"); setSession(null); }} /> : <Login users={users} onLogin={(u) => { setSession(u); setAudit((a) => [{ at: new Date().toLocaleString(), who: u.title, action: "User login" }, ...a]); }} />}
      {toast && <div className={`toast ${toast.bad ? "bad" : ""}`}>{toast.bad ? <L.AlertCircle size={16} /> : <L.CheckCircle2 size={16} />} {toast.msg}</div>}
    </div>
  );
}

function Login({ users, onLogin }) {
  const [email, setEmail] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState("");
  const submit = (e) => { e.preventDefault(); const u = users.find((x) => x.ref.toLowerCase() === email.trim().toLowerCase()); if (!u || pw !== "chef123") return setErr("Email or password is incorrect."); if (u.status !== "Active") return setErr("This account is inactive. Ask an Admin to reactivate it."); onLogin(u); };
  return (
    <div className="portal">
      <section className="portal-l"><b className="brand">Chef Lee <span>셰프 리</span></b>
        <div><h1>Employee portal</h1><p>Records, schedules, documents and daily admin work for Chef Lee Main and Chef Lee Jr. in one place.</p></div><small>Authorized employees only. Activity is logged.</small></section>
      <section className="portal-r"><form className="lcard" onSubmit={submit}>
        <h2>Sign in</h2><p className="muted">Demo: admin@chef-lee.ph or hr@chef-lee.ph, password chef123</p>
        <label>Email<input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required autoFocus /></label>
        <label>Password<input value={pw} onChange={(e) => setPw(e.target.value)} type="password" required /></label>
        {err && <div className="err">{err}</div>}<button className="btn">Sign in</button>
        <p className="muted small">Forgot your password? Ask an Admin to reset it.</p></form></section>
    </div>
  );
}

/* ================== SHELL ================== */
function Shell(p) {
  const { session, perms, theme, setTheme, out } = p;
  const isAdmin = session.owner === "Admin";
  const [nq, setNq] = useState("");
  const can = (id, a = "view") => isAdmin || (perms[id] || []).includes(a);
  const visible = MODULES.filter((m) => (m.adminOnly ? isAdmin : can(m.id)) && m.label.toLowerCase().includes(nq.toLowerCase()));
  const [active, setActive] = useState({ mod: "dashboard", sub: null });
  const [expanded, setExpanded] = useState(null), [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useStore("sidebar-collapsed", false);
  const toggle = () => (window.innerWidth <= 860 ? setDrawer(!drawer) : setCollapsed(!collapsed));
  const groups = [...new Set(visible.map((m) => m.group))];
  const mod = MODULES.find((m) => m.id === active.mod);
  const allowed = mod && (mod.adminOnly ? isAdmin : can(mod.id));
  const alerts = useAlerts(p.data);
  const unread = alerts.filter((a) => !p.read.includes(a.id)).length;
  const click = (m) => { if (m.subs.length) setExpanded(expanded === m.id ? null : m.id); else { setActive({ mod: m.id, sub: null }); setDrawer(false); } };
  // jump to any module / sub-page (used by clickable dashboard cards and alerts)
  const go = (id, sub) => {
    const m = MODULES.find((x) => x.id === id);
    if (!m) return;
    const subLabel = m.subs.find((s) => slug(s) === sub);
    setActive({ mod: id, sub: sub || null, subLabel });
    if (sub) setExpanded(id);
    setDrawer(false);
  };
  const cn = (a) => can(mod.id, a);
  const Extra = mod && pickExtra(mod.id === "employee-management" && active.sub === "birthdays" ? "employee-records" : mod.id, active.sub);
  return (
    <div className={`shell ${collapsed ? "col" : ""}`}>
      <aside className={`side ${drawer ? "open" : ""}`}>
        <div className="side-h"><b className="brand"><span className="logo">C</span>Chef Lee <span>HRIS</span></b><button className="burger x" onClick={() => setDrawer(false)}><L.X size={18} /></button></div>
        <div className="sq"><L.Search size={14} /><input placeholder="Search menu" value={nq} onChange={(e) => setNq(e.target.value)} /></div>
        <nav>{groups.map((g) => <div key={g}><div className="grp">{g}</div>
          {visible.filter((m) => m.group === g).map((m) => (
            <div key={m.id}>
              <button className={`nav ${active.mod === m.id ? "on" : ""}`} onClick={() => click(m)}>
                <Icon n={m.icon} /><span>{m.label}</span>
                {m.id === "notifications" && unread > 0 && <em className="dot">{unread}</em>}
                {m.subs.length > 0 && <L.ChevronDown size={14} className={expanded === m.id ? "rot" : ""} />}
              </button>
              {expanded === m.id && <div className="subs">{m.subs.map((s) => <button key={s} className={`sub ${active.mod === m.id && active.sub === slug(s) ? "on" : ""}`} onClick={() => { setActive({ mod: m.id, sub: slug(s), subLabel: s }); setDrawer(false); }}>{s}</button>)}</div>}
            </div>))}</div>)}</nav>
        <div className="me card"><div className="av">{session.title[0]}</div><div><b>{session.title}</b><small>{session.owner} · {session.ref}</small></div>
          <button className="icon" title="Log out" onClick={out}><L.LogOut size={16} /></button></div>
      </aside>
      <main className="main">
        <header className="top"><button className="burger" title="Show or hide menu" onClick={toggle}><L.Menu size={20} /></button>
          <h1>{active.subLabel || mod?.label}</h1><div className="grow" />
          <button className="icon" title="Toggle theme" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <L.Sun size={18} /> : <L.Moon size={18} />}</button>
          <button className="icon" title="Notifications" onClick={() => go("notifications")}><L.Bell size={18} />{unread > 0 && <em className="dot">{unread}</em>}</button></header>
        <div className="body">
          {!allowed ? <div className="card empty"><L.Lock size={28} /><h3>Access denied</h3><p>Your role has no permission for this module. Ask an Admin to update it in Roles & Permissions.</p></div>
            : mod.id === "dashboard" ? <Dashboard {...p} alerts={alerts} go={go} />
            : mod.id === "notifications" ? <Notifs {...p} alerts={alerts} go={go} />
            : mod.id === "roles-permissions" ? <Roles {...p} />
            : mod.id === "audit-logs" ? <Audit audit={p.audit} />
            : mod.id === "system-settings" ? <Settings {...p} />
            : mod.id === "hr-analytics" || mod.id === "reports" ? <Reports {...p} reportsOnly={mod.id === "reports"} />
            : mod.id === "employee-management" && active.sub === "document-checklist" ? <Checklist {...p} can={cn} />
            : mod.id === "attendance-management" ? <Attendance {...p} can={cn} />
            : Extra ? <Extra {...p} mod={mod} sub={active.sub} can={cn} />
            : <ModulePage key={mod.id + active.sub} {...p} mod={mod} sub={active.sub || "main"} can={cn} />}
        </div>
      </main>
    </div>
  );
}

/* ================== DERIVED ================== */
const allRows = (data) => Object.entries(data).flatMap(([k, v]) => (Array.isArray(v) ? v.map((r) => ({ ...r, _k: k })) : []));
function useAlerts(data) {
  return useMemo(() => {
    const out = [], rows = allRows(data), now = new Date();
    rows.forEach((r) => {
      if (r._k.startsWith("inventory") && Number(r.qty) <= Number(r.min)) out.push({ id: "lo" + r.id + r._k, t: `Low stock: ${r.title} (${r.qty}/${r.min})`, lvl: "bad", to: ["inventory"] });
      if (r._k.includes("leave-applications") && r.status === "Pending") out.push({ id: "lv" + r.id, t: `Pending leave: ${r.title}`, lvl: "warn", to: ["leave-management", "leave-applications"] });
      if (r._k.includes("other-employment-documents") && ["Expired", "Incomplete"].includes(r.status)) out.push({ id: "er" + r.id, t: `${r.status} requirement: ${r.ref} (${r.title})`, lvl: "warn", to: ["employee-management", "other-employment-documents"] });
      if (r._k.startsWith("bills") && r.due <= plus(7) && r.status !== "Completed") out.push({ id: "bl" + r.id, t: `Bill due ${r.due}: ${r.title}`, lvl: "warn", to: ["bills-payments"] });
      if (r._k === EK && r.birth) { const d = new Date(r.birth), n = new Date(now.getFullYear(), d.getMonth(), d.getDate()), diff = Math.round((n - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); if (diff >= 0 && diff <= 7) out.push({ id: "bd" + r.id + now.getFullYear(), t: `Birthday ${diff === 0 ? "today" : "in " + diff + " days"}: ${r.title}`, lvl: "warn", to: ["employee-management", "birthdays"] }); }
      if (r.status === "Overdue") out.push({ id: "od" + r.id + r._k, t: `Overdue: ${r.title}`, lvl: "bad", to: dest(r._k) });
    });
    const logs = data["bio:logs"] || [];
    if (logs.length) {
      const cfg = { ...BIO_DEFAULTS, ...(data["bio:config"] || {}) }, emps = data[EK] || [], wd = workDate(stamp(), cfg.cutoff);
      const leaves = (data["leave-management:leave-applications"] || []).filter((l) => l.status === "Approved");
      const miss = dtr({ logs, employees: emps, from: wd, to: wd, cfg, leaves }).filter((r) => r.status === "No punch").length;
      if (miss) out.push({ id: "att" + wd, t: `${miss} employees have no punch today`, lvl: "warn", to: ["attendance-management"] });
      const unk = unknownIds(logs, emps).length;
      if (unk) out.push({ id: "unk" + unk, t: `${unk} unrecognised biometric ID(s): assign them to employees`, lvl: "warn", to: ["attendance-management"] });
    }
    return out;
  }, [data]);
}

/* ================== DASHBOARD ================== */
function Bars({ items, color = "var(--red)" }) {
  const max = Math.max(1, ...items.map((i) => i[1]));
  return <div className="bars">{items.length === 0 && <p className="muted">No data yet.</p>}{items.map(([k, v]) => <div key={k} className="bar"><span>{k}</span><div><i style={{ width: (v / max) * 100 + "%", background: color }} /></div><b>{v}</b></div>)}</div>;
}
const count = (arr, f) => Object.entries(arr.reduce((a, r) => { const k = f(r) || "—"; a[k] = (a[k] || 0) + 1; return a; }, {}));
const initials = (n = "") => n.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

function DashPanel({ title, count, to, go, children }) {
  return (
    <div className="card">
      <div className="ch click" onClick={() => go(...to)}>
        <h3>{title} <span className="badge Overdue">{count}</span></h3>
        <span className="muted">View all <L.ChevronRight size={13} /></span>
      </div>
      {children}
    </div>
  );
}
function DashRow({ title, sub, right, to, go }) {
  return (
    <div className="li click" onClick={() => go(...to)}>
      <span className="av sm">{initials(title)}</span>
      <div><b>{title}</b><small className="muted">{sub}</small></div>
      {right && <span className="pill">{right}</span>}
    </div>
  );
}

function Dashboard({ data, alerts, session, go }) {
  const emps = data[EK] || [];
  const leaves = (data["leave-management:leave-applications"] || []).filter((l) => l.status === "Pending");
  const stock = (data["inventory:main"] || []).filter((r) => Number(r.qty) <= Number(r.min));
  const bills = (data["bills-payments:main"] || []).filter((r) => r.due <= plus(7) && r.status !== "Completed");
  const present = new Set((data["bio:logs"] || []).filter((l) => l.ts.slice(0, 10) === today).map((l) => l.no)).size;
  const hr = new Date().getHours(), hello = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";

  const urgent = alerts.filter((a) => a.lvl === "bad");
  const top = [...urgent, ...alerts.filter((a) => a.lvl !== "bad")].slice(0, 6);

  const kpis = [
    ["Employees", emps.length, "Users", `${emps.filter((e) => e.status === "Active/Employed").length} active`, ["employee-management", "employee-directory"]],
    ["Punched in today", present, "CalendarCheck", "from biometric logs", ["attendance-management"]],
    ["Pending leave", leaves.length, "Plane", "awaiting approval", ["leave-management", "leave-applications"]],
    ["Alerts", alerts.length, "Bell", `${urgent.length} urgent`, ["notifications"]],
  ];

  const nothing = !top.length && !leaves.length && !stock.length && !bills.length;

  return (<>
    <div className="greet"><h2>{hello}, {session.title.split(" ")[0]}</h2>
      <span className="muted">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span></div>

    <div className="card kpis">
      {kpis.map(([l, v, i, sub, to]) => (
        <div key={l} className="kpi click" role="button" tabIndex={0} onClick={() => go(...to)} onKeyDown={(e) => e.key === "Enter" && go(...to)}>
          <div className="kl"><span className="chip"><Icon n={i} size={16} /></span>{l}</div>
          <b>{v}</b><span className="pill">{sub}</span>
        </div>))}
    </div>

    {nothing && <div className="card empty"><L.CheckCircle2 size={28} /><h3>All clear</h3><p>Nothing needs your attention right now.</p></div>}

    <div className="dgrid">
      {top.length > 0 && (
        <DashPanel title="Needs attention" count={alerts.length} to={["notifications"]} go={go}>
          {top.map((a) => <p key={a.id} className={`al ${a.lvl} click`} onClick={() => go(...(a.to || ["notifications"]))}>{a.t}</p>)}
        </DashPanel>)}
      {leaves.length > 0 && (
        <DashPanel title="Leave to approve" count={leaves.length} to={["leave-management", "leave-applications"]} go={go}>
          {leaves.slice(0, 4).map((l) => <DashRow key={l.id} go={go} title={l.title} sub={`${l.ref} · ${l.days || 1} day(s)`} right={l.due} to={["leave-management", "leave-applications"]} />)}
        </DashPanel>)}
    </div>

    <div className="dgrid b">
      {stock.length > 0 && (
        <DashPanel title="Low stock" count={stock.length} to={["inventory"]} go={go}>
          {stock.slice(0, 4).map((r) => <DashRow key={r.id} go={go} title={r.title} sub={r.branch} right={`${r.qty}/${r.min} ${r.unit || ""}`} to={["inventory"]} />)}
        </DashPanel>)}
      {bills.length > 0 && (
        <DashPanel title="Bills due this week" count={bills.length} to={["bills-payments"]} go={go}>
          {bills.slice(0, 4).map((r) => <DashRow key={r.id} go={go} title={r.title} sub={r.ref || r.branch} right={r.due} to={["bills-payments"]} />)}
        </DashPanel>)}
    </div>
  </>);
}

const arrange = (rows, { k, d }, order) => {
  const a = [...rows];
  if (k) return a.sort((x, y) => String(x[k] ?? "").localeCompare(String(y[k] ?? ""), undefined, { numeric: true }) * d);
  if (order === "dept") return a.sort((x, y) => DEPTS.indexOf(x.dept) - DEPTS.indexOf(y.dept) || String(x.title).localeCompare(String(y.title)));
  return a;
};
function DeptControls({ dept, setDept, order, setOrder }) {
  return <><select value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select>
    <select value={order} onChange={(e) => setOrder(e.target.value)}><option value="entry">Data entry order</option><option value="dept">By department (A–Z)</option></select></>;
}
function Checklist({ data, setData, can, log }) {
  const key = "employee-records:document-checklist", rows = data[key] ?? CHECK_ROWS;
  const [q, setQ] = useState(""), [dept, setDept] = useState(""), [order, setOrder] = useState("entry");
  const list = arrange(rows.filter((r) => (!dept || r.dept === dept) && r.title.toLowerCase().includes(q.toLowerCase())), { k: null, d: 1 }, order);
  const toggle = (r, id) => { if (!can("edit")) return; const docs = r.docs.includes(id) ? r.docs.filter((x) => x !== id) : [...r.docs, id]; setData({ ...data, [key]: rows.map((x) => (x.id === r.id ? { ...x, docs } : x)) }); log(`Checklist ${id} updated for ${r.title}`); };
  const exp = () => download("document-checklist.csv", [["Name", "Department", "Position", ...DOCS.map((d) => d[1])], ...list.map((r) => [r.title, r.dept, r.owner, ...DOCS.map((d) => (r.docs.includes(d[0]) ? "Yes" : ""))])].map((r) => r.map(q2).join(",")).join("\n"));
  return (<>
    <div className="bar-t"><div className="search"><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <DeptControls dept={dept} setDept={setDept} order={order} setOrder={setOrder} /><div className="grow" />
      {can("export") && <button className="btn ghost" onClick={exp}><L.Download size={15} /> Export CSV</button>}</div>
    <div className="card tbl check"><table><thead><tr><th>Name</th><th>Position</th>{DOCS.map(([id, l]) => <th key={id} className="dc">{l}</th>)}<th>Done</th></tr></thead><tbody>
      {list.map((r, i) => <React.Fragment key={r.id}>
        {order === "dept" && r.dept !== list[i - 1]?.dept && <tr className="grp-r"><td colSpan={DOCS.length + 3}>{r.dept}</td></tr>}
        <tr><td>{r.title}</td><td className="muted">{r.owner}</td>
          {DOCS.map(([id]) => <td key={id} className="dc"><button className={`tick ${r.docs.includes(id) ? "y" : ""}`} onClick={() => toggle(r, id)} title={can("edit") ? "Click to toggle" : "View only"}>{r.docs.includes(id) && <L.Check size={13} />}</button></td>)}
          <td><span className={`badge ${r.docs.length === DOCS.length ? "Completed" : r.docs.length ? "Pending" : "Overdue"}`}>{r.docs.length}/{DOCS.length}</span></td></tr></React.Fragment>)}
      {!list.length && <tr><td colSpan={DOCS.length + 3} className="muted pad">No employees match.</td></tr>}</tbody></table></div>
    <p className="muted">Click a box to mark a document as received. Red 0/16 means nothing is on file yet.</p></>);
}

/* ================== GENERIC MODULE PAGE ================== */
function ModulePage({ mod, sub, data, setData, can, log, notify }) {
  const key = `${mod.id}:${sub}`, fs = schemaFor(mod, sub);
  const rows = data[key] || [];
  const [q, setQ] = useState(""), [st, setSt] = useState(""), [sort, setSort] = useState({ k: null, d: 1 }), [pg, setPg] = useState(0), [dept, setDept] = useState(""), [order, setOrder] = useState("entry"), [per, setPer] = useState(10);
  const [edit, setEdit] = useState(null), [del, setDel] = useState(null), [imp, setImp] = useState(null);
  const fileRef = useRef();
  const save = (next, msg) => { setData({ ...data, [key]: next }); log(`${msg} (${mod.label}/${sub})`); notify(msg); };
  const hasDept = rows.some((r) => r.dept), hasSt = fs.some((f) => f.key === "status");
  const list = arrange(rows.filter((r) => (!st || r.status === st) && (!dept || r.dept === dept) && JSON.stringify(r).toLowerCase().includes(q.toLowerCase())), sort, order);
  const pages = Math.ceil(list.length / per) || 1, view = list.slice(pg * per, pg * per + per);
  const firstKey = fs[0].key;
  const submit = (e) => { e.preventDefault(); const r = edit; if (!String(r[firstKey] ?? "").trim()) return notify("The first field is required.", true);
    if (r.id) save(rows.map((x) => (x.id === r.id ? r : x)), "Record updated"); else save([...rows, { ...r, id: "r" + Date.now() }], "Record added"); setEdit(null); };
  const dupKey = fs.find((f) => f.key === "ref") ? "ref" : "title";
  const onFile = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    if (!/\.csv$/i.test(f.name)) return notify("Use a .csv file. Excel users: save as CSV first.", true);
    const body = parseCSV(await f.text()).slice(1).filter((r) => r.some(Boolean));
    const recs = body.map((r) => Object.fromEntries(fs.map((x, i) => [x.key, r[i] ?? ""])));
    const seen = new Set(rows.map((r) => String(r[dupKey] ?? "").toLowerCase()));
    setImp(recs.map((r) => ({ ...r, _err: !r[firstKey] ? "Missing required field" : r[dupKey] && seen.has(String(r[dupKey]).toLowerCase()) ? "Duplicate" : "" }))); };
  const th = (f) => <th key={f.key} onClick={() => setSort({ k: f.key, d: sort.k === f.key ? -sort.d : 1 })} title="Click to sort A–Z / Z–A">{f.label}{sort.k === f.key && (sort.d > 0 ? " ▲" : " ▼")}</th>;
  const cols = fs.filter((f) => f.type !== "textarea" && !f.hidden);
  const meet = mod.id === "meeting-minutes";
  return (<>
    <div className="bar-t">
      <div className="search"><L.Search size={15} /><input placeholder="Search records" value={q} onChange={(e) => { setQ(e.target.value); setPg(0); }} /></div>
      {hasSt && <select value={st} onChange={(e) => { setSt(e.target.value); setPg(0); }}><option value="">All statuses</option>{(fs.find((f) => f.key === "status")?.options || STATUS).map((s) => <option key={s}>{s}</option>)}</select>}
      {hasDept && <DeptControls dept={dept} setDept={(v) => { setDept(v); setPg(0); }} order={order} setOrder={(v) => { setOrder(v); setSort({ k: null, d: 1 }); setPg(0); }} />}
      <div className="grow" />
      {can("import") && !meet && <button className="btn ghost" onClick={() => fileRef.current.click()}><L.Upload size={15} /> Import CSV</button>}
      {can("export") && <button className="btn ghost" onClick={() => { download(`${key}.csv`, toCSV(list, key === EK ? cols : fs)); log(`Exported ${key}`); }}><L.Download size={15} /> Export CSV</button>}
      {can("create") && <button className="btn" onClick={() => setEdit({ status: fs.find((f) => f.key === "status")?.options?.[0] || "Pending", branch: fs.find((f) => f.key === "branch")?.options ? "Chef Lee Main" : "", due: today })}><L.Plus size={15} /> Add record</button>}
      <input ref={fileRef} type="file" accept=".csv" hidden onChange={onFile} />
    </div>
    <div className="card tbl"><table><thead><tr>{cols.map(th)}<th>Actions</th></tr></thead><tbody>
      {view.map((r, i) => <React.Fragment key={r.id}>{hasDept && !sort.k && order === "dept" && r.dept !== view[i - 1]?.dept && <tr className="grp-r"><td colSpan={cols.length + 1}>{r.dept || "No department"}</td></tr>}
        <tr>{cols.map((f) => <td key={f.key} style={f.key === "title" && meet ? { whiteSpace: "normal", maxWidth: 420 } : null}>{f.key === "status" ? (r.status ? <span className={`badge ${sc(r.status)}`}>{r.status}</span> : null) : f.key === "title" && meet ? String(r.title).slice(0, 120) + (r.title.length > 120 ? "…" : "") : r[f.key]}</td>)}
        <td className="act">{can("edit") && <button className="icon" title="Edit" onClick={() => setEdit(r)}><L.Pencil size={15} /></button>}
          {can("approve") && hasSt && r.status === "Pending" && <button className="icon" title="Approve" onClick={() => save(rows.map((x) => (x.id === r.id ? { ...x, status: "Approved" } : x)), "Record approved")}><L.Check size={15} /></button>}
          {can("delete") && <button className="icon" title="Delete" onClick={() => setDel(r)}><L.Trash2 size={15} /></button>}</td></tr></React.Fragment>)}
      {view.length === 0 && <tr><td colSpan={cols.length + 1} className="muted pad">No records found. {can("create") ? "Add a record to get started." : ""}</td></tr>}
    </tbody></table></div>
    <div className="pager"><span className="muted">{list.length} records</span><select className="per" value={per} onChange={(e) => { setPer(+e.target.value); setPg(0); }}><option value={10}>10 / page</option><option value={25}>25 / page</option><option value={9999}>Show all</option></select><button className="icon" disabled={pg === 0} onClick={() => setPg(pg - 1)}><L.ChevronLeft size={16} /></button><span>{pg + 1} / {pages}</span><button className="icon" disabled={pg + 1 >= pages} onClick={() => setPg(pg + 1)}><L.ChevronRight size={16} /></button></div>
    {edit && <Modal title={edit.id ? "Edit record" : "Add record"} close={() => setEdit(null)}><form onSubmit={submit} className="form">
      {fs.map((f) => <label key={f.key}>{f.label}{f.type === "select" ? <select value={edit[f.key] || ""} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
        : f.type === "textarea" ? <textarea rows={meet ? 8 : 3} value={edit[f.key] || ""} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })} />
        : <input type={f.type} value={edit[f.key] ?? ""} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })} />}</label>)}
      <button className="btn">Save record</button></form></Modal>}
    {del && <Modal title="Delete record?" close={() => setDel(null)}><p>"{String(del.title).slice(0, 60)}" will be permanently removed.</p><div className="row"><button className="btn ghost" onClick={() => setDel(null)}>Cancel</button><button className="btn" onClick={() => { save(rows.filter((x) => x.id !== del.id), "Record deleted"); setDel(null); }}>Delete</button></div></Modal>}
    {imp && <Modal title="Import preview" close={() => setImp(null)} wide><p className="muted">Columns are matched by position to: {fs.map((f) => f.label).join(", ")}.</p>
      <div className="tbl small"><table><thead><tr>{cols.map((f) => <th key={f.key}>{f.label}</th>)}<th>Check</th></tr></thead><tbody>{imp.slice(0, 10).map((r, i) => <tr key={i}>{cols.map((f) => <td key={f.key}>{r[f.key]}</td>)}<td>{r._err ? <span className="badge Overdue">{r._err}</span> : <span className="badge Approved">OK</span>}</td></tr>)}</tbody></table></div>
      <p>{imp.filter((r) => !r._err).length} valid · {imp.filter((r) => r._err).length} skipped</p>
      <div className="row"><button className="btn ghost" onClick={() => setImp(null)}>Cancel</button><button className="btn" onClick={() => { const ok = imp.filter((r) => !r._err).map(({ _err, ...r }, i) => ({ ...r, id: "i" + Date.now() + i })); save([...rows, ...ok], `Imported ${ok.length} records`); setImp(null); }}>Confirm import</button></div></Modal>}
  </>);
}
const Modal = ({ title, close, children, wide }) => <div className="scrim" onClick={close}><div className={`modal card ${wide ? "wide" : ""}`} onClick={(e) => e.stopPropagation()}><div className="mh"><h3>{title}</h3><button className="icon" onClick={close}><L.X size={16} /></button></div>{children}</div></div>;

/* ================== SPECIAL PAGES ================== */
function Notifs({ alerts, read, setRead, go }) {
  const open = (a) => { if (!read.includes(a.id)) setRead([...read, a.id]); if (a.to && go) go(...a.to); };
  return <div className="card"><div className="mh"><h3>Notification center</h3><button className="btn ghost" onClick={() => setRead(alerts.map((a) => a.id))}>Mark all read</button></div>
    {alerts.length === 0 && <p className="muted">No notifications.</p>}
    {alerts.map((a) => <p key={a.id} className={`al ${a.lvl} click ${read.includes(a.id) ? "rd" : ""}`} onClick={() => open(a)}>{a.t}</p>)}</div>;
}
function Roles({ perms, setPerms, log }) {
  const mods = MODULES.filter((m) => !m.adminOnly);
  const tog = (id, a) => { const c = perms[id] || []; setPerms({ ...perms, [id]: c.includes(a) ? c.filter((x) => x !== a) : [...c, a] }); log(`Changed HR permission ${id}:${a}`); };
  return <div className="card tbl"><p className="muted pad">Admin always has full access. Tick what HR users may do in each module.</p>
    <table><thead><tr><th>Module (HR role)</th>{ACTIONS.map((a) => <th key={a}>{a}</th>)}</tr></thead><tbody>
      {mods.map((m) => <tr key={m.id}><td>{m.label}</td>{ACTIONS.map((a) => <td key={a}><input type="checkbox" checked={(perms[m.id] || []).includes(a)} onChange={() => tog(m.id, a)} /></td>)}</tr>)}</tbody></table></div>;
}
const Audit = ({ audit }) => <div className="card tbl"><table><thead><tr><th>When</th><th>User</th><th>Action</th></tr></thead><tbody>{audit.map((a, i) => <tr key={i}><td>{a.at}</td><td>{a.who}</td><td>{a.action}</td></tr>)}{!audit.length && <tr><td colSpan={3} className="muted pad">No activity logged yet.</td></tr>}</tbody></table></div>;
function Settings({ theme, setTheme, notify }) {
  const [c, setC] = useStore("company", { name: "Chef Lee Korean Restaurant", branches: "Chef Lee Main, Chef Lee Jr.", schedIn: "08:00", schedOut: "17:00", device: "" });
  return <div className="card form"><h3>Company information</h3>
    <label>Company name<input value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></label>
    <label>Branches<input value={c.branches} onChange={(e) => setC({ ...c, branches: e.target.value })} /></label>
    <p className="muted">Biometric scanner and work schedule are set in Attendance Management → Devices & sync.</p>
    <label>Theme<select value={theme} onChange={(e) => { setTheme(e.target.value); notify("Theme saved"); }}><option>light</option><option>dark</option></select></label></div>;
}
function Reports({ data, reportsOnly }) {
  const all = allRows(data).filter((r) => !r._k.includes("drive") && !r._k.startsWith("bio:"));
  const keys = Object.keys(data).filter((k) => Array.isArray(data[k]) && data[k].length && !k.includes("drive") && !k.startsWith("bio:"));
  const [from, setFrom] = useState(""), [to, setTo] = useState("");
  const gen = (k) => { const rows = data[k].filter((r) => (!from || (r.due || r.date || "") >= from) && (!to || (r.due || r.date || "") <= to)); download(`report-${k}.csv`, toCSV(rows, k === EK ? SCHEMAS["employee-management"].filter((f) => !f.hidden && f.type !== "textarea") : DEFAULT)); };
  const emps = data[EK] || [];
  return (<>
    {!reportsOnly && <><div className="grid2"><div className="card"><h3>Employees by department</h3><Bars items={count(emps, (r) => r.dept)} /></div><div className="card"><h3>Employees by branch</h3><Bars items={count(emps, (r) => r.branch)} color="var(--ink)" /></div></div>
      <div className="grid2"><div className="card"><h3>Employees by status</h3><Bars items={count(emps, (r) => r.status)} /></div><div className="card"><h3>Records by module</h3><Bars items={count(all, (r) => r._k.split(":")[0])} color="var(--ink)" /></div></div></>}
    {reportsOnly && <div className="card"><div className="bar-t"><label>From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label><label>To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label><button className="btn ghost" onClick={() => window.print()}><L.Printer size={15} /> Print</button></div>
      {keys.length === 0 && <p className="muted">No records yet.</p>}
      {keys.map((k) => <p key={k} className="al"><span>{k} — {data[k].length} records</span><button className="btn ghost" onClick={() => gen(k)}><L.Download size={14} /> CSV</button></p>)}</div>}
  </>);
}