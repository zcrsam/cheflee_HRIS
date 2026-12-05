// Document checklist columns: [id, label]
export const DOCS = [["sss", "SSS"], ["ph", "PhilHealth"], ["brgy", "Barangay Clearance"], ["pag", "Pag-IBIG"], ["tin", "TIN / BIR"], ["nbi", "NBI / Police Clearance"], ["pic", "2x2 Pic"], ["pds", "PDS"], ["res", "Resume / Bio-Data"], ["birth", "Birth Certificate"], ["coe", "Certificate of Employment"], ["dip", "Diploma"], ["cert", "Certificates"], ["eval", "Evaluation"], ["memo", "Memo"], ["med", "Med Cert"]];

// Real employee list (35), kept in the order of the source checklist (data entry order).
// Format: name | position | department | documents on file
export const EMP = `Leyesa, Jeannette||ADMIN|sss,brgy,nbi,pds,birth,cert,eval
Padilla, Lourdes||ADMIN|ph,brgy,tin,nbi,pds,res,eval
Aringo, Sharie Anne||ADMIN|sss,ph,pag,nbi,pic,pds,res,birth
Esber, Herbert Kim||ADMIN|
Moscoso, Ronnel|Admin Assistant|ADMIN|sss,nbi,pic,pds,res,coe
Martillano, Ceejay|Admin Assistant|ADMIN|sss,ph,brgy,pic,pds,res,birth
Daet, Abequil||LKG|brgy,pic,pds,res,birth
Aristan, Ana Donna G.||LKG|sss,ph,pag,nbi,pds,res,birth,dip,eval
Marbella, Rey-ann||LKG|brgy,nbi,pic,birth
Benitez, Mary Angel||FOH|ph,brgy,pag,nbi,birth,eval,memo
Daria, Kamil D.||FOH|sss,ph,brgy,pag,nbi,pds,eval
Guades, Maria Eurgie||FOH|sss,ph,pag,tin,nbi,pic,pds,res,memo
Ludovice, Aries|FOH Staff|FOH|sss,ph,brgy,pag,nbi,pic,pds,res,birth,coe
Castillo, Adrian Luis||FOH|sss,ph,brgy,pag,nbi,pds,birth,eval
Nueros, Melvin D.||KITCHEN|nbi,birth,eval,memo
Cardiente, Edwin||KITCHEN|
Llabres, Jeffren||KITCHEN|sss,ph,brgy,pag,nbi,pic,res,eval,memo
Belbes, Chamber||KITCHEN|sss,ph,brgy,pag,tin,nbi,pds,res,birth,coe,dip,eval
Botin, Christian||KITCHEN|sss,ph,brgy,pag,pic,pds,res,birth,memo,med
Bataga, Mark Eric||KITCHEN|sss,ph,brgy,pag,nbi,pic,pds,res,birth,eval,memo
Añonuevo, Adamson||KITCHEN|sss,ph,brgy,pag,tin,nbi,pds,res,memo
Arcos, Carlo|Dishwasher|KITCHEN|pds,res
Barrun, Glenjoe||KITCHEN|
Alpechin, Jose A.||COMMISSARY|brgy,pag,tin,nbi,pds,birth,eval,memo
Lucido, Arvin||COMMISSARY|
Cerillo, Joshua||COMMISSARY|
Hagosojos, Jolo||COMMISSARY|
Aguilar, Kitch Anthony||COMMISSARY|
Balila, Jobert||COMMISSARY|
Castillo, Glen||MAINTENANCE|
Doloroso, Ranada Jay||UTILITY|
Diaz, Joanne Joy||PART-TIME|
Barrun, John Glenjoe||PART-TIME|
Belleza, Genesis Evangelion||PART-TIME|
Abane, Sarah C.|Admin Staff|ADMIN|sss,ph,brgy,pag,nbi,pic,birth,dip,cert`.split("\n").map((l) => l.split("|"));

// Date hired (from Employee's Document Checklist). Employees not listed have no entry date yet.
export const HIRED = {
  "Leyesa, Jeannette": "2021-05-18", "Padilla, Lourdes": "2021-12-02", "Aringo, Sharie Anne": "2024-10-31",
  "Moscoso, Ronnel": "2026-09-21", "Martillano, Ceejay": "2026-09-21", "Daet, Abequil": "2025-07-31",
  "Aristan, Ana Donna G.": "2025-09-01", "Daria, Kamil D.": "2024-06-06", "Guades, Maria Eurgie": "2024-10-31",
  "Ludovice, Aries": "2026-09-24", "Nueros, Melvin D.": "2019-01-22", "Llabres, Jeffren": "2025-05-19",
  "Belbes, Chamber": "2025-10-07", "Botin, Christian": "2024-08-01", "Bataga, Mark Eric": "2025-05-09",
  "Añonuevo, Adamson": "2025-08-14", "Arcos, Carlo": "2026-09-16", "Alpechin, Jose A.": "2019-12-04",
  "Castillo, Glen": "2023-05-11", "Abane, Sarah C.": "2026-12-04",
};