/* Employee Directory API — Laravel backend at /api (proxied to localhost:8000 in dev). */
const j = (r) => { if (!r.ok) throw new Error(`Request failed (${r.status})`); return r.json(); };
const send = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const apiEmployees = {
  list: () => fetch("/api/employees").then(j),
  create: (row) => fetch("/api/employees", send("POST", row)).then(j),
  update: (id, patch) => fetch(`/api/employees/${id}`, send("PUT", patch)).then(j),
  remove: (id) => fetch(`/api/employees/${id}`, { method: "DELETE" }).then(j),
};

export const apiBirthdays = {
  list: () => fetch("/api/birthdays").then(j),
  create: (row) => fetch("/api/birthdays", send("POST", row)).then(j),
  update: (id, patch) => fetch(`/api/birthdays/${id}`, send("PUT", patch)).then(j),
  remove: (id) => fetch(`/api/birthdays/${id}`, { method: "DELETE" }).then(j),
};
export const fromApiBirthday = (b) => ({ id: String(b.id), name: b.name ?? "", month: b.month ?? "", day: b.day ?? "" });
export const toApiBirthday = (r) => ({ name: r.name ?? "", month: +r.month || 0, day: r.day === "" || r.day == null ? null : +r.day });

export const apiLeaves = {
  list: () => fetch("/api/leave-applications").then(j),
  create: (row) => fetch("/api/leave-applications", send("POST", row)).then(j),
  update: (id, patch) => fetch(`/api/leave-applications/${id}`, send("PUT", patch)).then(j),
  remove: (id) => fetch(`/api/leave-applications/${id}`, { method: "DELETE" }).then(j),
};
export const fromApiLeave = (l) => ({
  id: "db" + l.id, empId: l.employee_id ?? null, title: l.title ?? "", ref: l.ref ?? "", owner: l.owner ?? "",
  branch: l.branch ?? "", due: l.due ?? "", days: +l.days || 1, status: l.status ?? "Pending", notes: l.notes ?? "",
  dept: l.employee?.dept ?? "",
});
export const toApiLeave = (r) => ({
  employee_id: r.empId ?? null, title: r.title ?? "", ref: r.ref ?? "", owner: r.owner ?? "",
  branch: r.branch ?? "", due: r.due ?? "", days: Math.max(1, +r.days || 1), status: r.status ?? "Pending", notes: r.notes ?? "",
});

export const apiLeaveBalances = {
  list: () => fetch("/api/leave-balances").then(j),
  create: (row) => fetch("/api/leave-balances", send("POST", row)).then(j), // upserts on employee_id+leave_type
  update: (id, patch) => fetch(`/api/leave-balances/${id}`, send("PUT", patch)).then(j),
  remove: (id) => fetch(`/api/leave-balances/${id}`, { method: "DELETE" }).then(j),
};
export const fromApiBalance = (b) => ({ id: "db" + b.id, apiId: b.id, empId: b.employee_id ?? null, leaveType: b.leave_type ?? "", credits: +b.credits || 0 });
export const toApiBalance = (r) => ({ employee_id: r.empId ?? null, leave_type: r.leaveType ?? "", credits: Math.max(0, +r.credits || 0) });

export const apiDocs = {
  list: () => fetch("/api/employment-documents").then(j),
  create: (row) => fetch("/api/employment-documents", send("POST", row)).then(j),
  update: (id, patch) => fetch(`/api/employment-documents/${id}`, send("PUT", patch)).then(j),
  remove: (id) => fetch(`/api/employment-documents/${id}`, { method: "DELETE" }).then(j),
};
export const fromApiDoc = (d) => ({
  id: "db" + d.id, apiId: d.id, empId: d.employee_id ?? null, section: d.section || "doc",
  title: d.title ?? "", ref: d.ref ?? "", idno: d.idno ?? "", owner: d.owner ?? "",
  branch: d.branch ?? "", due: d.due ?? "", status: d.status ?? "Pending", notes: d.notes ?? "",
  dept: d.employee?.dept ?? "",
});
export const toApiDoc = (r) => ({
  employee_id: r.empId ?? null, section: r.section || "doc", title: r.title ?? "", ref: r.ref ?? "",
  idno: r.idno ?? "", owner: r.owner ?? "", branch: r.branch ?? "",
  due: r.due ?? "", status: r.status ?? "Pending", notes: r.notes ?? "",
});

/* Map between the API shape and the row shape the rest of the app uses (data["employee-management:employee-directory"]). */
export const fromApi = (e) => ({
  id: String(e.id), title: e.title ?? "", ref: e.ref ?? "", owner: e.owner ?? "", branch: e.branch ?? "",
  due: e.due ?? "", status: e.status ?? "", notes: e.notes ?? "", dept: e.dept ?? "",
  birth: e.birth ?? "", contact: e.contact ?? "", emergency: e.emergency ?? "",
  ...(e.sched ? { sched: e.sched } : {}),
});
export const toApi = (r) => ({
  title: r.title ?? "", ref: r.ref ?? "", owner: r.owner ?? "", branch: r.branch ?? "",
  due: r.due ?? "", status: r.status ?? "", notes: r.notes ?? "", dept: r.dept ?? "",
  birth: r.birth ?? "", contact: r.contact ?? "", emergency: r.emergency ?? "",
});
