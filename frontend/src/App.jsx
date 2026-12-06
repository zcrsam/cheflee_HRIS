import React, { useState, useEffect, useMemo } from "react";
import * as L from "lucide-react";
import { CSS } from "./styles.js";
import { HIRED } from "./seed.js";
import { pickExtra } from "./hris-extras.jsx";
import Sidebar, { slug } from "./Sidebar.jsx";
import Attendance, { DAYS as WEEKDAYS } from "./Attendance.jsx";
import WorkSchedules from "./ScheduleManagement/WorkSchedules.jsx";
import RestDays from "./ScheduleManagement/RestDays.jsx";
import Supplies from "./Supplies.jsx";
import { SCHED_CSS } from "./ScheduleManagement/ScheduleCommon.jsx";
import Payroll from "./Payroll.jsx";
import Dashboard, { DASH_CSS } from "./Dashboard.jsx";
import Login, { LOGIN_CSS } from "./Login.jsx";
import logo from "./logo.js";
import { BIO_DEFAULTS, dtr, workDate, stamp, unknownIds } from "./biometric.js";
import { apiEmployees, fromApi } from "./api.js";
// shared helpers + the generic table page
import { today, plus, EK, DEFAULT, sc, EMP_ROWS, CHECK_ROWS, Modal, download, toCSV } from "./EmployeeManagement/Common.jsx";
import ModulePage from "./EmployeeManagement/ModulePage.jsx";
// Employee Management pages (one file each)
import EmployeeDirectory, { EMPLOYEE_FIELDS } from "./EmployeeManagement/EmployeeDirectory.jsx";
import OtherEmploymentDocuments from "./EmployeeManagement/OtherEmploymentDocuments.jsx";
import DocumentChecklist from "./EmployeeManagement/DocumentChecklist.jsx";
import Birthdays from "./EmployeeManagement/Birthdays.jsx";

/* Chef Lee HRIS — frontend demo (Vite + React + lucide-react). Data lives in localStorage; swap `useStore` for Laravel API calls. */
const ACTIONS = ["view", "create", "edit", "delete", "approve", "export", "import"];
// storage key -> [module id, sub id] used for navigation ("main" = module has no sub-page)
// A page reload always returns to the login page: drop any session saved by older versions and any #/dashboard style hash
try { localStorage.removeItem("cl:session"); localStorage.removeItem("cl:ephemeral"); if (/^#\/(dashboard|employee-portal)/.test(window.location.hash)) window.history.replaceState(null, "", window.location.pathname + window.location.search); } catch {}
const dest = (k) => { const [m, s] = k.split(":"); return [m, s === "main" ? undefined : s]; };

/* ---------- Sidebar data (the sidebar itself is in Sidebar.jsx)
   Removed: 201 Files, Document Management, Missing Requirements, Employment Contracts,
   Gov IDs, Onboarding, Training, Benefits, Document Tracking, Government Compliance -> now inside Employee Records ---------- */
const M = (label, icon, group, subs = [], extra = {}) => ({ id: slug(label), label, icon, group, subs, ...extra });
const MODULES = [
  M("Dashboard", "LayoutDashboard", "Main Menu", [], { fixed: true }),
  M("Employee Management", "Users", "Human Resource", ["Employee Directory", "Other Employment Documents", "Document Checklist", "Birthdays"]),
  M("Attendance Management", "Clock", "Human Resource"),
  M("Schedule Management", "CalendarDays", "Human Resource", ["Work Schedules", "Rest Days"]),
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

/* storage key -> formal display name for Reports ("employee-management:employee-directory" -> "Employee Management — Employee Directory") */
const KEY_LABELS = (() => {
  const map = {
    "employee-records:document-checklist": "Employee Management — Document Checklist",
    "sched:restdays": "Schedule Management — Rest Days",
    "sched:work": "Schedule Management — Work Schedules",
    "sched:shift": "Schedule Management — Shift Assignment",
    "sched:roster": "Schedule Management — Shift Assignment",
  };
  for (const m of MODULES) {
    map[m.id] = m.label; map[m.id + ":main"] = m.label;
    for (const s of m.subs) map[m.id + ":" + slug(s)] = `${m.label} — ${s}`;
  }
  return map;
})();
const keyLabel = (k) => KEY_LABELS[k] || k.split(":").map((p) => p.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())).join(" — ");

const INIT_DATA = () => ({
  [EK]: EMP_ROWS(), "employee-records:document-checklist": CHECK_ROWS,
  "leave-management:leave-applications": [{ id: "l1", title: "Sample Employee", ref: "Sick Leave", owner: "HR Manager", branch: "Chef Lee Jr.", due: plus(3), days: 1, status: "Pending" }],
  "inventory:main": [{ id: "i1", title: "Gochujang 2kg", ref: "Sauces", qty: 4, min: 10, unit: "pack", branch: "Chef Lee Main", due: today, status: "Active" }, { id: "i2", title: "Kimchi tubs", ref: "Prep", qty: 3, min: 8, unit: "tub", branch: "Chef Lee Jr.", due: today, status: "Active" }],
  "bills-payments:main": [{ id: "b1", title: "Electricity bill", ref: "BILL-12", owner: "Admin", branch: "Chef Lee Main", due: plus(4), status: "Pending" }],
});
const DEFAULT_PERMS = Object.fromEntries(MODULES.filter((m) => !m.adminOnly).map((m) => [m.id, m.restricted ? [] : m.fixed ? ["view", "export"] : ["view", "create", "edit", "export", "import", "approve"]]));
const INIT_USERS = [{ id: "u1", title: "Sarah Admin", ref: "admin@chef-lee.ph", owner: "Admin", status: "Active" }, { id: "u2", title: "Hana HR", ref: "hr@chef-lee.ph", owner: "HR", status: "Active" }, { id: "u3", title: "Chef Lee Assistant", ref: "chefleeaa@gmail.com", owner: "Admin", status: "Active", pw: "chefleeassist247!" }];

function useStore(key, init) {
  const [v, setV] = useState(() => { try { const s = localStorage.getItem("cl:" + key); return s ? JSON.parse(s) : init; } catch { return init; } });
  useEffect(() => { try { localStorage.setItem("cl:" + key, JSON.stringify(v)); } catch {} }, [key, v]);
  return [v, setV];
}
const Icon = ({ n, ...p }) => { const C = L[n] || L.Circle; return <C size={18} {...p} />; };

/* ================== THEME (modern minimal: black + gold, matches the logo) ==================
   Loaded after styles.js, so it only overrides colours, borders, radius and spacing.
   Change the whole look from the variables at the top (--gold is the accent). */
const THEME = `
.cl{--gold:#C9A24A;--gold-d:#94731F;--red:#C9A24A;--ink:#111113;--mut:#77777c;--bd:#ECEBE6;--bg:#FAFAF8;--card:#FFFFFF;--soft:#F3F2EE;background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased}
.cl.dark{--gold-d:#D8B65C;--ink:#F4F4F5;--mut:#9A9AA1;--bd:#26262B;--bg:#0E0E10;--card:#161619;--soft:#1E1E22}
.cl .main,.cl .body,.cl .shell{background:var(--bg);color:var(--ink)}
/* content always fills the space the sidebar leaves (grows when the sidebar collapses) */
.cl .main{min-width:0;flex:1 1 0}
.cl .body{width:100%;max-width:none;box-sizing:border-box}
.cl .side{background:var(--card)!important;border-right:1px solid var(--bd)!important;box-shadow:none!important}
.cl .top{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:10px;height:68px;min-height:68px;padding:0 24px!important;background:var(--bg)!important;border-bottom:1px solid var(--bd)!important;box-shadow:none!important}
@media (max-width:860px){.cl .top{padding:0 14px!important;height:60px;min-height:60px}}
.cl .top h1{margin:0;font-size:18px;font-weight:700;line-height:1;letter-spacing:-.01em;color:var(--ink)}
.cl .top .icon{position:relative;display:inline-grid;place-items:center;width:40px;height:40px;padding:0;flex:none}
.cl .top .icon .dot{position:absolute;top:-4px;right:-4px}
.cl .top .grow{flex:1}
.cl .muted,.cl small{color:var(--mut)}
.cl a{color:var(--gold-d)}

/* cards, modals */
.cl .card{background:var(--card);border:1px solid var(--bd);border-radius:14px;box-shadow:none;color:var(--ink)}
.cl .modal{border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,.18)}
.cl .scrim{background:rgba(10,10,10,.45);backdrop-filter:blur(2px)}
.cl .greet h2{font-weight:700;letter-spacing:-.02em}
.cl .card.empty{text-align:center}
.cl .card.empty svg{color:var(--gold)}

/* buttons */
.cl .btn{background:var(--ink);color:var(--card);border:1px solid var(--ink);border-radius:10px;box-shadow:none;font-weight:600;transition:background .15s,border-color .15s,color .15s}
.cl .btn:hover{background:var(--gold);border-color:var(--gold);color:#111}
.cl .btn.ghost{background:transparent;color:var(--ink);border:1px solid var(--bd)}
.cl .btn.ghost:hover{background:rgba(201,162,74,.12);border-color:var(--gold);color:var(--ink)}
.cl .btn:disabled{opacity:.45;cursor:not-allowed}
.cl .icon{color:var(--ink);border-radius:10px}
.cl .icon:hover{background:var(--soft)}
.cl .dot{background:var(--gold);color:#111}

/* inputs */
.cl input:not([type=checkbox]):not([type=radio]),.cl select,.cl textarea{background:var(--card);color:var(--ink);border:1px solid var(--bd);border-radius:10px;transition:border-color .15s,box-shadow .15s}
.cl input:not([type=checkbox]):not([type=radio]):focus,.cl select:focus,.cl textarea:focus{outline:none;border-color:var(--gold);box-shadow:0 0 0 3px rgba(201,162,74,.2)}
.cl input[type=checkbox]{accent-color:var(--gold)}
.cl .search{background:var(--card);border:1px solid var(--bd);border-radius:10px}
.cl .search:focus-within{border-color:var(--gold);box-shadow:0 0 0 3px rgba(201,162,74,.2)}
.cl .search input{border:0!important;background:transparent!important;box-shadow:none!important}
.cl .sq input{border:0!important;background:transparent!important;box-shadow:none!important}
.cl .sq{background:var(--soft)}

/* tables */
.cl .tbl table{border-collapse:collapse}
.cl .tbl th{background:var(--card);color:var(--mut);font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;border-bottom:1px solid var(--bd)}
.cl .tbl td{border-bottom:1px solid var(--bd)}
.cl .tbl tbody tr:hover td{background:var(--soft)}
.cl .tbl th{white-space:nowrap}
.cl .tbl.check th.dc{white-space:normal;min-width:96px;text-align:center}
/* Document Checklist: Name + Position stay pinned on the left while scrolling sideways, with solid backgrounds */
.cl .tbl.check th:nth-child(1),.cl .tbl.check td:nth-child(1){position:sticky;left:0;z-index:4;width:230px;min-width:230px;max-width:230px;background:var(--card);overflow:hidden;text-overflow:ellipsis}
.cl .tbl.check th:nth-child(2),.cl .tbl.check td:nth-child(2){position:sticky;left:230px;z-index:4;width:190px;min-width:190px;max-width:190px;background:var(--card);overflow:hidden;text-overflow:ellipsis;box-shadow:1px 0 0 var(--bd)}
.cl .tbl.check tbody tr:hover td:nth-child(-n+2){background:var(--soft)}
.cl .tbl .grp-r td{background:var(--soft);color:var(--gold-d);font-weight:600}
.cl .pager{color:var(--mut)}
.cl .tick{border:1px solid var(--bd);border-radius:6px;background:var(--card)}
.cl .tick.y{background:var(--gold);border-color:var(--gold);color:#111}

/* status badges */
.cl .badge{border:0;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:600}
.cl .badge.Active{background:#111113;color:#fff}
.cl .badge.Pending{background:#F6EFD9;color:#8A6A1E}
.cl .badge.Approved,.cl .badge.Completed{background:#E4F3EA;color:#1D7A44}
.cl .badge.Overdue{background:#FBE8E6;color:#B42318}
.cl .badge.Inactive{background:var(--soft);color:var(--mut)}
.cl.dark .badge.Active{background:#F4F4F5;color:#111}
.cl.dark .badge.Pending{background:rgba(201,162,74,.18);color:#E3C363}
.cl.dark .badge.Approved,.cl.dark .badge.Completed{background:rgba(52,168,100,.18);color:#6EDC9B}
.cl.dark .badge.Overdue{background:rgba(217,45,32,.2);color:#FF8A80}

/* dashboard (layout lives in Dashboard.jsx / DASH_CSS) */
.cl .kpi{border-radius:12px;transition:background .15s}
.cl .kpi.click:hover{background:var(--soft)}
.cl .kpi b{font-size:30px;letter-spacing:-.02em}
.cl .chip{background:rgba(201,162,74,.16);color:var(--gold-d);border-radius:10px}
.cl .pill{background:var(--soft);color:var(--mut);border-radius:999px}
.cl .av{background:rgba(201,162,74,.2);color:var(--ink)}
.cl .al{background:var(--soft);border:0;border-left:3px solid var(--gold);border-radius:10px;color:var(--ink)}
.cl .al.bad{border-left-color:#D92D20}
.cl .al.rd{opacity:.55}
.cl .li.click:hover,.cl .ch.click:hover{background:var(--soft)}
.cl .bar>div{background:var(--soft);border-radius:999px;overflow:hidden}
.cl .bar i{border-radius:999px}

/* toast + errors */
.cl .toast{background:var(--ink);color:var(--card);border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,.2)}
.cl .toast.bad{background:#B42318;color:#fff}
.cl .err{background:#FBE8E6;color:#B42318;border-radius:10px}

/* login */
.cl .portal-l{background:#0E0E10;color:#F4F4F5}
.cl .portal-l .brand{color:var(--gold)}
.cl .portal-l h1{color:#fff;letter-spacing:-.02em}
.cl .portal-l p,.cl .portal-l small{color:#A1A1A6}
.cl .portal-r{background:var(--bg)}
.cl .lcard{background:var(--card);border:1px solid var(--bd);border-radius:18px;box-shadow:0 10px 40px rgba(0,0,0,.06)}
`;

/* ================== APP ================== */
export default function App() {
  const [session, setSession] = useState(null); // memory only: reloading the page signs the user out
  const [theme, setTheme] = useStore("theme", "light");
  const [users, setUsers] = useStore("users", INIT_USERS);
  const [perms, setPerms] = useStore("perms", DEFAULT_PERMS);
  const [data, setData] = useStore("data", INIT_DATA());
  const [audit, setAudit] = useStore("audit", []);
  const [read, setRead] = useStore("read", []);
  const [toast, setToast] = useState(null);
  useEffect(() => { document.documentElement.style.colorScheme = theme; document.body.style.background = theme === "dark" ? "#0E0E10" : "#FAFAF8"; }, [theme]);
  // one-time migrations for data saved by older versions
  useEffect(() => { try { if (localStorage.getItem("cl:mig-v4")) return; localStorage.setItem("cl:mig-v4", "1");
    setData((d) => ({ ...INIT_DATA(), ...d, [EK]: (d[EK] || EMP_ROWS()).map((r) => ({ birth: "", ref: "", ...r })) })); } catch {} }, []);
  useEffect(() => { try { if (localStorage.getItem("cl:mig-v5")) return; localStorage.setItem("cl:mig-v5", "1");
    setData((d) => (d[EK] ? { ...d, [EK]: d[EK].map((r) => (r.due ? r : { ...r, due: HIRED[r.title] || "" })) } : d)); } catch {} }, []);
  // one-time: add the assistant account for browsers that already have saved users
  useEffect(() => { try { if (localStorage.getItem("cl:mig-v6")) return; localStorage.setItem("cl:mig-v6", "1");
    setUsers((u) => (u.some((x) => x.ref.toLowerCase() === "chefleeaa@gmail.com") ? u : [...u, { id: "u3", title: "Chef Lee Assistant", ref: "chefleeaa@gmail.com", owner: "Admin", status: "Active", pw: "chefleeassist247!" }])); } catch {} }, []);
  // Employee Directory lives in the database: load it once so every module (Attendance, Schedules, Payroll, ...) sees the same employees
  useEffect(() => { apiEmployees.list().then((list) => setData((d) => ({ ...d, [EK]: list.map(fromApi) }))).catch(() => {}); }, []);
  const notify = (msg, bad) => { setToast({ msg, bad }); setTimeout(() => setToast(null), 2800); };
  const log = (action) => setAudit((a) => [{ at: new Date().toLocaleString(), who: session?.title || "System", action }, ...a].slice(0, 300));
  const login = (u, remember) => {
    const { pw, ...safe } = u; // never keep the password in the saved session
    setSession(safe); setAudit((a) => [{ at: new Date().toLocaleString(), who: u.title, action: "User login" }, ...a]);
    try { window.history.replaceState(null, "", window.location.pathname + (u.owner === "Employee" ? "#/employee-portal" : "#/dashboard")); } catch {}
  };
  const logout = () => { log("Logged out"); setSession(null); try { window.history.replaceState(null, "", window.location.pathname); } catch {} };
  const ctx = { session, users, setUsers, perms, setPerms, data, setData, audit, log, notify, read, setRead, theme, setTheme };
  return (
    <div className={`cl ${theme}`}>
      <style>{CSS}</style>
      <style>{THEME}</style>
      <style>{DASH_CSS}</style>
      <style>{LOGIN_CSS}</style>
      <style>{SCHED_CSS}</style>
      {session ? (session.owner === "Employee" ? <EmployeePortal {...ctx} out={logout} /> : <Shell {...ctx} out={logout} />) : <Login users={users} setUsers={setUsers} onLogin={login} />}
      {toast && <div className={`toast ${toast.bad ? "bad" : ""}`}>{toast.bad ? <L.AlertCircle size={16} /> : <L.CheckCircle2 size={16} />} {toast.msg}</div>}
    </div>
  );
}

/* ================== SHELL ================== */
function Shell(p) {
  const { session, perms, theme, setTheme, out } = p;
  const isAdmin = session.owner === "Admin";
  const can = (id, a = "view") => isAdmin || (perms[id] || []).includes(a);
  const modules = MODULES.filter((m) => (m.adminOnly ? isAdmin : can(m.id)));
  const [active, setActive] = useState({ mod: "dashboard", sub: null });
  const [expanded, setExpanded] = useState(null), [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useStore("sidebar-collapsed", false);
  const toggle = () => (window.innerWidth <= 860 ? setDrawer(!drawer) : setCollapsed(!collapsed));
  const mod = MODULES.find((m) => m.id === active.mod);
  const allowed = mod && (mod.adminOnly ? isAdmin : can(mod.id));
  const alerts = useAlerts(p.data, p.users);
  const unread = alerts.filter((a) => !p.read.includes(a.id)).length;
  // used by the Sidebar to open a page
  const open = (id, sub, subLabel) => setActive({ mod: id, sub: sub || null, subLabel });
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
  const Extra = mod && pickExtra(mod.id, active.sub);
  const em = mod?.id === "employee-management";
  const sm = mod?.id === "schedule-management";
  return (
    <div className={`shell ${collapsed ? "col" : ""}`}>
      <Sidebar modules={modules} active={active} expanded={expanded} setExpanded={setExpanded} collapsed={collapsed} drawer={drawer} setDrawer={setDrawer} onToggle={toggle}
        onOpen={open} session={session} unread={unread} out={out} />
      <main className="main">
        <header className="top">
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
            : em && active.sub === "document-checklist" ? <DocumentChecklist {...p} can={cn} />
            : em && active.sub === "birthdays" ? <Birthdays {...p} mod={mod} sub={active.sub} can={cn} />
            : mod.id === "company-forms" ? <FormsLibrary {...p} can={cn} />
            : mod.id === "attendance-management" ? <Attendance {...p} can={cn} />
            : sm && (!active.sub || active.sub === "work-schedules") ? <WorkSchedules {...p} can={cn} />
            : sm && active.sub === "rest-days" ? <RestDays {...p} can={cn} />
            : mod.id === "office-supplies" ? <Supplies {...p} can={cn} />
            : mod.id === "payroll-management" && (active.sub === "payroll-processing" || active.sub === "payslips") ? <Payroll {...p} sub={active.sub} can={cn} />
            : Extra ? <Extra {...p} mod={mod} sub={active.sub} can={cn} />
            : em && active.sub === "employee-directory" ? <EmployeeDirectory key={mod.id + active.sub} {...p} mod={mod} can={cn} />
            : em && active.sub === "other-employment-documents" ? <OtherEmploymentDocuments key={mod.id + active.sub} {...p} mod={mod} can={cn} />
            : <ModulePage key={mod.id + active.sub} {...p} mod={mod} sub={active.sub || "main"} can={cn} />}
        </div>
      </main>
    </div>
  );
}

/* ================== EMPLOYEE PORTAL (role: Employee) ================== */
const LEAVE_TYPES = ["Vacation Leave", "Sick Leave", "Emergency Leave", "Others"];
const SWAP_TYPES = ["Day-off swap", "Shift swap", "Schedule change"];
const ATT_BC = { Present: "Approved", Late: "Pending", Working: "Active", Incomplete: "Overdue", "No punch": "Overdue", "Not in yet": "Inactive", "On leave": "Approved", "Rest day": "Inactive" };
const EP_CSS = `
.ep{min-height:100vh;background:var(--bg);color:var(--ink)}
.ep-top{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:12px;height:64px;padding:0 24px;background:var(--bg);border-bottom:1px solid var(--bd)}
.ep-top img{width:36px;height:36px;border-radius:50%;object-fit:contain;background:#fff;box-shadow:0 0 0 1px var(--bd)}
.ep-top b{font-size:16px;letter-spacing:.02em}
.ep-body{max-width:980px;margin:0 auto;padding:24px;display:flex;flex-direction:column;gap:16px}
.ep-body h2{margin:0;font-size:22px;letter-spacing:-.02em}
.ep-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;padding:16px 18px}
.ep-grid small{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.05em}
.ep-grid b{font-weight:600;word-break:break-word}
.ep-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px 0}
.ep-head h3{margin:0;font-size:15px}
.ep-head .row{margin-top:0;justify-content:flex-end}
@media (max-width:600px){.ep-top{padding:0 14px}.ep-body{padding:16px 14px}}
`;
function EmployeePortal({ session, data, setData, theme, setTheme, out, log, notify }) {
  const key = "leave-management:leave-applications", all = data[key] || [];
  const mine = all.filter((l) => l.title === session.title);
  const emp = (data[EK] || []).find((e) => e.title.trim().toLowerCase() === session.title.trim().toLowerCase());
  const rkey = "employee-requests:requests", reqs = (data[rkey] || []).filter((r) => r.title === session.title);
  const coworkers = (data[EK] || []).filter((e) => e.title.trim().toLowerCase() !== session.title.trim().toLowerCase() && e.status !== "Separated");
  const [req, setReq] = useState(null), [swap, setSwap] = useState(null);
  const submit = (e) => {
    e.preventDefault(); if (!req.due) return notify("Choose a start date.", true);
    setData({ ...data, [key]: [...all, { id: "l" + Date.now(), title: session.title, ref: req.ref, owner: "HR Manager", branch: emp?.branch || "Chef Lee Main", due: req.due, days: Math.max(1, +req.days || 1), status: "Pending", notes: req.notes || "" }] });
    log(`Leave request filed by ${session.title}`); notify("Leave request submitted"); setReq(null);
  };
  const submitSwap = (e) => {
    e.preventDefault();
    if (!swap.with) return notify("Choose the coworker.", true);
    if (!swap.due) return notify("Choose the date affected.", true);
    const mate = coworkers.find((x) => x.id === swap.with);
    setData({ ...data, [rkey]: [...(data[rkey] || []), { id: "q" + Date.now(), title: session.title, ref: swap.ref, owner: "HR Manager", branch: emp?.branch || "Chef Lee Main", due: swap.due, status: "Pending", notes: `With ${mate?.title || ""} — ${swap.notes || ""}` }] });
    log(`${swap.ref} requested by ${session.title}${mate ? ` with ${mate.title}` : ""}`); notify("Request submitted — HR will review it"); setSwap(null);
  };
  const restDays = (emp?.sched?.rest || []).map((d) => WEEKDAYS[d]).join(", ");
  const info = [["Email", session.ref], ["Role", "Employee"], ["Position", emp?.owner], ["Department", emp?.dept], ["Branch", emp?.branch], ["Date hired", emp?.due], ["Rest days", restDays]];
  // ---- My attendance (own DTR, computed from biometric punches) ----
  const [attMonth, setAttMonth] = useState(today.slice(0, 7)); // "YYYY-MM"
  const curMonth = today.slice(0, 7);
  const attFrom = attMonth + "-01";
  const attTo = attMonth + "-" + String(new Date(+attMonth.slice(0, 4), +attMonth.slice(5), 0).getDate()).padStart(2, "0");
  const attCfg = { ...BIO_DEFAULTS, ...(data["bio:config"] || {}) };
  const attRows = emp?.ref ? dtr({ logs: data["bio:logs"] || [], employees: [emp], from: attFrom, to: attTo > today ? today : attTo, cfg: attCfg, leaves: all, now: new Date() }) : [];
  const attLabel = new Date(+attMonth.slice(0, 4), +attMonth.slice(5) - 1, 2).toLocaleString("en", { month: "long", year: "numeric" });
  const shiftMonth = (delta) => { const d = new Date(+attMonth.slice(0, 4), +attMonth.slice(5) - 1 + delta, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
  const attTime = (ts) => (ts ? ts.slice(11, 16) : "—");
  const attMins = (m) => (m ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m` : "—");
  return (
    <div className="ep">
      <style>{EP_CSS}</style>
      <header className="ep-top">
        {logo && <img src={logo} alt="" />}<b>Chef Lee · Employee Portal</b><div style={{ flex: 1 }} />
        <button className="icon" title="Toggle theme" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <L.Sun size={18} /> : <L.Moon size={18} />}</button>
        <button className="btn ghost" onClick={out}><L.LogOut size={15} /> Sign out</button>
      </header>
      <div className="ep-body">
        <div><h2>Welcome, {session.title.split(/[ ,]+/).filter(Boolean)[0]}</h2><span className="muted">Your profile, leave and schedule requests</span></div>
        <div className="card">
          <div className="ep-head"><h3>My profile</h3></div>
          <div className="ep-grid">{info.map(([k, v]) => <div key={k}><small className="muted">{k}</small><b>{v || "—"}</b></div>)}</div>
          {!emp && <p className="muted" style={{ margin: 0, padding: "0 18px 16px", fontSize: 13 }}>No employee record is linked to your account yet. HR will link it after approval.</p>}
        </div>
        <div className="card tbl">
          <div className="ep-head"><h3>My leave requests</h3><div className="row"><button className="btn ghost" onClick={() => setSwap({ ref: SWAP_TYPES[0], with: "", due: today, notes: "" })}><L.CalendarClock size={15} /> Swap / change schedule</button><button className="btn" onClick={() => setReq({ ref: LEAVE_TYPES[0], due: today, days: 1, notes: "" })}><L.Plus size={15} /> Request leave</button></div></div>
          <table><thead><tr><th>Type</th><th>Start</th><th>Days</th><th>Status</th></tr></thead><tbody>
            {mine.map((l) => <tr key={l.id}><td>{l.ref}</td><td>{l.due}</td><td>{l.days}</td><td><span className={`badge ${sc(l.status)}`}>{l.status}</span></td></tr>)}
            {!mine.length && <tr><td colSpan={4} className="muted pad">No leave requests yet.</td></tr>}</tbody></table>
        </div>
        <div className="card tbl">
          <div className="ep-head"><h3>My schedule requests</h3></div>
          <table><thead><tr><th>Type</th><th>Date</th><th>Details</th><th>Status</th></tr></thead><tbody>
            {reqs.map((r) => <tr key={r.id}><td>{r.ref}</td><td>{r.due}</td><td className="muted">{r.notes}</td><td><span className={`badge ${sc(r.status)}`}>{r.status}</span></td></tr>)}
            {!reqs.length && <tr><td colSpan={4} className="muted pad">No schedule requests yet.</td></tr>}</tbody></table>
        </div>
        <div className="card tbl">
          <div className="ep-head"><h3>My attendance</h3><div className="row">
            <button className="icon" disabled={attMonth <= "2000-01"} onClick={() => setAttMonth(shiftMonth(-1))}><L.ChevronLeft size={16} /></button>
            <b style={{ minWidth: 120, textAlign: "center" }}>{attLabel}</b>
            <button className="icon" disabled={attMonth >= curMonth} onClick={() => setAttMonth(shiftMonth(1))}><L.ChevronRight size={16} /></button></div></div>
          {!emp?.ref ? <p className="muted pad">No biometric ID is linked to your record yet, so attendance can't be shown. Ask HR to assign one in Attendance → Biometric IDs.</p> : <table><thead><tr><th>Date</th><th>In</th><th>Out</th><th>Paid</th><th>Late</th><th>OT</th><th>Status</th></tr></thead><tbody>
            {attRows.map((r) => <tr key={r.id}><td>{r.date.slice(5).replace("-", "/")}</td><td>{attTime(r.p.in1)}</td><td>{attTime(r.p.out2 || r.p.out1)}</td><td>{attMins(r.paid)}</td><td>{attMins(r.late)}</td><td>{attMins(r.ot)}</td><td><span className={`badge ${ATT_BC[r.status] || "Inactive"}`}>{r.status}</span></td></tr>)}
            {!attRows.length && <tr><td colSpan={7} className="muted pad">No attendance records for {attLabel}.</td></tr>}</tbody></table>}
        </div>
      </div>
      {req && <Modal title="Request leave" close={() => setReq(null)}><form className="form" onSubmit={submit}>
        <label>Leave type<select value={req.ref} onChange={(e) => setReq({ ...req, ref: e.target.value })}>{LEAVE_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Start date<input type="date" value={req.due} onChange={(e) => setReq({ ...req, due: e.target.value })} /></label>
        <label>Days<input type="number" min="1" value={req.days} onChange={(e) => setReq({ ...req, days: e.target.value })} /></label>
        <label>Reason<textarea rows={3} value={req.notes} onChange={(e) => setReq({ ...req, notes: e.target.value })} /></label>
        <button className="btn">Submit request</button></form></Modal>}
      {swap && <Modal title="Swap / change schedule" close={() => setSwap(null)}><form className="form" onSubmit={submitSwap}>
        <label>Request type<select value={swap.ref} onChange={(e) => setSwap({ ...swap, ref: e.target.value })}>{SWAP_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>With<select value={swap.with} onChange={(e) => setSwap({ ...swap, with: e.target.value })}><option value="">Choose coworker…</option>{coworkers.map((x) => <option key={x.id} value={x.id}>{x.title}{x.dept ? ` · ${x.dept}` : ""}</option>)}</select></label>
        <label>Date affected<input type="date" value={swap.due} onChange={(e) => setSwap({ ...swap, due: e.target.value })} /></label>
        <label>Reason<textarea rows={3} value={swap.notes} onChange={(e) => setSwap({ ...swap, notes: e.target.value })} placeholder="e.g. I can't work my rest day, can we swap?" /></label>
        <button className="btn">Submit request</button></form></Modal>}
    </div>
  );
}

/* ================== DERIVED ================== */
const allRows = (data) => Object.entries(data).flatMap(([k, v]) => (Array.isArray(v) ? v.map((r) => ({ ...r, _k: k })) : []));
function useAlerts(data, users = []) {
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
      const miss = dtr({ logs, employees: emps, from: wd, to: wd, cfg, leaves, holidays: data["bio:holidays"] || [] }).filter((r) => r.status === "No punch").length;
      if (miss) out.push({ id: "att" + wd, t: `${miss} employees have no punch today`, lvl: "warn", to: ["attendance-management"] });
      const unk = unknownIds(logs, emps).length;
      if (unk) out.push({ id: "unk" + unk, t: `${unk} unrecognised biometric ID(s): assign them to employees`, lvl: "warn", to: ["attendance-management"] });
    }
    users.filter((u) => u.status === "Pending").forEach((u) => out.push({ id: "ua" + u.id, t: `Account awaiting approval: ${u.title}`, lvl: "warn", to: ["user-management"] }));
    return out;
  }, [data, users]);
}

/* ================== DASHBOARD HELPERS (the Dashboard itself is in Dashboard.jsx) ================== */
function Bars({ items, color = "var(--red)" }) {
  const max = Math.max(1, ...items.map((i) => i[1]));
  return <div className="bars">{items.length === 0 && <p className="muted">No data yet.</p>}{items.map(([k, v]) => <div key={k} className="bar"><span>{k}</span><div><i style={{ width: (v / max) * 100 + "%", background: color }} /></div><b>{v}</b></div>)}</div>;
}
const count = (arr, f) => Object.entries(arr.reduce((a, r) => { const k = f(r) || "—"; a[k] = (a[k] || 0) + 1; return a; }, {}));

/* ================== COMPANY FORMS (file library) ================== */
// Reads every file inside src/assets/<Folder>/ when the app builds. Drop a file into a folder and it appears here, no code change.
// (Vite 4 or older: replace  query: "?url", import: "default"  with  as: "url".)
const FILES = import.meta.glob("./assets/*/**/*.{docx,doc,xlsx,xls,pdf,pptx,csv}", { eager: true, query: "?url", import: "default" });
const nice = (f) => f.replace(/-/g, " ").split(" ").map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join(" ");
const LIB = Object.entries(FILES).map(([path, url]) => {
  const parts = path.replace("./assets/", "").split("/"), name = parts[parts.length - 1];
  return { id: path, folder: parts[0], name, url, ext: name.split(".").pop().toLowerCase() };
}).filter((f) => !f.name.startsWith("~$")) // hide Word/Excel temporary lock files
  .sort((a, b) => a.folder.localeCompare(b.folder) || a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }));
const FOLDERS = [...new Set(LIB.map((f) => f.folder))];
const FT = { pdf: ["FileText", "#dc2626"], docx: ["FileText", "#2563eb"], doc: ["FileText", "#2563eb"], xlsx: ["FileSpreadsheet", "#16a34a"], xls: ["FileSpreadsheet", "#16a34a"], csv: ["FileSpreadsheet", "#16a34a"], pptx: ["Presentation", "#ea580c"] };
const VIEWABLE = ["pdf", "docx", "xlsx", "xls", "csv"];
const clean = (h) => h.replace(/\son\w+="[^"]*"/gi, "").replace(/href="\s*javascript:[^"]*"/gi, 'href="#"');
const FL_CSS = `
.fl-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;margin-bottom:14px}
.fl-card{display:flex;align-items:center;gap:12px;padding:14px;text-align:left;font:inherit;color:inherit;cursor:pointer;width:100%}
.fl-card.on{border-color:var(--red);box-shadow:0 0 0 1px var(--red)}
.fl-card b{display:block}.fl-card small{display:block}
.fl-ico{display:grid;place-items:center;width:38px;height:38px;border-radius:10px;background:rgba(127,127,127,.14);flex:none}
.fl-name{background:none;border:0;padding:0;font:inherit;color:inherit;cursor:pointer;text-align:left}
.fl-name:hover{text-decoration:underline}
.fl-bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.fl-doc{background:#fff;color:#111;padding:24px;border-radius:8px;max-height:65vh;overflow:auto;line-height:1.5}
.fl-doc table{border-collapse:collapse;margin:8px 0}
.fl-doc td,.fl-doc th{border:1px solid #d4d4d8;padding:4px 8px;vertical-align:top}
.fl-doc img{max-width:100%}
`;
function FileViewer({ f, can, close, save }) {
  const [st, setSt] = useState({ kind: "loading" }), [tab, setTab] = useState(0);
  useEffect(() => {
    let off = false; const done = (x) => { if (!off) setSt(x); };
    (async () => {
      try {
        if (f.ext === "pdf") return done({ kind: "pdf" });
        if (!VIEWABLE.includes(f.ext)) return done({ kind: "none" });
        const r = await fetch(f.url); if (!r.ok) throw new Error("File not found (" + r.status + ")");
        const buf = await r.arrayBuffer();
        if (f.ext === "docx") { const m = await import("mammoth"); const res = await (m.default || m).convertToHtml({ arrayBuffer: buf }); return done({ kind: "doc", html: clean(res.value) }); }
        const X = await import("xlsx"), wb = X.read(buf, { type: "array" });
        done({ kind: "sheet", sheets: wb.SheetNames.map((n) => ({ name: n, html: clean((X.utils.sheet_to_html(wb.Sheets[n]).match(/<table[\s\S]*<\/table>/) || [""])[0]) })) });
      } catch (e) { done({ kind: "error", msg: e.message }); }
    })();
    return () => { off = true; };
  }, [f.url]);
  return (
    <Modal title={f.name} close={close} wide>
      <div className="fl-bar">
        <button className="btn ghost" onClick={() => window.open(f.url, "_blank")}><L.ExternalLink size={15} /> Open in new tab</button>
        {can("export") && <button className="btn" onClick={() => save(f)}><L.Download size={15} /> Download</button>}</div>
      {st.kind === "loading" && <p className="muted">Opening file…</p>}
      {st.kind === "pdf" && <iframe title={f.name} src={f.url} style={{ width: "100%", height: "68vh", border: 0, borderRadius: 8 }} />}
      {st.kind === "doc" && <div className="fl-doc" dangerouslySetInnerHTML={{ __html: st.html || "<p>This document has no readable text.</p>" }} />}
      {st.kind === "sheet" && <>
        {st.sheets.length > 1 && <div className="fl-bar">{st.sheets.map((sh, i) => <button key={sh.name} className={`btn ${i === tab ? "" : "ghost"}`} onClick={() => setTab(i)}>{sh.name}</button>)}</div>}
        <div className="fl-doc" dangerouslySetInnerHTML={{ __html: st.sheets[tab]?.html || "<p>This sheet is empty.</p>" }} /></>}
      {st.kind === "none" && <p className="muted">Preview isn't available for .{f.ext} files. Use Download or Open in new tab.</p>}
      {st.kind === "error" && <p className="muted">Couldn't build a preview ({st.msg}). If it mentions mammoth or xlsx, run <b>npm i mammoth xlsx</b> and restart. You can still use Download.</p>}
      {(st.kind === "doc" || st.kind === "sheet") && <p className="muted">Simplified preview. Download the file for the exact layout.</p>}
    </Modal>);
}
function FormsLibrary({ can, log }) {
  const [folder, setFolder] = useState(""), [type, setType] = useState(""), [q, setQ] = useState(""), [view, setView] = useState(null);
  const list = LIB.filter((f) => (!folder || f.folder === folder) && (!type || f.ext === type) && f.name.toLowerCase().includes(q.toLowerCase()));
  const types = [...new Set(LIB.map((f) => f.ext))].sort();
  const save = (f) => { const a = document.createElement("a"); a.href = f.url; a.download = f.name; a.click(); log(`Downloaded ${f.name}`); };
  const open = (f) => { setView(f); log(`Viewed ${f.name}`); };
  const mix = (fs) => Object.entries(fs.reduce((a, f) => ({ ...a, [f.ext]: (a[f.ext] || 0) + 1 }), {})).map(([e, n]) => `${n} ${e.toUpperCase()}`).join(" · ");
  const cards = [["", "All files", LIB], ...FOLDERS.map((f) => [f, nice(f), LIB.filter((x) => x.folder === f)])];
  return (<>
    <style>{FL_CSS}</style>
    <div className="fl-cards">{cards.map(([id, label, fs]) => (
      <button key={id || "all"} className={`card fl-card click ${folder === id ? "on" : ""}`} onClick={() => setFolder(id)}>
        <span className="fl-ico">{id ? (folder === id ? <L.FolderOpen size={20} /> : <L.Folder size={20} />) : <L.Files size={20} />}</span>
        <span><b>{label}</b><small className="muted">{fs.length} file{fs.length === 1 ? "" : "s"}</small><small className="muted">{mix(fs)}</small></span></button>))}</div>
    <div className="bar-t">
      <div className="search"><L.Search size={15} /><input placeholder="Search files" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <select value={folder} onChange={(e) => setFolder(e.target.value)}><option value="">All folders ({LIB.length})</option>{FOLDERS.map((f) => <option key={f} value={f}>{nice(f)} ({LIB.filter((x) => x.folder === f).length})</option>)}</select>
      <select value={type} onChange={(e) => setType(e.target.value)}><option value="">All file types</option>{types.map((t) => <option key={t} value={t}>{t.toUpperCase()}</option>)}</select>
      <div className="grow" /><span className="muted">{list.length} files</span></div>
    <div className="card tbl"><table><thead><tr><th>File</th><th>Type</th><th>Folder</th><th>Actions</th></tr></thead><tbody>
      {list.map((f, i) => { const [ic, col] = FT[f.ext] || ["File", "var(--mut)"]; return <React.Fragment key={f.id}>
        {!folder && f.folder !== list[i - 1]?.folder && <tr className="grp-r"><td colSpan={4}>{nice(f.folder)}</td></tr>}
        <tr><td><span style={{ color: col, marginRight: 8, verticalAlign: "middle" }}><Icon n={ic} size={16} /></span><button className="fl-name" onClick={() => open(f)}>{f.name.replace(/\.[^.]+$/, "")}</button></td><td>{f.ext.toUpperCase()}</td><td className="muted">{nice(f.folder)}</td>
          <td className="act"><button className="icon" title="View" onClick={() => open(f)}><L.Eye size={15} /></button>
            <button className="icon" title="Open in new tab" onClick={() => window.open(f.url, "_blank")}><L.ExternalLink size={15} /></button>
            {can("export") && <button className="icon" title="Download" onClick={() => save(f)}><L.Download size={15} /></button>}</td></tr></React.Fragment>; })}
      {!list.length && <tr><td colSpan={4} className="muted pad">{LIB.length ? "No files match." : "No files found. Put files in folders like src/assets/Company-Forms/ and restart the dev server."}</td></tr>}</tbody></table></div>
    {view && <FileViewer f={view} can={can} close={() => setView(null)} save={save} />}
  </>);
}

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
    <p className="muted">Biometric scanner and work schedule are set in Attendance Management → Devices & sync, and per employee in Schedule Management.</p>
    <label>Theme<select value={theme} onChange={(e) => { setTheme(e.target.value); notify("Theme saved"); }}><option>light</option><option>dark</option></select></label></div>;
}
function Reports({ data, reportsOnly }) {
  const all = allRows(data).filter((r) => !r._k.includes("drive") && !r._k.startsWith("bio:"));
  const keys = Object.keys(data).filter((k) => Array.isArray(data[k]) && data[k].length && !k.includes("drive") && !k.startsWith("bio:"));
  const [from, setFrom] = useState(""), [to, setTo] = useState("");
  const gen = (k) => { const rows = data[k].filter((r) => (!from || (r.due || r.date || "") >= from) && (!to || (r.due || r.date || "") <= to)); download(`report-${k}.csv`, toCSV(rows, k === EK ? EMPLOYEE_FIELDS.filter((f) => !f.hidden && f.type !== "textarea") : DEFAULT)); };
  const emps = data[EK] || [];
  return (<>
    {!reportsOnly && <><div className="grid2"><div className="card"><h3>Employees by department</h3><Bars items={count(emps, (r) => r.dept)} /></div><div className="card"><h3>Employees by branch</h3><Bars items={count(emps, (r) => r.branch)} color="var(--ink)" /></div></div>
      <div className="grid2"><div className="card"><h3>Employees by status</h3><Bars items={count(emps, (r) => r.status)} /></div><div className="card"><h3>Records by module</h3><Bars items={count(all, (r) => keyLabel(r._k))} color="var(--ink)" /></div></div></>}
    {reportsOnly && <div className="card"><div className="bar-t"><label>From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label><label>To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label><button className="btn ghost" onClick={() => window.print()}><L.Printer size={15} /> Print</button></div>
      {keys.length === 0 && <p className="muted">No records yet.</p>}
      {keys.map((k) => <p key={k} className="al"><span>{keyLabel(k)} — {data[k].length} records</span><button className="btn ghost" onClick={() => gen(k)}><L.Download size={14} /> CSV</button></p>)}</div>}
  </>);
}