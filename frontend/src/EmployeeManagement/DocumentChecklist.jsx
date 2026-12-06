import React, { useState } from "react";
import * as L from "lucide-react";
import { DOCS } from "../seed.js";
import { CHECK_ROWS, arrange, DeptControls, download, q2 } from "./Common.jsx";

/* Employee Management → Document Checklist: one row per employee, tick the documents that are on file.
   Desktop: matrix table. Mobile (≤760px): one card per employee with tappable doc chips. */
const DC_CSS = `
.dc-cards{display:none}
@media(max-width:760px){
  .dc-table{display:none}
  .dc-cards{display:grid;gap:10px}
}
.dc-card{padding:12px 14px}
.dc-card h4{margin:0;font-size:14px}
.dc-card .dc-sub{margin:2px 0 10px;font-size:12px}
.dc-docs{display:flex;flex-wrap:wrap;gap:6px}
.dc-doc{display:inline-flex;align-items:center;gap:5px;font-size:12px;padding:4px 10px;border:1px solid var(--bd);border-radius:999px;cursor:pointer;background:var(--bg);color:var(--ink)}
.dc-doc.y{background:var(--soft);border-color:var(--gold);font-weight:600}
.dc-doc:disabled{cursor:default;opacity:.6}
`;

export default function DocumentChecklist({ data, setData, can, log }) {
  const key = "employee-records:document-checklist", rows = data[key] ?? CHECK_ROWS;
  const [q, setQ] = useState(""), [dept, setDept] = useState(""), [order, setOrder] = useState("entry");
  const list = arrange(rows.filter((r) => (!dept || r.dept === dept) && r.title.toLowerCase().includes(q.toLowerCase())), { k: null, d: 1 }, order);
  const toggle = (r, id) => { if (!can("edit")) return; const docs = r.docs.includes(id) ? r.docs.filter((x) => x !== id) : [...r.docs, id]; setData({ ...data, [key]: rows.map((x) => (x.id === r.id ? { ...x, docs } : x)) }); log(`Checklist ${id} updated for ${r.title}`); };
  const exp = () => download("document-checklist.csv", [["Name", "Department", "Position", ...DOCS.map((d) => d[1])], ...list.map((r) => [r.title, r.dept, r.owner, ...DOCS.map((d) => (r.docs.includes(d[0]) ? "Yes" : ""))])].map((r) => r.map(q2).join(",")).join("\n"));
  return (<>
    <style>{DC_CSS}</style>
    <div className="bar-t"><div className="search"><L.Search size={15} /><input placeholder="Search employee" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <DeptControls dept={dept} setDept={setDept} order={order} setOrder={setOrder} /><div className="grow" />
      {can("export") && <button className="btn ghost" onClick={exp}><L.Download size={15} /> Export CSV</button>}</div>
    <div className="card tbl check dc-table"><table><thead><tr><th>Name</th><th>Position</th>{DOCS.map(([id, l]) => <th key={id} className="dc">{l}</th>)}<th>Done</th></tr></thead><tbody>
      {list.map((r, i) => <React.Fragment key={r.id}>
        {order === "dept" && r.dept !== list[i - 1]?.dept && <tr className="grp-r"><td colSpan={DOCS.length + 3}>{r.dept}</td></tr>}
        <tr><td>{r.title}</td><td className="muted">{r.owner}</td>
          {DOCS.map(([id]) => <td key={id} className="dc"><button className={`tick ${r.docs.includes(id) ? "y" : ""}`} onClick={() => toggle(r, id)} title={can("edit") ? "Click to toggle" : "View only"}>{r.docs.includes(id) && <L.Check size={13} />}</button></td>)}
          <td><span className={`badge ${r.docs.length === DOCS.length ? "Completed" : r.docs.length ? "Pending" : "Overdue"}`}>{r.docs.length}/{DOCS.length}</span></td></tr></React.Fragment>)}
      {!list.length && <tr><td colSpan={DOCS.length + 3} className="muted pad">No employees match.</td></tr>}</tbody></table></div>
    <div className="dc-cards">{list.map((r) => (
      <div key={r.id} className="card dc-card">
        <h4>{r.title}</h4>
        <p className="muted dc-sub">{r.dept}{r.owner ? " · " + r.owner : ""} · <span className={`badge ${r.docs.length === DOCS.length ? "Completed" : r.docs.length ? "Pending" : "Overdue"}`}>{r.docs.length}/{DOCS.length}</span></p>
        <div className="dc-docs">{DOCS.map(([id, l]) => {
          const on = r.docs.includes(id);
          return <button key={id} type="button" className={`dc-doc ${on ? "y" : ""}`} disabled={!can("edit")} onClick={() => toggle(r, id)} title={can("edit") ? "Tap to toggle" : "View only"}>{on && <L.Check size={12} />} {l}</button>;
        })}</div>
      </div>))}
      {!list.length && <div className="card dc-card muted pad">No employees match.</div>}
    </div>
    <p className="muted">Click a box to mark a document as received. Red 0/16 means nothing is on file yet.</p></>);
}
