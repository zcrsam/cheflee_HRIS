/* =====================================================================
   Biometric integration layer  (no React in here — plain JS)

   The UI only ever sees ONE punch shape:
     { id, no, ts, device, src }
       no     = the user ID registered on the scanner (matches Employee No. in the directory)
       ts     = device local time as "YYYY-MM-DD HH:mm:ss"  (no timezone, same as the scanner shows)
       device = scanner id/name, src = "device" | "file" | "manual" | "demo"

   To plug in a real scanner you only need ONE of these:
     1. http adapter  -> your Laravel server exposes the 3 endpoints below (recommended)
     2. file import   -> export from the scanner (USB / ZKAccess / ZKBio) and import in the UI

   Why a server? Browsers can't talk to a scanner directly (raw TCP on the LAN, CORS, https).
   The usual setups are:
     a) ADMS / "cloud server" mode: set the scanner's server address to your Laravel app. The device
        POSTs punches to your server (ZKTeco: /iclock/cdata). You save them to a table.
     b) Pull mode: Laravel connects to the scanner (ZKTeco default port 4370) with a PHP library
        and saves the punches. Check which library supports your exact model.
   Either way the frontend just reads from your server:

     GET  {baseUrl}/devices                -> { devices: [{ id, name, branch, status, lastSeen }] }
     GET  {baseUrl}/punches?since=CURSOR   -> { punches: [{ no, ts, device }], cursor, more }
     POST {baseUrl}/sync                   -> optional: tell the server to pull from the scanner now
     Auth: "Authorization: Bearer <token>" if a token is set. Allow this site's origin in CORS.
   ===================================================================== */

export const BIO_DEFAULTS = {
  mode: "demo",       // "demo" | "http" | "file"
  baseUrl: "", token: "", trigger: false, auto: 0, cursor: "",
  lastSync: "", lastMsg: "", lastOk: true,
  schedIn: "08:00", schedOut: "17:00", grace: 10, breakMin: 60,
  cutoff: "04:00",    // punches before this time belong to the previous work day (late-night closing)
};

/* ---------- time helpers (all local time, string based) ---------- */
export const pad = (n) => String(n).padStart(2, "0");
export const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const stamp = (d = new Date()) => `${ymd(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
export const toDate = (ts) => new Date(String(ts).replace(" ", "T"));
export const addDays = (date, n) => { const d = toDate(date + " 00:00:00"); d.setDate(d.getDate() + n); return ymd(d); };
const hm = (s = "00:00") => { const [h, m] = String(s).split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const tod = (ts) => { const d = toDate(ts); return d.getHours() * 60 + d.getMinutes(); };
/** Scanner IDs are compared without leading zeros so "007" matches "7". */
export const idk = (s) => String(s ?? "").trim().replace(/^0+(?=\d)/, "");
export const workDate = (ts, cutoff = "04:00") => { const d = toDate(ts); if (tod(ts) < hm(cutoff)) d.setDate(d.getDate() - 1); return ymd(d); };

/** Accepts ISO (with or without timezone) and M/D/YYYY h:mm[:ss] [AM|PM]. Returns "YYYY-MM-DD HH:mm:ss" or null. */
export function normTs(v) {
  const s = String(v ?? "").trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:?\d{2})?$/);
  if (m) return m[7] ? stamp(new Date(s.replace(" ", "T"))) : `${m[1]}-${m[2]}-${m[3]} ${pad(m[4])}:${m[5]}:${m[6] || "00"}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (m) {
    let h = +m[4];
    if (m[7]) { const pm = m[7].toUpperCase() === "PM"; if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; }
    return `${m[3]}-${pad(m[1])}-${pad(m[2])} ${pad(h)}:${m[5]}:${m[6] || "00"}`;
  }
  return null;
}
const punchId = (p) => `${idk(p.no)}|${p.ts}`;

/* ---------- file import (ZKTeco .dat / .txt tab-separated, or any CSV) ---------- */
export function parsePunchFile(text, device = "file") {
  const punches = [], bad = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let cols = null;
  lines.forEach((line, i) => {
    const cells = (line.includes("\t") ? line.split("\t") : line.split(",")).map((c) => c.trim().replace(/^"|"$/g, ""));
    const hasTime = cells.slice(1).some((c) => normTs(c)) || normTs(`${cells[1]} ${cells[2]}`);
    if (i === 0 && !hasTime) { // header row
      cols = {
        no: cells.findIndex((c) => /^(id|no|pin|user.?id|employee.*|badge.*)$/i.test(c)),
        ts: cells.findIndex((c) => /time|date/i.test(c)),
      };
      return;
    }
    const no = cells[cols && cols.no >= 0 ? cols.no : 0];
    const tsCell = cells[cols && cols.ts >= 0 ? cols.ts : 1];
    const ts = normTs(tsCell) || normTs(`${cells[1]} ${cells[2]}`);
    if (!no || !ts) return bad.push(line);
    punches.push({ no: String(no).trim(), ts, device, src: "file" });
  });
  return { punches, bad };
}

/* ---------- merge (de-duplicates by ID + time) ---------- */
export function mergePunches(logs, incoming, cap = 8000) { // cap keeps the localStorage demo small; remove once on a real DB
  const seen = new Set(logs.map((l) => l.id || punchId(l)));
  const fresh = [];
  incoming.forEach((p) => { const id = punchId(p); if (!seen.has(id)) { seen.add(id); fresh.push({ ...p, id }); } });
  const all = [...fresh, ...logs.map((l) => (l.id ? l : { ...l, id: punchId(l) }))].sort((a, b) => b.ts.localeCompare(a.ts));
  return { logs: all.slice(0, cap), added: fresh.length };
}

/** Punch IDs in the logs that don't match any employee. */
export function unknownIds(logs, employees) {
  const refs = new Set(employees.map((e) => idk(e.ref)).filter(Boolean));
  const m = new Map();
  logs.forEach((l) => {
    const k = idk(l.no); if (refs.has(k)) return;
    const o = m.get(k) || { no: l.no, n: 0, last: "" };
    o.n++; if (l.ts > o.last) o.last = l.ts; m.set(k, o);
  });
  return [...m.values()].sort((a, b) => b.last.localeCompare(a.last));
}

/* ---------- adapters ---------- */
const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
function demoPunches(employees, days = 3) {
  const out = [], now = stamp();
  for (let i = 0; i < days; i++) {
    const d = new Date(); d.setDate(d.getDate() - i); const date = ymd(d);
    employees.forEach((e) => {
      if (!e.ref || e.status === "Separated") return;
      const h = hash(String(e.ref) + date);
      if (h % 10 === 0) return; // pretend ~10% have no punch
      [465 + (h % 40), 1020 + ((h >> 3) % 40)].forEach((m) => {
        const ts = `${date} ${pad(Math.floor(m / 60))}:${pad(m % 60)}:${pad(h % 60)}`;
        if (ts <= now) out.push({ no: String(e.ref), ts, device: "demo-1", src: "demo" });
      });
    });
  }
  return out;
}

async function call(cfg, path, opt = {}) {
  if (!cfg.baseUrl) throw new Error("Enter the server URL first.");
  let r;
  try {
    r = await fetch(cfg.baseUrl.replace(/\/$/, "") + path, {
      ...opt, headers: { Accept: "application/json", ...(cfg.token ? { Authorization: `Bearer ${cfg.token}` } : {}) },
    });
  } catch { throw new Error("Can't reach the server. Check the URL, and that the server allows this site (CORS)."); }
  if (r.status === 401 || r.status === 403) throw new Error("The server rejected the token.");
  if (!r.ok) throw new Error(`Server replied ${r.status}.`);
  return r.json();
}

export const adapters = {
  demo: {
    label: "Demo (simulated punches)",
    async test() { return { devices: [{ id: "demo-1", name: "Demo scanner", branch: "Chef Lee Main", status: "Online", lastSeen: stamp() }] }; },
    async pull({ employees }) {
      const punches = demoPunches(employees);
      return { punches, cursor: "", note: punches.length || employees.some((e) => e.ref) ? undefined : "Demo needs employees with a Biometric ID. Set them in the Biometric IDs tab." };
    },
  },
  http: {
    label: "Server API (Laravel)",
    async test(cfg) { const r = await call(cfg, "/devices"); return { devices: Array.isArray(r) ? r : r.devices || [] }; },
    async pull({ cfg, since }) {
      if (cfg.trigger) await call(cfg, "/sync", { method: "POST" });
      let cursor = since || "", all = [];
      for (let i = 0; i < 20; i++) { // follow pagination, max 20 pages per sync
        const r = await call(cfg, `/punches?since=${encodeURIComponent(cursor)}`);
        all.push(...(r.punches || [])); cursor = r.cursor ?? cursor;
        if (!r.more) break;
      }
      const punches = all.map((p) => { const ts = normTs(p.ts); return ts && p.no != null ? { no: String(p.no).trim(), ts, device: p.device || "", src: "device" } : null; }).filter(Boolean);
      return { punches, cursor };
    },
  },
  file: {
    label: "File import only (USB export)",
    async test() { return { devices: [] }; },
    async pull() { return { punches: [], cursor: "", note: "File mode: use Import file instead." }; },
  },
};

/* ---------- Daily Time Record ---------- */
export function dtr({ logs, employees, from, to, cfg, leaves = [], now = new Date() }) {
  const sIn = hm(cfg.schedIn), sOut = hm(cfg.schedOut), grace = +cfg.grace || 0;
  const cur = workDate(stamp(now), cfg.cutoff);
  const nowMin = (now - toDate(cur + " 00:00:00")) / 60000;
  const by = new Map();
  logs.forEach((l) => {
    const d = workDate(l.ts, cfg.cutoff); if (d < from || d > to) return;
    const k = idk(l.no) + "|" + d; if (!by.has(k)) by.set(k, []); by.get(k).push(l.ts);
  });
  const dates = [];
  for (let d = from, n = 0; d <= to && n < 93; d = addDays(d, 1), n++) dates.push(d);
  const rows = [];
  employees.forEach((e) => {
    if (!e.ref || e.status === "Separated") return;
    dates.forEach((date) => {
      const raw = (by.get(idk(e.ref) + "|" + date) || []).sort();
      const t = raw.filter((x, i) => !i || toDate(x) - toDate(raw[i - 1]) > 60000); // ignore double scans within 1 minute
      const r = { id: e.id + date, emp: e, date, in: t[0] || "", out: t.length > 1 ? t[t.length - 1] : "", n: t.length, worked: 0, late: 0, under: 0, status: "" };
      if (!t.length) {
        const away = leaves.some((l) => l.title === e.title && date >= l.due && date < addDays(l.due, +l.days || 1));
        r.status = away ? "On leave" : date === cur && nowMin < sIn + grace ? "Not in yet" : "No punch";
      } else r.status = t.length === 1 ? (date === cur ? "Working" : "Incomplete") : "Present";
      if (r.in) { const late = tod(r.in) - sIn; if (late > grace) { r.late = late; if (r.status === "Present") r.status = "Late"; } }
      if (r.out) {
        let w = Math.round((toDate(r.out) - toDate(r.in)) / 60000);
        if (w > 300) w -= +cfg.breakMin || 0;
        r.worked = Math.max(0, w);
        if (sOut > sIn && r.out.slice(0, 10) === date) { const u = sOut - tod(r.out); if (u > 0) r.under = u; }
      }
      rows.push(r);
    });
  });
  return rows.sort((a, b) => b.date.localeCompare(a.date) || a.emp.title.localeCompare(b.emp.title));
}