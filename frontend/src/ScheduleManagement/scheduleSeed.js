/* Starting content for Schedule Management, copied from the spreadsheets.
   Names are exactly as written in the sheets. Once someone edits a page the saved copy is used instead of this file. */

/* ---------- Work Schedules: employees per department + reminders ---------- */
export const WORK_SEED = {
  reminders: ["Ms. Lou schedule", "Monday–Wednesday → Chef Lee Main", "Thursday–Saturday → Chef Lee Junior"],
  depts: [
    { name: "Management", hours: "", staff: ["Jeannette", "Lourdes", "Kim"] }, // first column of the sheet has no heading: rename if needed
    { name: "Office", hours: "", staff: ["Sharie", "Ronnel", "Ceejay"] },
    { name: "Admin", hours: "", staff: ["Abequil", "Donna", "Rey-Ann"] },
    { name: "LKG", hours: "", staff: ["Mary", "Kamil", "Ma. Eurgie", "Adrian", "Aries"] },
    { name: "FOH", hours: "Closing 4 is at 6 PM", staff: ["Melvin", "Edwin", "Jeffren", "Chamber", "Eric", "Christian", "Glenjoe", "Adamson", "Carlo"] },
    { name: "BOH", hours: "", staff: ["Arvin", "Josh", "Jolo", "Kitch", "Alpechin", "Jobert"] },
    { name: "Commissary", hours: "Mon–Sat 8:00 AM–5:00 PM · Sun 5:00 AM–1:00 PM", staff: ["Glen"] },
    { name: "Maintenance", hours: "", staff: ["Doloroso"] },
    { name: "Utility", hours: "", staff: [] },
  ],
};

/* ---------- Rest Days: weekly day-off board ----------
   In the sheet the first column has names but no day heading and the Sunday column is empty,
   so that first column is treated as Sunday here. */
export const REST_SEED = {
  Monday: ["Benitez, Mary Angel", "Llabres, Jeffren", "Añonuevo, Adamson", "Aristan, Ana Donna G.", "Lucido, Arvin"],
  Tuesday: ["Botin, Christian", "Castillo, Glen", "Marbella, Rey-ann", "Cardiente, Edwin", "Martillano, Ceejay"],
  Wednesday: ["Guades, Maria Eurgie", "Cardiente, Edwin", "Cerillo, Joshua"],
  Thursday: ["Aringo, Sharie Anne", "Belbes, Chamber", "Diaz, Joanne Joy", "Barrun, Glenjoe", "Cardiente, Edwin"],
  Friday: [],
  Saturday: ["Leyesa, Jeannette", "Padilla, Lourdes", "Esber, Herbert Kim", "Moscoso, Ronnel", "Balila, Jobert"],
  Sunday: ["Daria, Kamil D.", "Bataga, Mark Eric", "Nueros, Melvin D.", "Alpechin, Jose A.", "Hagosojos, Jolo", "Abby"],
};

/* ---------- Shift Assignment: monthly rosters ----------
   Each row is one date (date + weekday are worked out from `start`), cells separated by "|", an empty cell is "". */
const build = (cols, raw) => raw.map((r) => { const a = r.split("|"); while (a.length < cols.length) a.push(""); return a; });

/* Commissary, December 2026 */
const COM_COLS = ["Staff 1", "Staff 2", "Staff 3", "Staff 4", "Staff 5", "Day Off"];
const COM = build(COM_COLS, [
  "Arvin|Josh|Jolo|Kitch||Jose", "Jose|Josh|Kitch|Jolo|Arvin|", "Jose|Josh|Kitch|Arvin||Jolo", "Jose|Jolo|Kitch|Arvin||Josh",
  "Jose|Josh|Kitch|Jolo||", "Jose|Arvin|Kitch|Jolo||Josh", "Arvin|Josh|Kitch|Jolo||Jose", "Jose|Josh|Kitch|Jolo||Arvin",
  "Arvin|Josh|Kitch|Jolo|Jose|", "Jose|Josh|Kitch|Arvin||Jolo", "Arvin|Jolo|Kitch|Jose||Josh", "Arvin|Josh|Kitch|Jolo||",
  "Arvin|Josh|Jolo|Jose||Kitch", "Arvin|Josh|Kitch|Jolo||Jose", "Josh|Jolo|Kitch|Jose||Arvin", "Arvin|Josh|Kitch|Jolo|Jose|",
  "Arvin|Josh|Kitch|Jose||Jolo", "Arvin|Jolo|Kitch|Jose||Josh", "Arvin|Josh|Kitch|Jolo|Jose|", "Arvin|Josh|Jolo|Jose||Kitch",
  "Arvin|Josh|Kitch|Jolo||Jose", "Josh|Jolo|Kitch|Jose||Arvin", "Arvin|Josh|Kitch|Jolo|Jose|", "Arvin|Josh|Kitch|Jose||Jolo",
  "Arvin|Jolo|Kitch|Jose||Josh", "Arvin|Josh|Kitch|Jolo|Jose|", "Arvin|Josh|Jolo|Jose||Kitch", "Arvin|Josh|Kitch|Jolo||Jose",
  "Josh|Jolo|Kitch|Jose||Arvin", "Arvin|Josh|Kitch|Jolo|Jose|", "Arvin|Josh|Kitch|Jose||Jolo",
]);

/* LKG, Nov 30 to Dec 31 2026 (a closing cell can hold two names) */
const LKG_COLS = ["Opening", "Mid", "Closing", "Day Off"];
const LKG = build(LKG_COLS, [
  "Rey-Ann||Donna|Abby", "Donna||Abby|Rey-Ann", "Rey-Ann||Abby|Donna", "Abby||Rey-Ann / Donna|", "Abby||Rey-Ann / Donna|",
  "Donna||Rey-Ann / Abby|", "Abby||Rey-Ann / Donna|", "Rey-Ann||Donna|Abby", "Rey-Ann||Abby|Donna", "Donna||Abby|Rey-Ann",
  "Abby||Rey-Ann / Donna|", "Donna||Rey-Ann / Abby|", "Donna||Rey-Ann / Abby|", "Donna||Rey-Ann / Abby|", "Rey-Ann||Donna|Abby",
  "Rey-Ann||Abby|Donna", "Donna||Abby|Rey-Ann", "Abby||Rey-Ann / Donna|", "Abby||Rey-Ann / Donna|", "Abby||Rey-Ann / Donna|",
  "Abby||Rey-Ann / Donna|", "Rey-Ann||Donna|Abby", "Rey-Ann||Abby|Donna", "Donna||Abby|Rey-Ann", "Donna||Abby / Rey-Ann|",
  "Donna||Abby / Rey-Ann|", "Donna||Abby / Rey-Ann|", "Donna||Abby / Rey-Ann|", "Rey-Ann||Donna|Abby", "Rey-Ann||Abby|Donna",
  "Donna||Abby|Rey-Ann", "Abby||Rey-Ann / Donna|",
]);

/* FOH, December 2026 */
const FOH_COLS = ["Opening", "Mid", "Closing 1", "Closing 2", "Closing 3", "Closing 4 (6 PM)", "Day Off"];
const FOH = build(FOH_COLS, [
  "Moana|Aries|Kamil|Drie||Jho|Mary", "Moana|Aries|Kamil|Mary||Jho|Drie", "Kamil|Aries|Mary|Drie||Jho|Moana", "Moana|Aries|Drie|Kamil||Mica|Jho/Mary",
  "Moana|Aries|Mary|Drie|Kamil|Mica/Jho|", "Aries|Kamil|Mary|Moana|Drie|Jho/Mica|", "Aries|Drie|Jho|Mary||Mica|Kamil/Moana", "Aries|Kamil|Mary|Moana|Drie||Mica",
  "Aries|Kamil|Mary|Moana||Jho/Mica|Drie", "Kamil|Drie|Moana|Mary||Jho/Mica|Aries", "Aries|Kamil|Moana|Mary|Drie|Mica|Jho", "Aries|Mary|Moana|Drie|Kamil|Jho/Mica|",
  "Mary|Drie|Aries|Moana|Kamil|Jho/Mica|", "Mary|Drie|Jho|Moana||Mica|Kamil/Aries", "Moana|Drie|Aries|Kamil||Jho|Mica/Mary", "Mary|Aries|Moana|Kamil||Jho/Mica|Drie",
  "Mary|Drie|Aries|Kamil||Jho/Mica|Moana", "Mary|Drie|Kamil|Aries|Moana|Mica|Jho", "Kamil|Drie|Mary|Moana|Aries|Jho/Mica|", "Kamil|Aries|Moana|Aries|Mary|Jho/Mica|",
  "Kamil|Aries|Moana|Jho|Drie|Mica|Mary", "Kamil|Drie|Mary|Moana||Jho|Mica/Aries", "Kamil|Aries|Moana|Mary||Jho/Mica|Drie", "Kamil|Aries|Drie|Mary|Moana|Jho/Mica|",
  "Kamil|Aries|Drie|Mary|Moana|Jho/Mica|", "Kamil|Moana|Mary|Aries||Jho/Mica|", "Moana|Mary|Kamil|Aries|Drie|Jho/Mica|", "Moana|Drie|Jho|Mary||Mica|Kamil/Aries",
  "Moana|Drie|Aries|Mary||Jho|Mica/Kamil", "Moana|Mary|Kamil|Drie||Jho/Mica|", "Moana|Aries|Kamil|Drie||Jho/Mica|",
]);

/* Kitchen, December 2026 (the same few day patterns repeat, so they are named here) */
const K_COLS = ["Opening Cook", "Opening FP", "Dishwasher Mid", "Dishwasher Closing", "Mid FP", "Closing Cook 1", "Closing Cook 2", "Closing Cook 3", "Closing FP 1", "Closing FP 2", "Inventory 1", "Inventory 2", "Day Off 1", "Day Off 2"];
const K_MON = "Chamber|Botin|Genesis|Carlo||Jeff|Edwin||Adam|Joe|Adam|Joe|Melvin|Eric";
const K_MON2 = "Chamber|Botin|Carlo|Genesis||Jeff|Edwin||Adam|Joe|Adam|Joe|Melvin|Eric"; // Dec 14, 28
const K_TUE = "Chamber|Botin||Genesis|Adam|Melvin|Edwin||Eric|Joe|Eric|Joe|Carlo|Jeff";
const K_WED = "Chamber|Eric||Carlo||Melvin|Jeff||Adam|Joe|Adam|Joe|Botin|Edwin";
const K_FRI = "Jeff|Eric|Carlo|Genesis||Melvin|Edwin||Botin|Adam|Botin|Adam|Joe|Chamber";
const K_SAT = "Chamber|Eric|Carlo|Genesis|Adam|Melvin|Edwin|Jeff|Botin|Joe|Botin|Joe||";
const K_SUN = "Chamber|Eric|Genesis|Carlo|Adam|Melvin|Edwin|Jeff|Botin|Joe|Botin|Joe||";
const K_THU = "Chamber|Eric|Carlo|Genesis|Adam|Melvin|Jeff||Botin|Joe|Botin|Joe||Edwin";
const KITCHEN = build(K_COLS, [
  "Chamber|Eric|Carlo|Genesis|Adam|Melvin|Edwin||Botin|Joe|Botin|Joe|Edwin|", K_WED, K_THU, K_FRI,
  K_SAT, K_SUN, K_MON, K_TUE,
  K_WED, "Chamber|Botin|Genesis|Carlo|Adam|Melvin|Jeff||Eric|Joe|Eric|Joe||Edwin", "Jeff|Botin|Genesis|Carlo||Melvin|Edwin||Adam|Botin|Adam|Botin|Joe|Chamber", "Chamber|Eric|Genesis|Carlo|Adam|Melvin|Edwin|Jeff|Botin|Joe|Botin|Joe||",
  K_SAT, K_MON2, K_TUE, K_WED,
  K_THU, K_FRI, K_SAT, K_SUN,
  K_MON, K_TUE, K_WED, "Chamber|Botin|Genesis|Carlo|Adam|Melvin|Jeff|Edwin|Eric|Joe|Eric|Joe||",
  "Chamber|Botin|Genesis|Carlo||Melvin|Edwin|Jeff|Eric|Joe|Eric|Joe||", "Chamber|Eric|Genesis|Carlo|Adam|Melvin|Edwin|Jeff|Botin|Joe|Botin|Joe||", K_SAT, K_MON2,
  K_TUE, "Chamber|Eric||Carlo||Melvin|Jeff|Edwin|Adam|Joe|Adam|Joe||", "Chamber|Eric|Carlo|Genesis|Adam|Melvin|Jeff|Edwin|Botin|Joe|Botin|Joe||",
]);

export const SHEETS = [
  { id: "commissary", label: "Commissary", title: "Commissary Schedule — December 2026", note: "Hours: 8 AM to 5 PM (Mon–Sat) | Sunday: 5 AM–1 PM", start: "2026-12-01", cols: COM_COLS, rows: COM },
  { id: "lkg", label: "LKG", title: "LKG December Shift Schedule", note: "", start: "2026-11-30", cols: LKG_COLS, rows: LKG },
  { id: "foh", label: "FOH", title: "FOH Schedule — December 2026", note: "Closing 4 ends at 6 PM.", start: "2026-12-01", cols: FOH_COLS, rows: FOH },
  { id: "kitchen", label: "Kitchen", title: "Kitchen Schedule — December 2026", note: "FP = food prep.", start: "2026-12-01", cols: K_COLS, rows: KITCHEN },
];