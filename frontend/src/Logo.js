// Finds the Chef Lee logo without crashing the build if the file name or folder is slightly different.
// Looks in src/Photos (or src/photos) and src/assets for an image whose name contains "logo",
// then falls back to the first image in Photos. Returns null when nothing is found (the UI shows a "CL" monogram).
const FOUND = import.meta.glob("./{Photos,photos,assets,Assets}/**/*.{png,jpg,jpeg,svg,webp,PNG,JPG,JPEG,SVG,WEBP}", { eager: true, query: "?url", import: "default" });
const entries = Object.entries(FOUND);
const pick = entries.find(([p]) => /chef[-_ ]?lee.*logo|logo.*chef[-_ ]?lee/i.test(p))
  || entries.find(([p]) => /logo/i.test(p))
  || entries.find(([p]) => /\/photos\//i.test(p));
const logo = pick ? pick[1] : null;
export default logo;