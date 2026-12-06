import React, { useState, useEffect, useRef } from "react";
import * as L from "lucide-react";
import { today, EK, sc, Modal, download, toCSV, parseCSV, arrange, DeptControls, F, BR, DEPTS, EMP_STATUS } from "./Common.jsx";
import { apiEmployees, fromApi, toApi } from "../api.js";

/* Employee Management → Employee Directory — backed by the Laravel API (/api/employees).
   Fields marked hidden are saved with each employee but not shown as table columns (they still appear in the Add/Edit form). */
export const EMPLOYEE_FIELDS = [
  F("title", "Full Name"),
  F("ref", "Employee No. (Biometric ID)"),
  F("owner", "Position"),
  F("branch", "Branch", "select", BR),
  F("due", "Date Hired", "date"),
  F("status", "Status", "select", EMP_STATUS),
  F("notes", "Notes", "textarea"),
  { ...F("dept", "Department", "select", DEPTS), hidden: true },
  { ...F("birth", "Birth Date", "date"), hidden: true },
  { ...F("contact", "Contact No."), hidden: true },
  { ...F("emergency", "Emergency Contact"), hidden: true },
];

const cols = EMPLOYEE_FIELDS.filter((f) => f.type !== "textarea" && !f.hidden);
const firstKey = EMPLOYEE_FIELDS[0].key;

export default function EmployeeDirectory({ mod, can, log, notify, setData }) {
  const fs = EMPLOYEE_FIELDS;
  const [rows, setRows] = useState(null); // null = loading
  const [loadErr, setLoadErr] = useState("");
  const [q, setQ] = useState(""), [st, setSt] = useState(""), [sort, setSort] = useState({ k: null, d: 1 }), [pg, setPg] = useState(0), [dept, setDept] = useState(""), [order, setOrder] = useState("entry"), [per, setPer] = useState(10);
  const [edit, setEdit] = useState(null), [del, setDel] = useState(null), [imp, setImp] = useState(null), [busy, setBusy] = useState(false);
  const fileRef = useRef();

  // keep the shared local copy (data[EK]) in sync so Attendance, Schedules, Payroll, etc. see the same employees
  const sync = (rs) => setData((d) => ({ ...d, [EK]: rs }));
  const refresh = () => apiEmployees.list()
    .then((list) => { const rs = list.map(fromApi); setRows(rs); sync(rs); setLoadErr(""); })
    .catch((e) => setLoadErr(e.message));
  useEffect(() => { refresh(); }, []);

  const hasDept = (rows || []).some((r) => r.dept), hasSt = true;
  const list = arrange((rows || []).filter((r) => (!st || r.status === st) && (!dept || r.dept === dept) && JSON.stringify(r).toLowerCase().includes(q.toLowerCase())), sort, order);
  const pages = Math.ceil(list.length / per) || 1, view = list.slice(pg * per, pg * per + per);
  const th = (f) => <th key={f.key} onClick={() => setSort({ k: f.key, d: sort.k === f.key ? -sort.d : 1 })} title="Click to sort A–Z / Z–A">{f.label}{sort.k === f.key && (sort.d > 0 ? " ▲" : " ▼")}</th>;

  const submit = async (e) => {
    e.preventDefault(); const r = edit;
    if (!String(r[firstKey] ?? "").trim()) return notify("The first field is required.", true);
    setBusy(true);
    try {
      if (r.id) {
        const saved = await apiEmployees.update(r.id, toApi(r));
        const rs = rows.map((x) => (x.id === r.id ? fromApi(saved) : x));
        setRows(rs); sync(rs); log(`Record updated (${mod.label}/${"employee-directory"})`); notify("Record updated");
      } else {
        const saved = await apiEmployees.create(toApi(r));
        const rs = [...rows, fromApi(saved)];
        setRows(rs); sync(rs); log(`Record added (${mod.label}/${"employee-directory"})`); notify("Record added");
      }
      setEdit(null);
    } catch (err) { notify("Save failed: " + err.message, true); }
    setBusy(false);
  };
  const doDelete = async () => {
    setBusy(true);
    try {
      await apiEmployees.remove(del.id);
      const rs = rows.filter((x) => x.id !== del.id);
      setRows(rs); sync(rs); log(`Record deleted (${mod.label}/${"employee-directory"})`); notify("Record deleted"); setDel(null);
    } catch (err) { notify("Delete failed: " + err.message, true); }
    setBusy(false);
  };
  const approve = async (r) => {
    try {
      const saved = await apiEmployees.update(r.id, { status: "Approved" });
      const rs = rows.map((x) => (x.id === r.id ? fromApi(saved) : x));
      setRows(rs); sync(rs); log(`Record approved (${mod.label}/${"employee-directory"})`); notify("Record approved");
    } catch (err) { notify("Approve failed: " + err.message, true); }
  };
  const dupKey = "ref";
  const onFile = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    if (!/\.csv$/i.test(f.name)) return notify("Use a .csv file. Excel users: save as CSV first.", true);
    const body = parseCSV(await f.text()).slice(1).filter((r) => r.some(Boolean));
    const recs = body.map((r) => Object.fromEntries(fs.map((x, i) => [x.key, r[i] ?? ""])));
    const seen = new Set(rows.map((r) => String(r[dupKey] ?? "").toLowerCase()));
    setImp(recs.map((r) => ({ ...r, _err: !r[firstKey] ? "Missing required field" : r[dupKey] && seen.has(String(r[dupKey]).toLowerCase()) ? "Duplicate" : "" }))); };
  const confirmImport = async () => {
    const ok = imp.filter((r) => !r._err);
    setBusy(true); setImp(null);
    try {
      for (const r of ok) await apiEmployees.create(toApi(r));
      log(`Imported ${ok.length} records (${mod.label}/employee-directory)`); notify(`Imported ${ok.length} records`); await refresh();
    } catch (err) { notify("Import failed: " + err.message, true); await refresh(); }
    setBusy(false);
  };

  if (rows === null && !loadErr) return <div className="card"><p className="muted pad">Loading employees…</p></div>;
  if (loadErr) return <div className="card empty"><L.AlertCircle size={28} /><h3>Couldn't reach the server</h3><p>{loadErr}. Start the backend with <code>php artisan serve</code> in the backend folder, then</p><button className="btn" onClick={refresh}>Retry</button></div>;

  return (<>
    <div className="bar-t">
      <div className="search"><L.Search size={15} /><input placeholder="Search records" value={q} onChange={(e) => { setQ(e.target.value); setPg(0); }} /></div>
      {hasSt && <select value={st} onChange={(e) => { setSt(e.target.value); setPg(0); }}><option value="">All statuses</option>{EMP_STATUS.map((s) => <option key={s}>{s}</option>)}</select>}
      {hasDept && <DeptControls dept={dept} setDept={(v) => { setDept(v); setPg(0); }} order={order} setOrder={(v) => { setOrder(v); setSort({ k: null, d: 1 }); setPg(0); }} />}
      <div className="grow" />
      {can("import") && <button className="btn ghost" onClick={() => fileRef.current.click()}><L.Upload size={15} /> Import CSV</button>}
      {can("export") && <button className="btn ghost" onClick={() => { download(`${EK}.csv`, toCSV(list, cols)); log(`Exported ${EK}`); }}><L.Download size={15} /> Export CSV</button>}
      {can("create") && <button className="btn" onClick={() => setEdit({ status: EMP_STATUS[0], branch: "Chef Lee Main", due: today })}><L.Plus size={15} /> Add record</button>}
      <input ref={fileRef} type="file" accept=".csv" hidden onChange={onFile} />
    </div>
    <div className="card tbl"><table><thead><tr>{cols.map(th)}<th>Actions</th></tr></thead><tbody>
      {view.map((r, i) => <React.Fragment key={r.id}>{hasDept && !sort.k && order === "dept" && r.dept !== view[i - 1]?.dept && <tr className="grp-r"><td colSpan={cols.length + 1}>{r.dept || "No department"}</td></tr>}
        <tr>{cols.map((f) => <td key={f.key}>{f.key === "status" ? (r.status ? <span className={`badge ${sc(r.status)}`}>{r.status}</span> : null) : r[f.key]}</td>)}
        <td className="act">{can("edit") && <button className="icon" title="Edit" onClick={() => setEdit(r)}><L.Pencil size={15} /></button>}
          {can("approve") && hasSt && r.status === "Pending" && <button className="icon" title="Approve" onClick={() => approve(r)}><L.Check size={15} /></button>}
          {can("delete") && <button className="icon" title="Delete" onClick={() => setDel(r)}><L.Trash2 size={15} /></button>}</td></tr></React.Fragment>)}
      {view.length === 0 && <tr><td colSpan={cols.length + 1} className="muted pad">No records found. {can("create") ? "Add a record to get started." : ""}</td></tr>}
    </tbody></table></div>
    <div className="pager"><span className="muted">{list.length} records</span><select className="per" value={per} onChange={(e) => { setPer(+e.target.value); setPg(0); }}><option value={10}>10 / page</option><option value={25}>25 / page</option><option value={9999}>Show all</option></select><button className="icon" disabled={pg === 0} onClick={() => setPg(pg - 1)}><L.ChevronLeft size={16} /></button><span>{pg + 1} / {pages}</span><button className="icon" disabled={pg + 1 >= pages} onClick={() => setPg(pg + 1)}><L.ChevronRight size={16} /></button></div>
    {edit && <Modal title={edit.id ? "Edit record" : "Add record"} close={() => setEdit(null)}><form onSubmit={submit} className="form">
      {fs.map((f) => <label key={f.key}>{f.label}{f.type === "select" ? <select value={edit[f.key] || ""} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
        : f.type === "textarea" ? <textarea rows={3} value={edit[f.key] || ""} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })} />
        : <input type={f.type} value={edit[f.key] ?? ""} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })} />}</label>)}
      <button className="btn" disabled={busy}>Save record</button></form></Modal>}
    {del && <Modal title="Delete record?" close={() => setDel(null)}><p>"{String(del.title).slice(0, 60)}" will be permanently removed.</p><div className="row"><button className="btn ghost" onClick={() => setDel(null)}>Cancel</button><button className="btn" disabled={busy} onClick={doDelete}>Delete</button></div></Modal>}
    {imp && <Modal title="Import preview" close={() => setImp(null)} wide><p className="muted">Columns are matched by position to: {fs.map((f) => f.label).join(", ")}.</p>
      <div className="tbl small"><table><thead><tr>{cols.map((f) => <th key={f.key}>{f.label}</th>)}<th>Check</th></tr></thead><tbody>{imp.slice(0, 10).map((r, i) => <tr key={i}>{cols.map((f) => <td key={f.key}>{r[f.key]}</td>)}<td>{r._err ? <span className="badge Overdue">{r._err}</span> : <span className="badge Approved">OK</span>}</td></tr>)}</tbody></table></div>
      <p>{imp.filter((r) => !r._err).length} valid · {imp.filter((r) => r._err).length} skipped</p>
      <div className="row"><button className="btn ghost" onClick={() => setImp(null)}>Cancel</button><button className="btn" disabled={busy} onClick={confirmImport}>Confirm import</button></div></Modal>}
  </>);
}
