import React, { useState, useEffect } from "react";
import * as L from "lucide-react";
import { EK, sc, Modal, download, toCSV } from "./Common.jsx";
import { apiDocs, fromApiDoc, toApiDoc } from "../api.js";

/* Employee Management → Other Employment Documents — backed by the Laravel API (/api/employment-documents).
   Government IDs: a matrix — one row per employee, one column per ID type (SSS, PhilHealth,
   Pag-IBIG, TIN/BIR). Click a cell to encode that employee's ID. Add more types to GOV_TYPES.
   Other documents: a record list (contracts, NDAs, requirements…). employee_id links records
   to the Employee Directory; doc rows are mirrored for Dashboard compliance counts. */
const GOV_KEY = "employee-management:government-ids";
const OED_KEY = "employee-management:other-employment-documents";
const GOV_TYPES = ["SSS", "PhilHealth", "Pag-IBIG", "TIN/BIR"];
const GOV_STAT = ["On file", "Pending", "Expired", "Lost"];
const DOCSTAT = ["Submitted", "Pending", "Incomplete", "Not Submitted", "Expired"];
const initials = (n = "") => n.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export default function OtherEmploymentDocuments({ data, setData, can, log, notify }) {
  const emps = (data[EK] || []).filter((e) => e.status !== "Separated");
  const [all, setAll] = useState(null), [err, setErr] = useState("");
  const [gq, setGq] = useState(""), [dq, setDq] = useState("");
  const [view, setView] = useState("all"); // "gov" | "doc" | "all"
  const [edit, setEdit] = useState(null); // { sec: "gov" | "doc", row }
  const [del, setDel] = useState(null);   // { sec, row }
  const [busy, setBusy] = useState(false);

  const refresh = () => apiDocs.list()
    .then((l) => {
      const rs = l.map(fromApiDoc);
      setAll(rs); setErr("");
      // mirror into the shared store: doc rows feed the Dashboard's expiring/incomplete counts
      setData((d) => ({
        ...d,
        [GOV_KEY]: rs.filter((r) => r.section === "gov"),
        [OED_KEY]: rs.filter((r) => r.section === "doc"),
      }));
    })
    .catch((e) => setErr(e.message));
  useEffect(() => { refresh(); }, []);

  const govRows = (all || []).filter((r) => r.section === "gov");
  const docRows = (all || []).filter((r) => r.section === "doc");
  const matchQ = (r, q) => (r.title + " " + (r.ref || "") + " " + (r.idno || "") + " " + (r.notes || "")).toLowerCase().includes(q.toLowerCase());
  const docList = docRows.filter((r) => matchQ(r, dq));
  const empList = emps.filter((e) => (e.title + " " + (e.dept || "")).toLowerCase().includes(gq.toLowerCase()));

  // find the gov-ID record for one employee + ID type
  const govCell = (emp, type) => govRows.find((r) =>
    r.ref === type && (r.empId != null ? String(r.empId) === String(emp.id) : r.title === emp.title));

  const pickEmp = (id) => {
    const emp = emps.find((x) => String(x.id) === String(id));
    return { empId: id || "", title: emp?.title || "", branch: emp?.branch || "", dept: emp?.dept || "" };
  };
  const openAdd = (sec, preset = {}) => setEdit(sec === "gov"
    ? { sec, row: { section: "gov", empId: "", ref: GOV_TYPES[0], idno: "", owner: "", branch: "", due: "", status: GOV_STAT[0], notes: "", ...preset } }
    : { sec, row: { section: "doc", empId: "", title: "", ref: "", owner: "", branch: "", due: "", status: DOCSTAT[1], notes: "", ...preset } });
  const openEdit = (sec, r) => setEdit({ sec, row: { ...r, section: sec } });

  const submit = async (e) => {
    e.preventDefault(); const { sec, row } = edit;
    if (!row.empId && !row.title) return notify("Choose an employee.", true);
    const emp = emps.find((x) => String(x.id) === String(row.empId));
    const rec = { ...row, section: sec, title: emp?.title || row.title, branch: emp?.branch || row.branch || "" };
    if (!String(rec.title).trim()) return notify("Employee is required.", true);
    setBusy(true);
    try {
      if (rec.apiId) await apiDocs.update(rec.apiId, toApiDoc(rec));
      else await apiDocs.create(toApiDoc(rec));
      log(`${sec === "gov" ? "Government ID" : "Document"} ${rec.apiId ? "updated" : "added"}: ${rec.title} — ${rec.ref}`);
      notify(sec === "gov" ? "Government ID saved" : "Document saved"); setEdit(null); await refresh();
    } catch (er) { notify("Save failed: " + er.message, true); }
    setBusy(false);
  };
  const doDelete = async (row) => {
    setBusy(true);
    try { await apiDocs.remove(row.apiId); log(`Record deleted: ${row.title} — ${row.ref}`); notify("Record deleted"); setDel(null); if (edit) setEdit(null); await refresh(); }
    catch (er) { notify("Delete failed: " + er.message, true); }
    setBusy(false);
  };
  const exp = (sec, name) => {
    const rows = sec === "gov" ? govRows : docList;
    const cols = sec === "gov"
      ? [{ key: "title", label: "Employee" }, { key: "ref", label: "ID Type" }, { key: "idno", label: "ID Number" }, { key: "due", label: "Expiry" }, { key: "status", label: "Status" }, { key: "notes", label: "Notes" }]
      : [{ key: "title", label: "Employee" }, { key: "ref", label: "Requirement" }, { key: "owner", label: "Handled By" }, { key: "due", label: "Expiry / Due" }, { key: "status", label: "Status" }, { key: "notes", label: "Notes" }];
    download(name, toCSV(rows.map((r) => ({ ...r, owner: r.owner || "" })), cols)); log(`Exported ${name}`);
  };

  const EmpSel = ({ row, setRow }) => (
    <label>Employee
      <select value={row.empId || ""} onChange={(e) => { const p = pickEmp(e.target.value); setRow({ ...row, ...p, title: p.title || row.title }); }} required>
        <option value="">Choose employee…</option>
        {emps.map((x) => <option key={x.id} value={x.id}>{x.title}{x.dept ? ` · ${x.dept}` : ""}</option>)}
      </select></label>);
  const ActCell = ({ sec, r }) => (
    <td className="act">{can("edit") && <button className="icon" title="Edit" onClick={() => openEdit(sec, r)}><L.Pencil size={15} /></button>}
      {can("delete") && <button className="icon" title="Delete" onClick={() => setDel({ sec, row: r })}><L.Trash2 size={15} /></button>}</td>);

  if (all === null && !err) return <div className="card"><p className="muted pad">Loading documents…</p></div>;
  if (err) return <div className="card empty"><L.AlertCircle size={28} /><h3>Couldn't reach the server</h3><p>{err}</p><button className="btn" onClick={refresh}>Retry</button></div>;

  return (<>
    {/* ---------- view switcher ---------- */}
    <div className="card" style={{ padding: "10px 14px", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <span className="muted" style={{ fontSize: 13 }}>Show:</span>
      {[["gov", "Government IDs"], ["doc", "Other documents"], ["all", "All"]].map(([v, label]) => (
        <button key={v} className={view === v ? "btn" : "btn ghost"} style={{ padding: "6px 14px" }} onClick={() => setView(v)}>{label}</button>))}
    </div>

    {/* ---------- Government IDs: employee × ID-type matrix ---------- */}
    {(view === "gov" || view === "all") && <div className="card">
      <div className="mh"><h3>Government IDs</h3>
        <div className="grow" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <div className="search" style={{ maxWidth: 240 }}><L.Search size={15} /><input placeholder="Search employee" value={gq} onChange={(e) => setGq(e.target.value)} /></div>
          {can("export") && <button className="btn ghost" onClick={() => exp("gov", "government-ids.csv")}><L.Download size={15} /></button>}
        </div></div>
      <div className="tbl"><table><thead><tr><th>Employee</th>{GOV_TYPES.map((t) => <th key={t} style={{ textAlign: "center" }}>{t}</th>)}</tr></thead><tbody>
        {empList.map((e) => <tr key={e.id}>
          <td><span className="av sm">{initials(e.title)}</span> {e.title}<small className="muted" style={{ display: "block" }}>{e.dept || e.branch || ""}</small></td>
          {GOV_TYPES.map((t) => { const r = govCell(e, t); return (
            <td key={t} style={{ textAlign: "center" }}>
              {r ? (
                <button className="tick y" style={{ cursor: "pointer", minWidth: 74 }} title={`${t}: ${r.status}${r.idno ? " · " + r.idno : ""} — click to edit`} onClick={() => can("edit") && openEdit("gov", r)}>
                  {r.status}</button>
              ) : can("create") ? (
                <button className="tick" style={{ cursor: "pointer", minWidth: 74, opacity: .6 }} title={`Add ${t} for ${e.title}`} onClick={() => openAdd("gov", { ...pickEmp(e.id), ref: t })}>+ Add</button>
              ) : <span className="muted">—</span>}
            </td>); })}
        </tr>)}
        {!empList.length && <tr><td colSpan={GOV_TYPES.length + 1} className="muted pad">No employees found.</td></tr>}
      </tbody></table></div>
      <p className="muted" style={{ padding: "0 14px 12px" }}>Click a cell to encode that employee's government ID. To add more ID types, extend GOV_TYPES in the page source.</p>
    </div>}

    {/* ---------- Other documents ---------- */}
    {(view === "doc" || view === "all") && <div className="card">
      <div className="mh"><h3>Other employment documents</h3>
        <div className="grow" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <div className="search" style={{ maxWidth: 240 }}><L.Search size={15} /><input placeholder="Search" value={dq} onChange={(e) => setDq(e.target.value)} /></div>
          {can("export") && <button className="btn ghost" onClick={() => exp("doc", "employment-documents.csv")}><L.Download size={15} /></button>}
          {can("create") && <button className="btn" onClick={() => openAdd("doc")}><L.Plus size={15} /> Add document</button>}
        </div></div>
      <div className="tbl"><table><thead><tr><th>Employee</th><th>Requirement</th><th>Handled by</th><th>Expiry / due</th><th>Status</th><th /></tr></thead><tbody>
        {docList.map((r) => <tr key={r.id}>
          <td><span className="av sm">{initials(r.title)}</span> {r.title}{r.branch ? <small className="muted" style={{ display: "block" }}>{r.branch}</small> : null}</td>
          <td>{r.ref}</td><td className="muted">{r.owner || "—"}</td><td>{r.due || "—"}</td>
          <td><span className={`badge ${sc(r.status)}`}>{r.status}</span></td><ActCell sec="doc" r={r} /></tr>)}
        {!docList.length && <tr><td colSpan={6} className="muted pad">No documents recorded yet.</td></tr>}
      </tbody></table></div>
    </div>}

    {/* ---------- Add / edit ---------- */}
    {edit && <Modal title={edit.sec === "gov" ? (edit.row.apiId ? "Edit government ID" : "Add government ID") : (edit.row.apiId ? "Edit document" : "Add document")} close={() => setEdit(null)}><form className="form" onSubmit={submit}>
      <EmpSel row={edit.row} setRow={(row) => setEdit({ ...edit, row })} />
      {edit.sec === "gov" ? (<>
        <label>ID type<select value={edit.row.ref} onChange={(e) => setEdit({ ...edit, row: { ...edit.row, ref: e.target.value } })}>{GOV_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>ID / contract number<input value={edit.row.idno || ""} onChange={(e) => setEdit({ ...edit, row: { ...edit.row, idno: e.target.value } })} placeholder="e.g. 34-1234567-8" /></label>
        <label>Expiry date<input type="date" value={edit.row.due || ""} onChange={(e) => setEdit({ ...edit, row: { ...edit.row, due: e.target.value } })} /></label>
        <label>Status<select value={edit.row.status} onChange={(e) => setEdit({ ...edit, row: { ...edit.row, status: e.target.value } })}>{GOV_STAT.map((s) => <option key={s}>{s}</option>)}</select></label>
      </>) : (<>
        <label>Requirement<input list="oed-reqs" value={edit.row.ref || ""} onChange={(e) => setEdit({ ...edit, row: { ...edit.row, ref: e.target.value } })} placeholder="e.g. Employment contract, NDA" required />
          <datalist id="oed-reqs">{["Employment contract", "NDA", "Job description", "Agreement", "Certification", "Other"].map((s) => <option key={s} value={s} />)}</datalist></label>
        <label>Handled by<input value={edit.row.owner || ""} onChange={(e) => setEdit({ ...edit, row: { ...edit.row, owner: e.target.value } })} /></label>
        <label>Expiry / due date<input type="date" value={edit.row.due || ""} onChange={(e) => setEdit({ ...edit, row: { ...edit.row, due: e.target.value } })} /></label>
        <label>Status<select value={edit.row.status} onChange={(e) => setEdit({ ...edit, row: { ...edit.row, status: e.target.value } })}>{DOCSTAT.map((s) => <option key={s}>{s}</option>)}</select></label>
      </>)}
      <label>Notes<textarea rows={2} value={edit.row.notes || ""} onChange={(e) => setEdit({ ...edit, row: { ...edit.row, notes: e.target.value } })} /></label>
      <div className="row" style={{ justifyContent: "space-between" }}>
        {edit.row.apiId && can("delete") ? <button type="button" className="btn ghost" disabled={busy} onClick={() => doDelete(edit.row)}><L.Trash2 size={15} /> Delete</button> : <span />}
        <button className="btn" disabled={busy}>Save</button></div></form></Modal>}

    {del && <Modal title="Delete record?" close={() => setDel(null)}><p>"{del.row.title}" — {del.row.ref} will be permanently removed.</p>
      <div className="row"><button className="btn ghost" onClick={() => setDel(null)}>Cancel</button><button className="btn" disabled={busy} onClick={() => doDelete(del.row)}>Delete</button></div></Modal>}
  </>);
}
