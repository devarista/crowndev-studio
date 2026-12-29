const cream = "#F4F0EB";
const navy = "#1A1D46";
const rose = "#D5B0B0";
const slate = "#3B3B5E";
const paper = "#FBF9F6";

// Dark-only look: one navy blueprint canvas. Side A is marked in rose,
// side B in cream on slate; labels and icons carry the meaning without colour.
const dark = Object.freeze({
  background: navy,
  recess: "#11132F",
  panel: "#24274F",
  panelAlt: "#262952",
  deep: "#2A2B52",
  side: slate,
  text: cream,
  subtext: "#EBD6D5",
  accent: rose,
  accentText: navy,
  paper,
  line: "#50507A",
  grid: "#2A2B52",
  rule: "#50507A",
});

export function themeFor() {
  return dark;
}
