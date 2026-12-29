const cream = "#F4F0EB";
const navy = "#1A1D46";
const rose = "#D5B0B0";
const slate = "#3B3B5E";
const paper = "#FBF9F6";

const light = Object.freeze({
  background: cream, text: navy, panel: paper, accent: rose, accentText: navy,
  ink: navy, side: slate, secondary: "#EADBD8", subtext: slate, rule: "#D9CFCB",
});
const dark = Object.freeze({
  background: navy, text: cream, panel: slate, accent: rose, accentText: navy,
  ink: navy, side: "#50507A", secondary: "#2A2B52", subtext: "#EBD6D5", rule: "#50507A",
});

export function themeFor(mode) {
  return mode === "dark" ? dark : light;
}
