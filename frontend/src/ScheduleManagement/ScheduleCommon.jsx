/* Shared helpers + CSS for the three Schedule Management pages. */

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]; // same order as Date.getDay()
const p2 = (n) => String(n).padStart(2, "0");
export const iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const todayISO = () => iso(new Date());
export const addDay = (s, n) => { const d = new Date(s + "T00:00:00"); d.setDate(d.getDate() + n); return iso(d); };
export const dayName = (s) => new Date(s + "T00:00:00").toLocaleDateString("en", { weekday: "short" });
export const shortDate = (s) => new Date(s + "T00:00:00").toLocaleDateString("en", { month: "short", day: "numeric" });
export const names = (t) => String(t || "").split(/[\n,]/).map((x) => x.trim()).filter(Boolean); // "a, b" or one per line
export const lines = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);
export const q2 = (c) => `"${String(c ?? "").replace(/"/g, '""')}"`;

export const SCHED_CSS = `
.sch-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.sch-tabs button{font:inherit;font-size:12.5px;padding:6px 14px;border-radius:999px;border:1px solid var(--bd);background:transparent;color:var(--mut);cursor:pointer}
.sch-tabs button.on{background:var(--ink);color:var(--card);border-color:var(--ink)}
.sch-note{margin:0 0 10px;font-size:12.5px}
.sch-now{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;padding:10px 14px;margin-bottom:12px;border-left:3px solid var(--gold)}
.sch-now b{font-weight:700}
.sch-now span{font-size:12.5px}
.sch-now small{margin-right:4px}

/* reminder box */
.sch-rem{padding:12px 16px;margin-bottom:14px;border-left:3px solid var(--gold)}
.sch-rem h3{margin:0 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--gold-d)}
.sch-rem p{margin:2px 0;font-size:13px}
.sch-head{display:flex;align-items:center;justify-content:space-between;gap:8px}

/* department + day cards */
.sch-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.sch-week{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.sch-c{padding:12px 14px;display:flex;flex-direction:column;gap:8px;min-width:0}
.sch-c.today{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold)}
.sch-c header{display:flex;align-items:center;justify-content:space-between;gap:8px}
.sch-c h3{margin:0;font-size:13.5px}
.sch-n{font-size:11px;font-weight:600;background:var(--soft);color:var(--mut);padding:1px 9px;border-radius:999px}
.sch-chips{display:flex;flex-wrap:wrap;gap:5px}
.sch-chip{font-size:12px;padding:3px 10px;border-radius:999px;background:var(--soft)}
.sch-hours{font-size:11.5px;color:var(--mut);margin:0}
.sch-none{font-size:12px;color:var(--mut);margin:0}
.sch-tag{font-size:10.5px;font-weight:700;background:var(--gold);color:#111;padding:1px 8px;border-radius:999px}

/* roster sheet */
.sch-sheet{overflow:auto;max-height:calc(100vh - 330px);min-height:240px}
.sch-sheet table{border-collapse:separate;border-spacing:0;width:100%;font-size:12.5px}
.sch-sheet th,.sch-sheet td{padding:6px 12px;white-space:nowrap;text-align:center;border-bottom:1px solid var(--bd);border-right:1px solid var(--bd);background:var(--card)}
.sch-sheet th{position:sticky;top:0;z-index:3;background:var(--soft);font-size:11.5px;font-weight:700}
.sch-sheet .s1,.sch-sheet .s2{position:sticky;z-index:2}
.sch-sheet .s1{left:0;min-width:74px}
.sch-sheet .s2{left:74px;min-width:52px;box-shadow:1px 0 0 var(--bd)}
.sch-sheet th.s1,.sch-sheet th.s2{z-index:4}
.sch-sheet td.off{background:rgba(180,35,24,.07)}
.sch-sheet th.off{background:rgba(180,35,24,.14)}
.sch-sheet tr.now td{background:rgba(201,162,74,.22)}
.sch-sheet td.hit{background:var(--gold)!important;color:#111;font-weight:700}
.sch-sheet td.act{padding:2px 6px}
.sch-sheet tbody tr:hover td{background:var(--soft)}
.sch-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
`;