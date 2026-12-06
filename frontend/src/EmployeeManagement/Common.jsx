import React from "react";
import * as L from "lucide-react";
import { EMP, HIRED } from "../seed.js";
import { ymd } from "../biometric.js";

/* Shared helpers, constants and small components used by App.jsx, ModulePage.jsx and the Employee Management pages. */

// local dates (toISOString is UTC and shows yesterday before 8 AM in the Philippines)
export const today = ymd();
export const plus = (d) => ymd(new Date(Date.now() + d * 864e5));

// storage key of the Employee Directory
export const EK = "employee-management:employee-directory";

export const DEPTS = ["ADMIN", "LKG", "FOH", "KITCHEN", "COMMISSARY", "MAINTENANCE", "UTILITY", "PART-TIME", "TRAINEE"];
export const BR = ["Chef Lee Main", "Chef Lee Jr."];
export const F = (key, label, type = "text", options) => ({ key, label, type, options });
export const EMP_STATUS = ["Active/Employed", "Trainee", "Separated"];
export const sc = (s) => ({ "Active/Employed": "Active", Trainee: "Pending", Separated: "Inactive", Submitted: "Completed", "Not Submitted": "Overdue", Incomplete: "Pending", Expired: "Overdue", Open: "Active", Closed: "Inactive", Rejected: "Overdue", Accepted: "Approved" }[s] || s);
export const STATUS = ["Active", "Pending", "Approved", "Completed", "Overdue", "Inactive"];
export const DEFAULT = [F("title", "Title"), F("ref", "Reference No."), F("owner", "Assigned To"), F("branch", "Branch", "select", BR), F("due", "Date", "date"), F("status", "Status", "select", STATUS), F("notes", "Notes", "textarea")];
export const DOCSTAT = ["Submitted", "Pending", "Incomplete", "Not Submitted", "Expired"];
const PIPE = ["New Application", "Initial Screening", "For Interview", "Interview Completed", "For Assessment", "For Final Evaluation", "Accepted", "Rejected", "Withdrawn"];

/* field definitions for the generic ModulePage (Employee Management has its own, in EmployeeDirectory.jsx / OtherEmploymentDocuments.jsx) */
export const SCHEMAS = {
  "leave-management": [F("title", "Employee"), F("ref", "Leave Type"), F("owner", "Approver"), F("branch", "Branch", "select", BR), F("due", "Start Date", "date"), F("days", "Days", "number"), F("status", "Status", "select", ["Pending", "Approved", "Rejected", "Completed"]), F("notes", "Reason", "textarea")],
  "inventory": [F("title", "Item Name"), F("ref", "Category"), F("qty", "Current Stock", "number"), F("min", "Minimum", "number"), F("unit", "Unit"), F("branch", "Branch", "select", BR), F("due", "Date Added", "date"), F("status", "Status", "select", ["Active", "Inactive"]), F("notes", "Remarks", "textarea")],
  "recruitment": [F("title", "Applicant / Vacancy"), F("ref", "Position"), F("owner", "Interviewer"), F("branch", "Branch", "select", BR), F("due", "Date / Deadline", "date"), F("status", "Stage / Status", "select", [...PIPE, "Open", "Closed", "On Hold"]), F("notes", "Notes / Qualifications", "textarea")],
  "payroll-management": [F("title", "Employee"), F("ref", "Employee No."), F("rate", "Salary Rate", "number"), F("type", "Salary Type", "select", ["Daily", "Monthly"]), F("branch", "Branch", "select", BR), F("due", "Effective Date", "date"), F("status", "Status", "select", ["Active", "Inactive"])],
  "meeting-minutes": [F("due", "Date", "date"), F("title", "What Was Discussed", "textarea")],
  "visitor-log": [F("title", "Visitor"), F("ref", "Company"), F("owner", "Person to Visit"), F("branch", "Purpose"), F("due", "Date", "date"), F("tin", "Time In", "time"), F("tout", "Time Out", "time")],
  "user-management": [F("title", "Name"), F("ref", "Email", "email"), F("owner", "Role", "select", ["Admin", "HR", "Employee"]), F("status", "Status", "select", ["Active", "Pending", "Inactive"])],
};

/* ---------- employee seed rows (used by the directory + checklist) ---------- */
export const EMPR = EMP.map((l) => l);
export const TRAINEES = ["Abane, Sarah C."];
export const CHECK_ROWS = EMPR.map(([n, p, d, docs], i) => ({ id: "c" + i, title: n, owner: p, dept: d, docs: docs ? docs.split(",") : [] }));
export const EMP_ROWS = () => EMPR.map(([n, p, d], i) => ({ id: "s" + i, title: n, ref: "", owner: p, branch: "Chef Lee Main", due: HIRED[n] || "", status: TRAINEES.includes(n) ? "Trainee" : "Active/Employed", dept: d, birth: "" }));

/* ---------- CSV / download ---------- */
export const q2 = (c) => `"${String(c ?? "").replace(/"/g, '""')}"`;
export const toCSV = (rows, fs) => [fs.map((f) => f.label), ...rows.map((r) => fs.map((f) => r[f.key] ?? ""))].map((r) => r.map(q2).join(",")).join("\n");
export const parseCSV = (t) => t.trim().split(/\r?\n/).map((l) => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"')));
export const download = (name, text, type = "text/csv") => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); };

/* ---------- sorting / department filter ---------- */
export const arrange = (rows, { k, d }, order) => {
  const a = [...rows];
  if (k) return a.sort((x, y) => String(x[k] ?? "").localeCompare(String(y[k] ?? ""), undefined, { numeric: true }) * d);
  if (order === "dept") return a.sort((x, y) => DEPTS.indexOf(x.dept) - DEPTS.indexOf(y.dept) || String(x.title).localeCompare(String(y.title)));
  return a;
};
export function DeptControls({ dept, setDept, order, setOrder }) {
  return <><select value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select>
    <select value={order} onChange={(e) => setOrder(e.target.value)}><option value="entry">Data entry order</option><option value="dept">By department (A–Z)</option></select></>;
}

/* ---------- modal ---------- */
export const Modal = ({ title, close, children, wide }) => <div className="scrim" onClick={close}><div className={`modal card ${wide ? "wide" : ""}`} onClick={(e) => e.stopPropagation()}><div className="mh"><h3>{title}</h3><button className="icon" onClick={close}><L.X size={16} /></button></div>{children}</div></div>;