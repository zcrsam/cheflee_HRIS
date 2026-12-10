/* =====================================================================
   Biometric integration layer  (no React in here, plain JS)

   Punch shape used by the UI:
     { id, no, ts, device, src }
       no  = user ID on the scanner (matches Employee No. in the directory)
       ts  = device local time "YYYY-MM-DD HH:mm:ss"
       src = "device" | "file" | "manual" | "demo"

   HOW PUNCHES ARE READ (per employee, per work day, in time order)
     Split shift (default)   1 Morning in   2 Morning out   3 Afternoon in   4 Afternoon out   5 OT in   6 OT out
     Straight shift          1 Shift in     2 Shift out     3 OT in          4 OT out
     Shortcuts: split shift with only 2 punches = in + out (break is not paid);
                split shift with 4 punches where the 3rd is at/after shift end = in, out, OT in, OT out.

   SCHEDULE: cfg holds the company default; employee.sched overrides it for one person:
     { in1, out1, in2, out2, split, rest: [0-6] }   (split=false uses in1 = start, out2 = end)
   ===================================================================== */

export const BIO_DEFAULTS = {
  mode: "demo", baseUrl: "", token: "", trigger: false, auto: 0, cursor: "",
  lastSync: "", lastMsg: "", lastOk: true,
  // default schedule (employees can override it in Attendance > Schedules)
  in1: "08:00", out1: "12:00", in2: "13:00", out2: "17:00", split: true, rest: [],
  grace: 10,      // minutes of grace before "late"
  breakMin: 60,   // unpaid break, only used by straight shifts (deducted after 5 hours)
  otMin: 30,      // overtime shorter than this many minutes is ignored
  cutoff: "04:00",
};
export const SCHED_KEYS = ["in1", "out1", "in2", "out2", "split", "rest"];

/* ---------- time helpers ---------- */
export const pad = (n) => String(n).padStart(2, "0");
export const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const stamp = (d = new Date()) => `${ymd(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
export const toDate = (ts) => new Date(String(ts).replace(" ", "T"));
export const addDays = (date, n) => { const d = toDate(date + " 00:00:00"); d.setDate(d.getDate() + n); return ymd(d); };
export const hm = (s = "00:00") => { const [h, m] = String(s).split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const tod = (ts) => { const d = toDate(ts); return d.getHours() * 60 + d.getMinutes(); };
export const idk = (s) => String(s ?? "").trim().replace(/^0+(?=\d)/, "");
export const workDate = (ts, cutoff = "04:00") => { const d = toDate(ts); if (tod(ts) < hm(cutoff)) d.setDate(d.getDate() - 1); return ymd(d); };

/** Only schedule keys are kept, so a dept/default object can't leak stray fields. */
const pickSched = (o) => { const s = {}; if (o) SCHED_KEYS.forEach((k) => { if (o[k] !== undefined) s[k] = o[k]; }); return s; };
/** The schedule that applies to one employee: employee.sched > department schedule (cfg.dept[dept]) > company default.
    employee.sched may be partial (e.g. only rest days) — undefined keys fall through. */
export const schedFor = (cfg, e) => ({
  ...pickSched(cfg), ...pickSched(e && e.dept && cfg.dept ? cfg.dept[e.dept] : null), ...pickSched(e && e.sched),
});
const TIME_KEYS = ["in1", "out1", "in2", "out2", "split"];
/** Where the employee's schedule comes from: "Custom" (own times), "Dept" or "Default". Rest-day-only overrides don't count as custom times. */
export const schedSrc = (cfg, e) => {
  const s = e && e.sched;
  return s && TIME_KEYS.some((k) => s[k] !== undefined) ? "Custom" : e && e.dept && cfg.dept && cfg.dept[e.dept] ? "Dept" : "Default";
};
/** Scheduled paid minutes in one full day for a schedule. */
export const schedMinutes = (s, cfg) => {
  const a = hm(s.in1), b = hm(s.out1), c = hm(s.in2), d = hm(s.out2);
  if (s.split !== false) return Math.max(0, b - a) + Math.max(0, d - c);
  const span = Math.max(0, d - a);
  return span > 300 ? Math.max(0, span - (+cfg.breakMin || 0)) : span;
};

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

/* ---------- file import ---------- */
export function parsePunchFile(text, device = "file") {
  const punches = [], bad = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let cols = null;
  lines.forEach((line, i) => {
    const cells = (line.includes("\t") ? line.split("\t") : line.split(",")).map((c) => c.trim().replace(/^"|"$/g, ""));
    const hasTime = cells.slice(1).some((c) => normTs(c)) || normTs(`${cells[1]} ${cells[2]}`);
    if (i === 0 && !hasTime) {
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

export function mergePunches(logs, incoming, cap = 8000) {
  const seen = new Set(logs.map((l) => l.id || punchId(l)));
  const fresh = [];
  incoming.forEach((p) => { const id = punchId(p); if (!seen.has(id)) { seen.add(id); fresh.push({ ...p, id }); } });
  const all = [...fresh, ...logs.map((l) => (l.id ? l : { ...l, id: punchId(l) }))].sort((a, b) => b.ts.localeCompare(a.ts));
  return { logs: all.slice(0, cap), added: fresh.length };
}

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
      if (h % 10 === 0) return;
      const t = [465 + (h % 40), 720 + ((h >> 2) % 8), 770 + ((h >> 4) % 20), 1020 + ((h >> 3) % 40)];
      if (h % 7 === 0) t.push(t[3] + 5, t[3] + 65 + ((h >> 5) % 90)); // some staff work overtime
      t.forEach((m) => {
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
      for (let i = 0; i < 20; i++) {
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
const ov = (a1, a2, b1, b2) => Math.max(0, Math.min(a2, b2) - Math.max(a1, b1)); // minutes two ranges share

/**
 * One row per employee per work day:
 *  paid   = regular minutes inside the schedule (late and early-out are already left out)
 *  late   = minutes late (morning, and coming back from break), only when past the grace period
 *  under  = scheduled minutes not worked and not explained by lateness (early out, missing half day)
 *  ot     = overtime minutes from the OT in/out pair (ignored if shorter than cfg.otMin)
 *  sr     = scheduled paid minutes for that employee's day
 *  complete = regular punches are all there (payroll only counts complete days)
 *  p      = { in1, out1, in2, out2, otIn, otOut } timestamps for display
 */
export function dtr({ logs, employees, from, to, cfg, leaves = [], now = new Date() }) {
  const grace = +cfg.grace || 0, brk = +cfg.breakMin || 0, otMin = +cfg.otMin || 0;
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
    const s = schedFor(cfg, e), split = s.split !== false;
    const a = hm(s.in1), b = hm(s.out1), c = hm(s.in2), d = hm(s.out2), sr = schedMinutes(s, cfg);
    const ine = (x, w) => (x > w && x <= w + grace ? w : x); // arrival inside grace counts as on time
    dates.forEach((date) => {
      const day = toDate(date + " 00:00:00"), m = (ts) => Math.round((toDate(ts) - day) / 60000);
      const raw = (by.get(idk(e.ref) + "|" + date) || []).sort();
      const t = raw.filter((x, i) => !i || toDate(x) - toDate(raw[i - 1]) > 60000); // ignore double scans within 1 minute
      const n = t.length;
      const r = { id: e.id + date, emp: e, date, t, n, p: { in1: "", out1: "", in2: "", out2: "", otIn: "", otOut: "" }, in: "", out: "", paid: 0, worked: 0, late: 0, under: 0, ot: 0, sr, complete: false, status: "" };
      if (!n) {
        const away = leaves.some((l) => l.title === e.title && date >= l.due && date < addDays(l.due, +l.days || 1));
        const rest = (s.rest || []).includes(day.getDay());
        r.status = away ? "On leave" : rest ? "Rest day" : date === cur && nowMin < a + grace ? "Not in yet" : "No punch";
        rows.push(r); return;
      }
      const p = t.map(m);
      const rc = !split ? 2 : n === 2 ? 2 : n === 4 && p[2] >= d ? 2 : 4; // how many punches belong to the regular shift
      const P = r.p; P.in1 = t[0];
      if (rc === 4) { P.out1 = t[1] || ""; P.in2 = t[2] || ""; P.out2 = t[3] || ""; }
      else if (n >= 2) { if (split && p[1] <= (b + c) / 2) P.out1 = t[1]; else P.out2 = t[1]; }
      if (n >= rc + 1) P.otIn = t[rc];
      if (n >= rc + 2) P.otOut = t[rc + 1];
      r.in = P.in1; r.out = P.out2 || P.out1;
      r.complete = n >= rc;
      const late1 = p[0] - a > grace ? p[0] - a : 0;
      if (r.complete) {
        const p0 = ine(p[0], a);
        if (rc === 4) {
          const late2 = p[2] - c > grace ? p[2] - c : 0;
          r.paid = ov(p0, p[1], a, b) + ov(ine(p[2], c), p[3], c, d); r.late = late1 + late2;
        } else if (split) { r.paid = ov(p0, p[1], a, b) + ov(p0, p[1], c, d); r.late = late1; }
        else { r.paid = ov(p0, p[1], a, d); if (r.paid > 300) r.paid -= brk; r.late = late1; }
        r.under = Math.max(0, sr - r.paid - r.late);
        if (P.otIn && P.otOut) { const o = m(P.otOut) - m(P.otIn); r.ot = o >= otMin ? o : 0; }
      } else r.late = late1;
      r.worked = r.paid;
      if (r.complete && date === cur && nowMin < d) r.complete = false; // today's shift is still running
      r.status = !r.complete ? (date === cur ? "Working" : "Incomplete") : r.late ? "Late" : "Present";
      rows.push(r);
    });
  });
  return rows.sort((a, b) => b.date.localeCompare(a.date) || a.emp.title.localeCompare(b.emp.title));
}