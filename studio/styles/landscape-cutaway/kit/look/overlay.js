// HTML overlay per scene: title (plain text for terrain scenes, navy chip
// for mechanism scenes), part labels, the big demo caption line with rose
// keywords, and the illustrative-demo pill.
export function createOverlay(container, fixture) {
  const sheet = document.createElement("div");
  sheet.className = "lc-sheet";
  sheet.hidden = true;

  const title = document.createElement("div");
  title.className = fixture.chip ? "lc-chip" : "lc-title";
  title.textContent = fixture.title;
  sheet.appendChild(title);

  if (fixture.demo) {
    const pill = document.createElement("div");
    pill.className = "lc-demo";
    pill.textContent = "Illustrative demo";
    sheet.appendChild(pill);
  }

  const labels = fixture.labels.map(({ text, x, y }) => {
    const el = document.createElement("div");
    el.className = "lc-label";
    el.style.left = `${x}%`;
    el.style.top = `${y}%`;
    el.textContent = text;
    sheet.appendChild(el);
    return el;
  });

  const line = document.createElement("div");
  line.className = "lc-line";
  for (const tok of fixture.demoLine ?? []) {
    const span = document.createElement("span");
    span.textContent = tok.t;
    if (tok.a) span.className = "accent";
    line.append(span, document.createTextNode(" "));
  }
  sheet.appendChild(line);

  container.appendChild(sheet);

  return {
    sheet,
    update(state, captionsOn) {
      for (const el of labels) el.style.opacity = String(state.labelAlpha);
      line.style.opacity = captionsOn ? "0" : "1";
      if (!fixture.chip) {
        const night = (state.nightMix ?? 0) > 0.5;
        title.style.color = night ? "#F4F0EB" : "#1A1D46";
        title.style.textShadow = night ? "0 2px 0 rgba(26,29,70,0.9)" : "0 2px 0 rgba(244,240,235,0.9)";
      }
    },
  };
}
