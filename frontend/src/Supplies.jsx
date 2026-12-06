import React, { useState, useEffect } from "react";
import * as L from "lucide-react";
import { Modal } from "./EmployeeManagement/Common.jsx";
import { apiSupplies, fromApiSupply, toApiSupply } from "./api.js";

/* Office Supplies — backed by the Laravel API (/api/supplies). */
const SP_CSS = `
.sp-tbl{overflow:auto;max-height:calc(100vh - 260px);min-height:180px}
.sp-tbl thead th{position:sticky;top:0;z-index:2}
@media(max-width:560px){
  .sp-tbl th,.sp-tbl td{padding:8px 10px;font-size:13px}
  .sp-tbl td:first-child{white-space:normal;min-width:110px}
  .sp-tbl{max-height:calc(100vh - 300px)}
  .sp-bar .search{flex:1 1 160px}
}
`;
const qtyNum = (q) => { const n = parseFloat(String(q ?? "").replace(/,/g, "")); return Number.isFinite(n) ? n : null; };
const SORTS = {
  az: (a, b) => a.name.localeCompare(b.name),
  za: (a, b) => b.name.localeCompare(a.name),
  qtyDesc: (a, b) => (qtyNum(b.qty) ?? -1) - (qtyNum(a.qty) ?? -1) || a.name.localeCompare(b.name),
  qtyAsc: (a, b) => (qtyNum(a.qty) ?? Infinity) - (qtyNum(b.qty) ?? Infinity) || a.name.localeCompare(b.name),
};

export default function Supplies({ can, log, notify }) {
  const [list, setList] = useState(null), [err, setErr] = useState("");
  const [q, setQ] = useState(""), [sort, setSort] = useState("az");
  const [edit, setEdit] = useState(null), [del, setDel] = useState(null), [busy, setBusy] = useState(false);

  const refresh = () => apiSupplies.list()
    .then((l) => { setList(l.map(fromApiSupply)); setErr(""); })
    .catch((e) => setErr(e.message));
  useEffect(() => { refresh(); }, []);

  const view = (list || []).filter((s) => s.name.toLowerCase().includes(q.toLowerCase())).sort(SORTS[sort]);

  const submit = async (e) => {
    e.preventDefault(); const s = edit;
    if (!String(s.name || "").trim()) return notify("Item name is required.", true);
    setBusy(true);
    try {
      if (s.id) await apiSupplies.update(s.id, toApiSupply(s)); else await apiSupplies.create(toApiSupply(s));
      log(`Supply ${s.id ? "updated" : "added"}: ${s.name}`); notify("Supply saved"); setEdit(null); await refresh();
    } catch (er) { notify("Save failed: " + er.message, true); }
    setBusy(false);
  };
  const doDelete = async () => {
    setBusy(true);
    try { await apiSupplies.remove(del.id); log(`Supply deleted: ${del.name}`); notify("Supply deleted"); setDel(null); await refresh(); }
    catch (er) { notify("Delete failed: " + er.message, true); }
    setBusy(false);
  };

  if (list === null && !err) return <div className="card"><p className="muted pad">Loading supplies…</p></div>;
  if (err) return <div className="card empty"><L.AlertCircle size={28} /><h3>Couldn't reach the server</h3><p>{err}</p><button className="btn" onClick={refresh}>Retry</button></div>;

  return (<>
    <style>{SP_CSS}</style>
    <div className="bar-t sp-bar">
      <div className="search"><L.Search size={15} /><input placeholder="Search supplies" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <select value={sort} onChange={(e) => setSort(e.target.value)} title="Sort">
        <option value="az">Name A–Z</option><option value="za">Name Z–A</option>
        <option value="qtyDesc">Quantity: high to low</option><option value="qtyAsc">Quantity: low to high</option>
      </select>
      <div className="grow" />
      <span className="muted">{view.length} item{view.length === 1 ? "" : "s"}</span>
      {can("create") && <button className="btn" onClick={() => setEdit({ name: "", qty: "" })}><L.Plus size={15} /> Add supply</button>}
    </div>
    <div className="card tbl sp-tbl"><table><thead><tr><th>Supply</th><th>Quantity</th><th /></tr></thead><tbody>
      {view.map((s) => <tr key={s.id}>
        <td>{s.name}</td><td>{s.qty || <span className="muted">—</span>}</td>
        <td className="act">{can("edit") && <button className="icon" title="Edit" onClick={() => setEdit(s)}><L.Pencil size={15} /></button>}
          {can("delete") && <button className="icon" title="Delete" onClick={() => setDel(s)}><L.Trash2 size={15} /></button>}</td></tr>)}
      {!view.length && <tr><td colSpan={3} className="muted pad">No supplies match.</td></tr>}
    </tbody></table></div>
    <p className="muted">Supplies are stored in the database.</p>

    {edit && <Modal title={edit.id ? "Edit supply" : "Add supply"} close={() => setEdit(null)}><form className="form" onSubmit={submit}>
      <label>Item<input value={edit.name} placeholder="e.g. Ballpen" onChange={(e) => setEdit({ ...edit, name: e.target.value })} required /></label>
      <label>Quantity<input value={edit.qty} placeholder="e.g. 2 box" onChange={(e) => setEdit({ ...edit, qty: e.target.value })} /></label>
      <button className="btn" disabled={busy}>Save supply</button></form></Modal>}
    {del && <Modal title="Delete supply?" close={() => setDel(null)}><p>"{del.name}" will be permanently removed.</p><div className="row"><button className="btn ghost" onClick={() => setDel(null)}>Cancel</button><button className="btn" disabled={busy} onClick={doDelete}>Delete</button></div></Modal>}
  </>);
}
