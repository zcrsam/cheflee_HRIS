/* Employee Directory API — Laravel backend at /api (proxied to localhost:8000 in dev). */
const j = (r) => { if (!r.ok) throw new Error(`Request failed (${r.status})`); return r.json(); };
const send = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const apiEmployees = {
  list: () => fetch("/api/employees").then(j),
  create: (row) => fetch("/api/employees", send("POST", row)).then(j),
  update: (id, patch) => fetch(`/api/employees/${id}`, send("PUT", patch)).then(j),
  remove: (id) => fetch(`/api/employees/${id}`, { method: "DELETE" }).then(j),
};

export const apiSupplies = {
  list: () => fetch("/api/supplies").then(j),
  create: (row) => fetch("/api/supplies", send("POST", row)).then(j),
  update: (id, patch) => fetch(`/api/supplies/${id}`, send("PUT", patch)).then(j),
  remove: (id) => fetch(`/api/supplies/${id}`, { method: "DELETE" }).then(j),
};
export const fromApiSupply = (s) => ({ id: String(s.id), name: s.name ?? "", qty: s.qty ?? "" });
export const toApiSupply = (r) => ({ name: r.name ?? "", qty: r.qty || null });

export const apiBirthdays = {
  list: () => fetch("/api/birthdays").then(j),
  create: (row) => fetch("/api/birthdays", send("POST", row)).then(j),
  update: (id, patch) => fetch(`/api/birthdays/${id}`, send("PUT", patch)).then(j),
  remove: (id) => fetch(`/api/birthdays/${id}`, { method: "DELETE" }).then(j),
};
export const fromApiBirthday = (b) => ({ id: String(b.id), name: b.name ?? "", month: b.month ?? "", day: b.day ?? "" });
export const toApiBirthday = (r) => ({ name: r.name ?? "", month: +r.month || 0, day: r.day === "" || r.day == null ? null : +r.day });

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
