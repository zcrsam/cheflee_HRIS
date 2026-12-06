import React, { useState, useMemo } from "react";
import * as L from "lucide-react";
import { Modal } from "../EmployeeManagement/Common.jsx";

/* Schedule Management → Work Schedules (all in one file)
   December 2026: Commissary · LKG · FOH · Kitchen — same day-by-day table for all four.
   The schedule is FIXED (no free editing). Changes only happen through "Shift Swap",
   which follows the rules below so the admin never gets confused:
     1. Two-way lang: pareho pa rin ang bilang ng pasok at day off ng bawat tao (headcount per day never changes).
     2. Palit day off = parehong linggo (Mon–Sun) lang, para tig-pareho pa rin ang day off nila sa linggong iyon.
     3. Kapareho lang ng team/posisyon ang puwedeng magpalitan (see `groups` per sheet, e.g. Cook ↔ Cook).
     4. Lumipas na araw = locked.
   Every swap is logged (with Undo) and changed rows get a small gold dot.
   Self-contained: data is hardcoded below (one comma-separated line per day, in column order).
   Saved in data["sched:work"] = { v: 4, rows: { commissary, lkg, foh, kitchen }, swaps: [...] }. */
const KEY = "sched:work";
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const col = (h, off = false) => ({ h, off });

/* ---------------- SHEETS + SEED DATA ----------------
   groups    = teams that can swap with each other (omit = everyone in the sheet)
   shiftSwap = also allow "palit shift" on the same day (sheets that have real roles) */
const SHEETS = [
  {
    id: "commissary", tab: "Commissary", start: [2026, 12, 1],
    note: "Hours: 8 AM to 5 PM (Mon–Sat) | Sunday: 5 AM–1 PM",
    cols: [col("Staff 1"), col("Staff 2"), col("Staff 3"), col("Staff 4"), col("Staff 5"), col("Day Off", true)],
    seed: `ARVIN,JOSH,JOLO,KITCH,,JOSE
JOSE,JOSH,KITCH,JOLO,ARVIN,
JOSE,JOSH,KITCH,ARVIN,,JOLO
JOSE,JOLO,KITCH,ARVIN,,JOSH
JOSE,JOSH,KITCH,JOLO,,
JOSE,ARVIN,KITCH,JOLO,,JOSH
ARVIN,JOSH,KITCH,JOLO,,JOSE
JOSE,JOSH,KITCH,JOLO,,ARVIN
ARVIN,JOSH,KITCH,JOLO,JOSE,
JOSE,JOSH,KITCH,ARVIN,,JOLO
ARVIN,JOLO,KITCH,JOSE,,JOSH
ARVIN,JOSH,KITCH,JOLO,,
ARVIN,JOSH,JOLO,JOSE,,KITCH
ARVIN,JOSH,KITCH,JOLO,,JOSE
JOSH,JOLO,KITCH,JOSE,,ARVIN
ARVIN,JOSH,KITCH,JOLO,JOSE,
ARVIN,JOSH,KITCH,JOSE,,JOLO
ARVIN,JOLO,KITCH,JOSE,,JOSH
ARVIN,JOSH,KITCH,JOLO,JOSE,
ARVIN,JOSH,JOLO,JOSE,,KITCH
ARVIN,JOSH,KITCH,JOLO,,JOSE
JOSH,JOLO,KITCH,JOSE,,ARVIN
ARVIN,JOSH,KITCH,JOLO,JOSE,
ARVIN,JOSH,KITCH,JOSE,,JOLO
ARVIN,JOLO,KITCH,JOSE,,JOSH
ARVIN,JOSH,KITCH,JOLO,JOSE,
ARVIN,JOSH,JOLO,JOSE,,KITCH
ARVIN,JOSH,KITCH,JOLO,,JOSE
JOSH,JOLO,KITCH,JOSE,,ARVIN
ARVIN,JOSH,KITCH,JOLO,JOSE,
ARVIN,JOSH,KITCH,JOSE,,JOLO`,
  },
  {
    id: "lkg", tab: "LKG", start: [2026, 11, 30], shiftSwap: true,
    note: "LKG December shift schedule | Noted by: Abequil Daet, Ana Donna Aristan, Rey Ann Marbella",
    cols: [col("Opening"), col("Mid"), col("Closing 1"), col("Closing 2"), col("Day Off", true)],
    seed: `REY-ANN,,DONNA,,ABBY
DONNA,,ABBY,,REY-ANN
REY-ANN,,ABBY,,DONNA
ABBY,,REY-ANN,DONNA,
ABBY,,REY-ANN,DONNA,
DONNA,,REY-ANN,ABBY,
ABBY,,REY-ANN,DONNA,
REY-ANN,,DONNA,,ABBY
REY-ANN,,ABBY,,DONNA
DONNA,,ABBY,,REY-ANN
ABBY,,REY-ANN,DONNA,
DONNA,,REY-ANN,ABBY,
DONNA,,REY-ANN,ABBY,
DONNA,,REY-ANN,ABBY,
REY-ANN,,DONNA,,ABBY
REY-ANN,,ABBY,,DONNA
DONNA,,ABBY,,REY-ANN
ABBY,,DONNA,REY-ANN,
ABBY,,DONNA,REY-ANN,
ABBY,,DONNA,REY-ANN,
ABBY,,DONNA,REY-ANN,
REY-ANN,,DONNA,,ABBY
REY-ANN,,ABBY,,DONNA
DONNA,,ABBY,,REY-ANN
DONNA,,ABBY,REY-ANN,
DONNA,,ABBY,REY-ANN,
DONNA,,ABBY,REY-ANN,
DONNA,,ABBY,REY-ANN,
REY-ANN,,DONNA,,ABBY
REY-ANN,,ABBY,,DONNA
DONNA,,ABBY,,REY-ANN
ABBY,,REY-ANN,DONNA,`,
  },
  {
    id: "foh", tab: "FOH", start: [2026, 12, 1], shiftSwap: true,
    groups: [["MOANA", "ARIES", "KAMIL", "MARY", "DRIE"], ["JHO", "MICA"]],
    note: "Front of house | Closing 4 starts at 6 PM",
    cols: [col("Opening"), col("Mid"), col("Closing 1"), col("Closing 2"), col("Closing 3"), col("Closing 4 (6PM)"), col("Day Off", true)],
    seed: `MOANA,ARIES,KAMIL,DRIE,,JHO,MARY
MOANA,ARIES,KAMIL,MARY,,JHO,DRIE
KAMIL,ARIES,MARY,DRIE,,JHO,MOANA
MOANA,ARIES,DRIE,KAMIL,,MICA,JHO/MARY
MOANA,ARIES,MARY,DRIE,KAMIL,MICA/JHO,
ARIES,KAMIL,MARY,MOANA,DRIE,JHO/MICA,
ARIES,DRIE,JHO,MARY,,MICA,KAMIL/MOANA
ARIES,KAMIL,MARY,MOANA,DRIE,,MICA
ARIES,KAMIL,MARY,MOANA,,JHO/MICA,DRIE
KAMIL,DRIE,MOANA,MARY,,JHO/MICA,ARIES
ARIES,KAMIL,MOANA,MARY,DRIE,MICA,JHO
ARIES,MARY,MOANA,DRIE,KAMIL,JHO/MICA,
MARY,DRIE,ARIES,MOANA,KAMIL,JHO/MICA,
MARY,DRIE,JHO,MOANA,,MICA,KAMIL/ARIES
MOANA,DRIE,ARIES,KAMIL,,JHO,MICA/MARY
MARY,ARIES,MOANA,KAMIL,,JHO/MICA,DRIE
MARY,DRIE,ARIES,KAMIL,,JHO/MICA,MOANA
MARY,DRIE,KAMIL,ARIES,MOANA,MICA,JHO
KAMIL,DRIE,MARY,MOANA,ARIES,JHO/MICA,
KAMIL,ARIES,MOANA,DRIE,MARY,JHO/MICA,
KAMIL,ARIES,MOANA,JHO,DRIE,MICA,MARY
KAMIL,DRIE,MARY,MOANA,,JHO,MICA/ARIES
KAMIL,ARIES,MOANA,MARY,,JHO/MICA,DRIE
KAMIL,ARIES,DRIE,MARY,MOANA,JHO/MICA,
KAMIL,ARIES,DRIE,MARY,MOANA,JHO/MICA,
KAMIL,MOANA,ARIES,MARY,DRIE,JHO/MICA,
MOANA,MARY,KAMIL,ARIES,DRIE,JHO/MICA,
MOANA,DRIE,JHO,MARY,,MICA,KAMIL/ARIES
MOANA,DRIE,ARIES,MARY,,JHO,MICA/KAMIL
MOANA,MARY,ARIES,KAMIL,DRIE,JHO/MICA,
MOANA,MARY,ARIES,KAMIL,DRIE,JHO/MICA,`,
  },
  {
    id: "kitchen", tab: "Kitchen", start: [2026, 12, 1], shiftSwap: true,
    groups: [["CHAMBER", "MELVIN", "EDWIN", "JEFF"], ["ERIC", "BOTIN", "ADAM", "JOE"], ["CARLO", "GENESIS"]],
    note: "Opening · Dishwasher · Mid · Closing · Inventory | Palitan: Cook ↔ Cook, FP ↔ FP, Dishwasher ↔ Dishwasher",
    cols: [
      col("Open Cook"), col("Open FP"), col("Dish Mid"), col("Dish Closing"), col("Mid FP"),
      col("Close Cook 1"), col("Close Cook 2"), col("Close Cook 3"), col("Close FP 1"), col("Close FP 2"),
      col("Inventory 1"), col("Inventory 2"), col("Day Off", true), col("Day Off", true),
    ],
    seed: `CHAMBER,ERIC,CARLO,GENESIS,ADAM,MELVIN,EDWIN,,BOTIN,JOE,BOTIN,JOE,EDWIN,
CHAMBER,ERIC,,CARLO,,MELVIN,JEFF,,ADAM,JOE,ADAM,JOE,BOTIN,EDWIN
CHAMBER,ERIC,CARLO,GENESIS,ADAM,MELVIN,JEFF,,BOTIN,JOE,BOTIN,JOE,,EDWIN
JEFF,ERIC,CARLO,GENESIS,,MELVIN,EDWIN,,BOTIN,ADAM,BOTIN,ADAM,JOE,CHAMBER
CHAMBER,ERIC,CARLO,GENESIS,ADAM,MELVIN,EDWIN,JEFF,BOTIN,JOE,BOTIN,JOE,,
CHAMBER,ERIC,GENESIS,CARLO,ADAM,MELVIN,EDWIN,JEFF,BOTIN,JOE,BOTIN,JOE,,
CHAMBER,BOTIN,GENESIS,CARLO,,JEFF,EDWIN,,ADAM,JOE,ADAM,JOE,MELVIN,ERIC
CHAMBER,BOTIN,,GENESIS,ADAM,MELVIN,EDWIN,,ERIC,JOE,ERIC,JOE,CARLO,JEFF
CHAMBER,ERIC,,CARLO,,MELVIN,JEFF,,ADAM,JOE,ADAM,JOE,BOTIN,EDWIN
CHAMBER,BOTIN,GENESIS,CARLO,ADAM,MELVIN,JEFF,,ERIC,JOE,ERIC,JOE,,EDWIN
JEFF,BOTIN,GENESIS,CARLO,,MELVIN,EDWIN,,ADAM,BOTIN,ADAM,BOTIN,JOE,CHAMBER
CHAMBER,ERIC,GENESIS,CARLO,ADAM,MELVIN,EDWIN,JEFF,BOTIN,JOE,BOTIN,JOE,,
CHAMBER,ERIC,CARLO,GENESIS,ADAM,MELVIN,EDWIN,JEFF,BOTIN,JOE,BOTIN,JOE,,
CHAMBER,BOTIN,CARLO,GENESIS,,JEFF,EDWIN,,ADAM,JOE,ADAM,JOE,MELVIN,ERIC
CHAMBER,BOTIN,,GENESIS,ADAM,MELVIN,EDWIN,,ERIC,JOE,ERIC,JOE,CARLO,JEFF
CHAMBER,ERIC,,CARLO,,MELVIN,JEFF,,ADAM,JOE,ADAM,JOE,BOTIN,EDWIN
CHAMBER,ERIC,CARLO,GENESIS,ADAM,MELVIN,JEFF,,BOTIN,JOE,BOTIN,JOE,,EDWIN
JEFF,ERIC,CARLO,GENESIS,,MELVIN,EDWIN,,BOTIN,ADAM,BOTIN,ADAM,JOE,CHAMBER
CHAMBER,ERIC,CARLO,GENESIS,ADAM,MELVIN,EDWIN,JEFF,BOTIN,JOE,BOTIN,JOE,,
CHAMBER,ERIC,GENESIS,CARLO,ADAM,MELVIN,EDWIN,JEFF,BOTIN,JOE,BOTIN,JOE,,
CHAMBER,BOTIN,GENESIS,CARLO,,JEFF,EDWIN,,ADAM,JOE,ADAM,JOE,MELVIN,ERIC
CHAMBER,BOTIN,,GENESIS,ADAM,MELVIN,EDWIN,,ERIC,JOE,ERIC,JOE,CARLO,JEFF
CHAMBER,ERIC,,CARLO,,MELVIN,JEFF,,ADAM,JOE,ADAM,JOE,BOTIN,EDWIN
CHAMBER,BOTIN,GENESIS,CARLO,ADAM,MELVIN,JEFF,EDWIN,ERIC,JOE,ERIC,JOE,,
CHAMBER,BOTIN,GENESIS,CARLO,,MELVIN,EDWIN,JEFF,ERIC,JOE,ERIC,JOE,,
CHAMBER,ERIC,GENESIS,CARLO,ADAM,MELVIN,EDWIN,JEFF,BOTIN,JOE,BOTIN,JOE,,
CHAMBER,ERIC,CARLO,GENESIS,ADAM,MELVIN,EDWIN,JEFF,BOTIN,JOE,BOTIN,JOE,,
CHAMBER,BOTIN,CARLO,GENESIS,,JEFF,EDWIN,,ADAM,JOE,ADAM,JOE,MELVIN,ERIC
CHAMBER,BOTIN,,GENESIS,ADAM,MELVIN,EDWIN,,ERIC,JOE,ERIC,JOE,CARLO,JEFF
CHAMBER,ERIC,,CARLO,,MELVIN,JEFF,EDWIN,ADAM,JOE,ADAM,JOE,,
CHAMBER,ERIC,CARLO,GENESIS,ADAM,MELVIN,JEFF,EDWIN,BOTIN,JOE,BOTIN,JOE,,`,
  },
];

/* ---------------- helpers ---------------- */
const parse = (s, n) => s.split("\n").map((r) => { const a = r.split(","); while (a.length < n) a.push(""); return a.slice(0, n); });
const SEED_ROWS = Object.fromEntries(SHEETS.map((s) => [s.id, parse(s.seed, s.cols.length)]));
const dateOf = (s, i) => new Date(Date.UTC(s.start[0], s.start[1] - 1, s.start[2] + i));
const iso = (d) => d.toISOString().slice(0, 10);
const todayIso = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
const label = (d) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
const dayLabel = (d) => `${label(d)} · ${DAYS[d.getUTCDay()]}`;
const pretty = (v) => v.toLowerCase().replace(/(^|[\/\-\s])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const weekKey = (d) => { const x = new Date(d.getTime()); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return iso(x); }; // Monday of that week
const tokens = (cell) => (cell ? cell.split("/").map((t) => t.trim()).filter(Boolean) : []);
const grpOf = (s, n) => { if (!s.groups) return 0; const i = s.groups.findIndex((g) => g.includes(n)); return i < 0 ? `x-${n}` : i; };
// where is `name` in this day's row? → { k: column, t: token index, off: is it a day-off column }
const whereIn = (s, row, name) => { for (let k = 0; k < row.length; k++) { const t = tokens(row[k]).indexOf(name); if (t >= 0) return { k, t, off: !!s.cols[k].off }; } return null; };
const swapRow = (s, row, a, b) => {
  const la = whereIn(s, row, a), lb = whereIn(s, row, b);
  if (!la || !lb || la.k === lb.k) return null;
  const next = row.map(tokens);
  next[la.k][la.t] = b; next[lb.k][lb.t] = a;
  return next.map((t) => t.join("/"));
};

const CSS = `
.sa-root{--b:rgba(128,128,128,.28);display:block;width:100%;max-width:100%;min-width:0}
.sa-root *{box-sizing:border-box}
.sa-root .sa-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}
.sa-root .sa-pill{all:unset;box-sizing:border-box;cursor:pointer;padding:5px 14px;border:1px solid var(--b);border-radius:999px;font-size:13px;line-height:20px;opacity:.75}
.sa-root .sa-pill:hover{opacity:1}
.sa-root .sa-pill.on{background:#111;color:#fff;border-color:#111;opacity:1}
@media (prefers-color-scheme:dark){.sa-root .sa-pill.on,.sa-root .sa-btn.pri{background:#f2f2f2;color:#111;border-color:#f2f2f2}}
.sa-root .sa-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 4px}
.sa-root .sa-head h2{margin:0;font-size:16px;font-weight:700;flex:1 1 240px;line-height:1.2}
.sa-root .sa-search{display:flex;align-items:center;gap:6px;border:1px solid var(--b);border-radius:8px;padding:0 8px;height:30px;width:180px}
.sa-root .sa-search input{all:unset;box-sizing:border-box;font-size:13px;width:100%;height:100%}
.sa-root .sa-search input::placeholder{opacity:.5}
.sa-root .sa-btn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:5px;border:1px solid var(--b);border-radius:8px;height:30px;padding:0 10px;font-size:13px;font-weight:600;cursor:pointer}
.sa-root .sa-btn:hover{background:rgba(128,128,128,.12)}
.sa-root .sa-btn.soft{font-weight:500;opacity:.75}
.sa-root .sa-btn.pri{background:#111;color:#fff;border-color:#111}
.sa-root .sa-btn.pri:hover{opacity:.85}
.sa-root .sa-btn:disabled{opacity:.35;cursor:default}
.sa-root .sa-note{margin:0 0 8px;font-size:12px;opacity:.65}
.sa-root .sa-hist{border:1px solid var(--b);border-radius:10px;padding:4px 10px;margin:0 0 8px;font-size:12.5px}
.sa-root .sa-hist div{display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid rgba(128,128,128,.14)}
.sa-root .sa-hist div:last-child{border-bottom:0}
.sa-root .sa-hist span{flex:1}
.sa-root .sa-hist small{opacity:.55;white-space:nowrap}
.sa-root .sa-hist button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:3px;font-size:12px;font-weight:600;opacity:.75}
.sa-root .sa-hist button:hover{opacity:1}
.sa-root .sa-card{border:1px solid var(--b);border-radius:10px;padding:4px 6px;overflow:hidden}
.sa-root .sa-wrap{width:0;min-width:100%;overflow:auto;max-height:calc(100vh - 230px)}
.sa-root .sa-t{border-collapse:separate;border-spacing:0;width:100%;font-size:13px}
.sa-root .sa-t th,.sa-root .sa-t td{padding:0 6px;height:28px;line-height:1.1;text-align:center;white-space:nowrap;border-bottom:1px solid rgba(128,128,128,.16)}
.sa-root .sa-t th{position:sticky;top:0;z-index:2;background:rgba(128,128,128,.2);backdrop-filter:blur(6px);font-size:11.5px;font-weight:700;height:32px;white-space:normal;border-bottom:0}
.sa-root .sa-t th.off{background:rgba(220,120,120,.24)}
.sa-root .sa-t td.off{background:rgba(220,120,120,.08)}
.sa-root .sa-t tbody tr:hover td{background-color:rgba(128,128,128,.1)}
.sa-root .sa-t tr.today td{background-color:rgba(205,175,110,.3)}
.sa-root .sa-t tr.past td{opacity:.55}
.sa-root .sa-t td.hit{font-weight:700;background-color:rgba(255,200,0,.4)!important}
.sa-root .sa-t td .mark{display:inline-block;width:6px;height:6px;border-radius:50%;background:#c9a24a;vertical-align:middle;margin-left:5px}
.sa-root .sa-t td button.sw{all:unset;cursor:pointer;margin-left:5px;padding:2px;opacity:.5;display:inline-flex;vertical-align:middle}
.sa-root .sa-t td button.sw:hover{opacity:1}
.sa-root .sa-t td button.sw:disabled{opacity:.15;cursor:default}
.sa-root .sa-t td.ed{width:30px;padding:0}
.sa-root .sa-t td.ed button{all:unset;cursor:pointer;padding:3px;opacity:.7;display:inline-flex}
.sa-root .sa-t td.ed button:hover{opacity:1}
.sa-root .sa-t td.ed button:disabled{opacity:.2;cursor:default}
.sa-root .sa-empty{padding:16px;text-align:center;opacity:.6;font-size:13px}
.sa-root.sa-f{min-width:min(420px,86vw)}
.sa-root .sa-seg{display:flex;gap:6px;margin:0 0 10px}
.sa-root .sa-seg button{all:unset;cursor:pointer;flex:1;text-align:center;padding:6px 8px;border:1px solid var(--b);border-radius:8px;font-size:13px;font-weight:600;opacity:.7}
.sa-root .sa-seg button.on{background:#111;color:#fff;border-color:#111;opacity:1}
@media (prefers-color-scheme:dark){.sa-root .sa-seg button.on{background:#f2f2f2;color:#111;border-color:#f2f2f2}}
.sa-root .sa-fl{display:block;font-size:12px;opacity:.9;margin:0 0 8px}
.sa-root .sa-sel{display:block;width:100%;height:32px;margin-top:3px;padding:0 8px;border:1px solid var(--b);border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:13px}
.sa-root .sa-sel:disabled{opacity:.45}
.sa-root .sa-hint{margin:0 0 8px;font-size:12px;opacity:.7}
.sa-root .sa-prev{margin:2px 0 10px;padding:8px 10px;border-radius:8px;background:rgba(205,175,110,.2);font-size:12.5px;line-height:1.5}
.sa-root .sa-rules{margin:0 0 10px;padding-left:16px;font-size:11.5px;opacity:.65;line-height:1.5}
.sa-root .sa-actions{display:flex;justify-content:flex-end}
@media(max-width:560px){.sa-root .sa-search{width:100%}}
`;

const Sel = ({ label: lb, value, onChange, disabled, children }) => (
  <label className="sa-fl">{lb}
    <select className="sa-sel" value={value} onChange={onChange} disabled={disabled}>
      <option value="">— pumili —</option>{children}
    </select>
  </label>
);

const NEW_OFF = { mode: "off", a: "", ax: null, b: "", bx: null, date: null };
const NEW_SHIFT = { mode: "shift", a: "", ax: null, b: "", bx: null, date: null };

export default function WorkSchedules({ data, setData, can, log, notify }) {
  const stored = data[KEY];
  const rowsAll = useMemo(() => {
    const saved = stored && stored.v >= 2 ? stored.rows || {} : {};
    const lkgOld = data["sched:shift"] && data["sched:shift"].rows; // earlier standalone LKG data
    return { ...SEED_ROWS, ...(lkgOld ? { lkg: lkgOld } : {}), ...saved };
  }, [stored, data]);
  const swaps = (stored && stored.swaps) || [];

  const [tab, setTab] = useState("commissary");
  const [q, setQ] = useState("");
  const [swap, setSwap] = useState(null);
  const [showHist, setShowHist] = useState(false);

  const sheet = SHEETS.find((s) => s.id === tab);
  const rows = rowsAll[tab];
  const tabSwaps = swaps.filter((s) => s.sheet === tab);
  const today = todayIso();
  const needle = q.trim().toLowerCase();
  const hit = (v) => needle && v && v.toLowerCase().includes(needle);

  const at = (i) => dateOf(sheet, i);
  const past = (i) => iso(at(i)) < today;
  const where = (i, n) => whereIn(sheet, rows[i], n);
  const workOn = (n, i) => { const w = where(i, n); return !!w && !w.off; };
  const offOn = (n, i) => { const w = where(i, n); return !!w && w.off; };
  const idx = rows.map((_, i) => i);
  const grp = (n) => grpOf(sheet, n);

  const people = useMemo(() => {
    const set = new Set();
    rows.forEach((r) => r.forEach((c) => tokens(c).forEach((n) => set.add(n))));
    const g = (n) => { const i = sheet.groups ? sheet.groups.findIndex((x) => x.includes(n)) : 0; return i < 0 ? 99 : i; };
    return [...set].sort((a, b) => g(a) - g(b) || a.localeCompare(b));
  }, [rows, sheet]);

  const shown = rows.map((r, i) => ({ r, i })).filter(({ r }) => !needle || r.some(hit));
  const changed = (i) => rows[i].join("|") !== (SEED_ROWS[tab][i] || []).join("|");

  /* ---------- swap rules (derived options) ---------- */
  const sw = swap;
  const offDatesOf = (n) => idx.filter((i) => !past(i) && offOn(n, i));
  const swapDays = (a, ax, b) => idx.filter((y) => y !== ax && !past(y) && weekKey(at(y)) === weekKey(at(ax)) && offOn(b, y) && workOn(a, y));
  const aOffPeople = sw && sw.mode === "off" ? people.filter((p) => offDatesOf(p).length) : [];
  const aDates = sw && sw.mode === "off" && sw.a ? offDatesOf(sw.a) : [];
  const bPeople = sw && sw.mode === "off" && sw.a && sw.ax !== null
    ? people.filter((p) => p !== sw.a && grp(p) === grp(sw.a) && workOn(p, sw.ax) && swapDays(sw.a, sw.ax, p).length) : [];
  const bDates = sw && sw.mode === "off" && sw.b && sw.ax !== null ? swapDays(sw.a, sw.ax, sw.b) : [];
  const shiftDates = idx.filter((i) => !past(i));
  const sA = sw && sw.mode === "shift" && sw.date !== null ? people.filter((p) => workOn(p, sw.date)) : [];
  const sB = sw && sw.mode === "shift" && sw.a && sw.date !== null
    ? people.filter((p) => p !== sw.a && grp(p) === grp(sw.a) && workOn(p, sw.date) && where(sw.date, p).k !== where(sw.date, sw.a).k) : [];
  const ready = sw && (sw.mode === "off" ? sw.a && sw.ax !== null && sw.b && sw.bx !== null : sw.a && sw.b && sw.date !== null);
  const slot = (i, n) => { const w = where(i, n); return w ? sheet.cols[w.k].h : ""; };

  const persist = (nextRows, nextSwaps) => setData((d) => ({ ...d, [KEY]: { v: 4, rows: { ...rowsAll, [tab]: nextRows }, swaps: nextSwaps } }));
  const patch = (changes) => rows.map((r, i) => { const c = changes.find((x) => x.i === i); return c ? c.after : r; });

  const doSwap = () => {
    let changes, text;
    if (sw.mode === "off") {
      const x = swapRow(sheet, rows[sw.ax], sw.a, sw.b), y = swapRow(sheet, rows[sw.bx], sw.a, sw.b);
      if (!x || !y) return notify("Hindi puwede ang palitang ito.", true);
      changes = [{ i: sw.ax, before: rows[sw.ax], after: x }, { i: sw.bx, before: rows[sw.bx], after: y }];
      text = `Palit day off: ${pretty(sw.a)} (${label(at(sw.ax))}) ↔ ${pretty(sw.b)} (${label(at(sw.bx))})`;
    } else {
      const x = swapRow(sheet, rows[sw.date], sw.a, sw.b);
      if (!x) return notify("Hindi puwede ang palitang ito.", true);
      changes = [{ i: sw.date, before: rows[sw.date], after: x }];
      text = `Palit shift ${label(at(sw.date))}: ${pretty(sw.a)} ↔ ${pretty(sw.b)}`;
    }
    const entry = { id: Date.now().toString(36), ts: Date.now(), sheet: tab, text, changes };
    persist(patch(changes), [entry, ...swaps].slice(0, 100));
    log(`Swap (${sheet.tab}): ${text}`); notify("Napalitan na"); setSwap(null);
  };
  const undo = (e) => {
    if (!e.changes.every((c) => rows[c.i] && rows[c.i].join("|") === c.after.join("|"))) return notify("May sumunod nang palitan sa mga araw na ito, hindi na ma-undo.", true);
    persist(rows.map((r, i) => { const c = e.changes.find((x) => x.i === i); return c ? c.before : r; }), swaps.filter((s) => s.id !== e.id));
    log(`Swap undone (${sheet.tab}): ${e.text}`); notify("Naibalik");
  };
  const reset = () => { persist(parse(sheet.seed, sheet.cols.length), swaps.filter((s) => s.sheet !== tab)); log(`Schedule reset to default: ${sheet.tab}`); notify("Reset to default"); };
  const openFrom = (i) => {
    if (sheet.shiftSwap) return setSwap({ ...NEW_SHIFT, date: i });
    const p = people.find((n) => offOn(n, i));
    setSwap(p ? { ...NEW_OFF, a: p, ax: i } : NEW_OFF);
  };

  const exportCsv = () => {
    // unique headers (e.g. Kitchen has two "Day Off" columns), same names/dates as on screen
    const total = {}, seen = {};
    sheet.cols.forEach((c) => { total[c.h] = (total[c.h] || 0) + 1; });
    const heads = sheet.cols.map((c) => (total[c.h] > 1 ? `${c.h} ${(seen[c.h] = (seen[c.h] || 0) + 1)}` : c.h));
    const esc = (v) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const lines = [["Date", "Day", ...heads]];
    rows.forEach((r, i) => { const d = at(i); lines.push([`${label(d)}, ${d.getUTCFullYear()}`, DAYS[d.getUTCDay()], ...r.map(pretty)]); });
    // BOM + CRLF so Excel, Numbers and Google Sheets all open it cleanly
    const csv = "\uFEFF" + lines.map((l) => l.map(esc).join(",")).join("\r\n") + "\r\n";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${sheet.tab} Schedule - December 2026.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const num = (e) => (e.target.value === "" ? null : Number(e.target.value));

  return (<div className="sa-root">
    <style>{CSS}</style>

    <div className="sa-tabs">
      {SHEETS.map((s) => <button key={s.id} className={"sa-pill" + (tab === s.id ? " on" : "")} onClick={() => { setTab(s.id); setQ(""); setShowHist(false); }}>{s.tab}</button>)}
    </div>

    <div className="sa-head">
      <h2>{sheet.tab} Schedule — December 2026</h2>
      <label className="sa-search"><L.Search size={14} style={{ opacity: .6 }} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a name" /></label>
      {can("edit") && <button className="sa-btn pri" onClick={() => setSwap(NEW_OFF)}><L.ArrowLeftRight size={14} /> Shift Swap</button>}
      {tabSwaps.length > 0 && <button className="sa-btn soft" onClick={() => setShowHist((v) => !v)}><L.History size={14} /> Palitan ({tabSwaps.length})</button>}
      <button className="sa-btn" onClick={exportCsv}><L.Download size={14} /> Export CSV</button>
      {can("edit") && <button className="sa-btn soft" onClick={reset} title="Restore the printed schedule"><L.RotateCcw size={14} /> Reset</button>}
    </div>

    <p className="sa-note">{sheet.note}</p>

    {showHist && tabSwaps.length > 0 && <div className="sa-hist">
      {tabSwaps.slice(0, 15).map((e) => (
        <div key={e.id}>
          <span>{e.text}</span>
          <small>{new Date(e.ts).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</small>
          {can("edit") && <button onClick={() => undo(e)}><L.Undo2 size={12} /> Undo</button>}
        </div>))}
    </div>}

    <div className="sa-card">
      <div className="sa-wrap">
        <table className="sa-t">
          <thead>
            <tr>
              <th>Date</th><th>Day</th>
              {sheet.cols.map((c, k) => <th key={k} className={c.off ? "off" : ""}>{c.h}</th>)}
            </tr>
          </thead>
          <tbody>
            {shown.map(({ r, i }) => {
              const d = at(i);
              const cls = (iso(d) === today ? "today " : "") + (past(i) ? "past" : "");
              return (
                <tr key={i} className={cls}>
                  <td>{label(d)}{changed(i) && <span className="mark" title="Napalitan (hindi na kapareho ng orihinal)" />}{can("edit") && <button className="sw" disabled={past(i)} title={past(i) ? "Past date (locked)" : "Request a swap on this date"} onClick={() => openFrom(i)}><L.ArrowLeftRight size={13} /></button>}</td>
                  <td>{DAYS[d.getUTCDay()]}</td>
                  {r.map((v, k) => <td key={k} className={(sheet.cols[k].off ? "off " : "") + (hit(v) ? "hit" : "")}>{pretty(v)}</td>)}
                </tr>);
            })}
          </tbody>
        </table>
        {!shown.length && <div className="sa-empty">No one named “{q}” in this schedule.</div>}
      </div>
    </div>

    {sw && <Modal title={`Shift Swap · ${sheet.tab}`} close={() => setSwap(null)}>
      <div className="sa-root sa-f">
        {sheet.shiftSwap && <div className="sa-seg">
          <button className={sw.mode === "off" ? "on" : ""} onClick={() => setSwap(NEW_OFF)}>Palit day off</button>
          <button className={sw.mode === "shift" ? "on" : ""} onClick={() => setSwap(NEW_SHIFT)}>Palit shift (same day)</button>
        </div>}

        {sw.mode === "off" ? (<>
          <Sel label="Sino ang magpapalit ng day off?" value={sw.a} onChange={(e) => setSwap({ ...sw, a: e.target.value, ax: null, b: "", bx: null })}>
            {aOffPeople.map((p) => <option key={p} value={p}>{pretty(p)}</option>)}
          </Sel>
          <Sel label="Day off niya (ililipat)" value={sw.ax ?? ""} disabled={!sw.a} onChange={(e) => setSwap({ ...sw, ax: num(e), b: "", bx: null })}>
            {aDates.map((i) => <option key={i} value={i}>{dayLabel(at(i))}</option>)}
          </Sel>
          <Sel label="Swap with" value={sw.b} disabled={sw.ax === null} onChange={(e) => setSwap({ ...sw, b: e.target.value, bx: null })}>
            {bPeople.map((p) => <option key={p} value={p}>{pretty(p)}</option>)}
          </Sel>
          {sw.ax !== null && !bPeople.length && <p className="sa-hint">No eligible swap partner on this date. A partner must be on the same team, scheduled to work that day, and have a day off in the same week.</p>}
          <Sel label="Day off niya (ipapalit)" value={sw.bx ?? ""} disabled={!sw.b} onChange={(e) => setSwap({ ...sw, bx: num(e) })}>
            {bDates.map((i) => <option key={i} value={i}>{dayLabel(at(i))}</option>)}
          </Sel>
          {ready && <div className="sa-prev">
            <div><b>{pretty(sw.a)}</b>: day off {label(at(sw.ax))} → {label(at(sw.bx))} · papasok sa {label(at(sw.ax))} bilang {slot(sw.ax, sw.b)}</div>
            <div><b>{pretty(sw.b)}</b>: day off {label(at(sw.bx))} → {label(at(sw.ax))} · papasok sa {label(at(sw.bx))} bilang {slot(sw.bx, sw.a)}</div>
          </div>}
        </>) : (<>
          <Sel label="Petsa" value={sw.date ?? ""} onChange={(e) => setSwap({ ...NEW_SHIFT, date: num(e) })}>
            {shiftDates.map((i) => <option key={i} value={i}>{dayLabel(at(i))}</option>)}
          </Sel>
          <Sel label="Sino ang magpapalit?" value={sw.a} disabled={sw.date === null} onChange={(e) => setSwap({ ...sw, a: e.target.value, b: "" })}>
            {sA.map((p) => <option key={p} value={p}>{pretty(p)} · {slot(sw.date, p)}</option>)}
          </Sel>
          <Sel label="Swap with" value={sw.b} disabled={!sw.a} onChange={(e) => setSwap({ ...sw, b: e.target.value })}>
            {sB.map((p) => <option key={p} value={p}>{pretty(p)} · {slot(sw.date, p)}</option>)}
          </Sel>
          {sw.a && !sB.length && <p className="sa-hint">Walang kapareho niyang team na puwedeng palitan sa araw na ito.</p>}
          {ready && <div className="sa-prev">
            <div><b>{pretty(sw.a)}</b>: {slot(sw.date, sw.a)} → {slot(sw.date, sw.b)}</div>
            <div><b>{pretty(sw.b)}</b>: {slot(sw.date, sw.b)} → {slot(sw.date, sw.a)}</div>
          </div>}
        </>)}

        <ul className="sa-rules">
          <li>Dalawahang palitan lang: pareho pa rin ang bilang ng pasok at day off ng bawat isa.</li>
          <li>Palit day off: parehong linggo (Mon–Sun) lang.</li>
          <li>Kapareho lang ng team o posisyon ang puwedeng magpalitan.</li>
          <li>Hindi na mapapalitan ang lumipas na araw.</li>
        </ul>
        <div className="sa-actions"><button className="sa-btn pri" disabled={!ready} onClick={doSwap}><L.Check size={14} /> Confirm palitan</button></div>
      </div>
    </Modal>}
  </div>);
}