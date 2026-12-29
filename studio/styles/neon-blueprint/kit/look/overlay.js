import { CODE_FONT, layoutContent } from "./layout.js";
import { themeFor } from "./theme.js";

function node(parent, tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  parent.append(element);
  return element;
}

function place(element, { x, y, width, height, fontSize, lineHeight, weight }) {
  Object.assign(element.style, {
    left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px`,
  });
  if (fontSize) {
    element.style.fontSize = `${fontSize}px`;
    element.style.lineHeight = `${lineHeight}px`;
    element.style.fontWeight = weight;
  }
}

const smooth = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mixHex(from, to, t) {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function codeRows(parent, groups) {
  const rows = [];
  const lineRows = [];
  groups.forEach((parts) => {
    let first = null;
    parts.forEach((part) => {
      const row = node(parent, "div", "code-row");
      const text = node(row, "code", "code-text");
      if (!first) first = row;
      rows.push({ row, text, full: part });
    });
    lineRows.push(first);
  });
  return { rows, lineRows };
}

function typeRows(rows, fraction, cursor) {
  const total = rows.reduce((sum, { full }) => sum + full.length, 0);
  let filled = Math.round(fraction * total);
  let tail = null;
  for (const row of rows) {
    const take = Math.max(0, Math.min(row.full.length, filled));
    row.text.textContent = row.full.slice(0, take);
    filled -= take;
    if (take > 0 && (take < row.full.length || !tail)) tail = row.text;
  }
  if (cursor && tail) tail.append(cursor);
}

function browserCard(parent, className, { url, chip, chipClass }) {
  const card = node(parent, "div", `browser ${className}`);
  const bar = node(card, "div", chip ? "browser-bar two-row" : "browser-bar");
  const dots = node(bar, "span", "browser-dots");
  for (let i = 0; i < 3; i++) node(dots, "i");
  node(bar, "span", "browser-url", url);
  if (chip) node(bar, "span", `side-chip ${chipClass}`, chip);
  return card;
}

// Incoming camera whips, cycled by scene index: big zoom-settle, rise from
// small, side whip, deep dive, small rise from the right.
const ENTRIES = [
  { scale: 1.16, x: 0, y: 42 },
  { scale: 0.86, x: 0, y: 34 },
  { scale: 1.12, x: -66, y: 12 },
  { scale: 1.18, x: 0, y: 56 },
  { scale: 0.88, x: 50, y: 26 },
];

function diagramSvg(theme) {
  const a = theme.accent, b = theme.text, panel = theme.panel, deep = theme.deep, recess = theme.recess;
  return `<svg viewBox="0 0 840 420" width="840" height="420" role="img" aria-label="One note shown in two homes">
    <line x1="40" y1="368" x2="800" y2="368" stroke="${theme.line}" stroke-width="2" stroke-dasharray="3 9"/>
    <g>
      <polygon points="90,170 132,128 332,128 290,170" fill="${deep}" stroke="${a}" stroke-width="3"/>
      <polygon points="290,170 332,128 332,298 290,340" fill="${recess}" stroke="${a}" stroke-width="3"/>
      <rect x="90" y="170" width="200" height="170" fill="${panel}" stroke="${a}" stroke-width="3"/>
      <rect x="114" y="196" width="152" height="120" fill="none" stroke="${a}" stroke-width="2" stroke-dasharray="8 6"/>
      <text x="190" y="244" text-anchor="middle" font-size="36" font-weight="800" fill="${b}">box</text>
      <rect x="120" y="262" width="140" height="44" fill="${a}"/>
      <text x="190" y="294" text-anchor="middle" font-size="30" font-weight="800" fill="${theme.accentText}">note</text>
    </g>
    <g class="diag-b">
      <circle cx="512" cy="232" r="106" fill="none" stroke="${a}" stroke-width="3"/>
      <circle cx="646" cy="232" r="106" fill="${theme.side}" fill-opacity=".38" stroke="${b}" stroke-width="3" stroke-dasharray="10 8"/>
      <text x="512" y="384" text-anchor="middle" font-size="30" font-weight="800" fill="${a}">box</text>
      <text x="700" y="384" text-anchor="middle" font-size="30" font-weight="800" fill="${b}">tmp</text>
    </g>
  </svg>`;
}

export async function createOverlay(parent, fixture, index, total) {
  const ctx = document.createElement("canvas").getContext("2d");
  const layout = layoutContent(fixture, (text, size, mono, weight) => {
    ctx.font = `${weight} ${size}px ${mono ? CODE_FONT : "Inter, sans-serif"}`;
    return ctx.measureText(text).width;
  });
  if (layout.overflow.length) {
    throw new RangeError(`Split or shorten ${fixture.kind} content: ${layout.overflow.join(", ")}`);
  }
  const theme = themeFor();
  const sheet = node(parent, "section", `sheet kind-${fixture.kind}`);
  sheet.hidden = true;
  for (const [token, value] of Object.entries(theme)) sheet.style.setProperty(`--${token}`, value);
  sheet.style.setProperty("--code-font", CODE_FONT);

  const camera = node(sheet, "div", "camera");
  const grid = node(camera, "div", "grid-bg");
  const ringA = node(camera, "div", "ring ring-a");
  const ringB = node(camera, "div", "ring ring-b");

  const eyebrow = node(camera, "header", "eyebrow");
  node(eyebrow, "span", "masthead", "THE TECH PROFESSOR");
  const eyebrowRight = node(eyebrow, "span", "eyebrow-right");
  node(eyebrowRight, "span", "desk-label", fixture.label ?? fixture.kind.toUpperCase());
  if (fixture.demo) node(eyebrowRight, "span", "demo", "ILLUSTRATIVE DEMO");

  const details = [];
  const wordSpans = [];
  const keySpans = [];
  const strikeSpans = [];
  let rowsA = [], rowsB = [], rowsMain = [];
  let activeRow;
  let diagB;
  let diagramFrame;
  let cardWide;
  let checkRows = [];
  let cursor = null;

  const keys = new Set((fixture.keyWords ?? []).map((word) => word.toLowerCase()));
  const strikes = new Set((fixture.strikeWords ?? []).map((word) => word.toLowerCase()));

  for (const block of layout.blocks) {
    const { id, lines, groups } = block;
    if (id === "headline") {
      const headline = node(camera, "h1", "block headline");
      place(headline, block);
      String(fixture.headline).trim().split(/\s+/).filter(Boolean).forEach((word) => {
        const bare = word.replace(/[^a-z0-9]/gi, "").toLowerCase();
        const struck = strikes.has(bare);
        const span = node(headline, "span", struck ? "w soft strike" : keys.has(bare) ? "w key" : "w soft", word);
        if (keys.has(bare) && !struck) keySpans.push(span);
        if (struck) {
          node(span, "i", "strike-line");
          strikeSpans.push(span);
        }
        wordSpans.push(span);
      });
      continue;
    }
    if (id === "codeA" || id === "codeB" || id === "code") continue; // placed inside cards below
    if (id === "diagram") {
      const frame = node(camera, "div", "block diagram");
      place(frame, block);
      frame.innerHTML = diagramSvg(theme);
      diagB = frame.querySelector(".diag-b");
      diagramFrame = frame;
      continue;
    }
    if (id === "items") {
      const list = node(camera, "div", "block checklist");
      place(list, block);
      groups.forEach((parts, i) => {
        const row = node(list, "div", "check-row");
        node(row, "span", `check-mark ${i === 0 ? "mark-a" : i === 1 ? "mark-b" : "mark-c"}`, String.fromCharCode(65 + i));
        const label = node(row, "span", "check-text");
        parts.forEach((part) => node(label, "span", "line", part));
        checkRows.push(row);
      });
      continue;
    }
    if (id === "pills") {
      const wrapPills = node(camera, "div", "block pills");
      place(wrapPills, block);
      groups.flat().forEach((textValue, i) => {
        const pill = node(wrapPills, "div", "pill");
        node(pill, "span", i === 0 ? "pill-mark mark-a" : "pill-mark mark-b", i === 0 ? "A" : "B");
        node(pill, "span", "pill-text", textValue);
        details.push({ el: pill, lag: i * 5 });
      });
      continue;
    }
    const textEl = node(camera, "p", `block ${id}`);
    place(textEl, block);
    lines.forEach((line) => node(textEl, "span", "line", line));
    details.push({ el: textEl, lag: id === "source" ? 8 : 0 });
  }

  if (fixture.kind === "code" || fixture.kind === "compare") {
    cursor = node(camera, "span", "type-cursor");
  }
  if (fixture.kind === "code") {
    const card = browserCard(camera, "card-wide", { url: fixture.url ?? fixture.filename ?? "code", chip: null });
    cardWide = card;
    const block = layout.blocks.find(({ id }) => id === "code");
    const holder = node(card, "div", "card-code");
    place(holder, { x: block.x - 96, y: block.y - 612, width: block.width, height: block.height });
    const code = codeRows(holder, block.groups);
    rowsMain = code.rows;
    if (fixture.changedLine !== undefined) activeRow = code.lineRows[fixture.changedLine];
  }

  const byId = (id) => layout.blocks.find((block) => block.id === id);
  let cardA, cardB;
  if (fixture.kind === "compare") {
    cardA = browserCard(camera, "card-a", {
      url: fixture.sideA.url, chip: `A · ${fixture.sideA.name}`, chipClass: "chip-a",
    });
    cardB = browserCard(camera, "card-b", {
      url: fixture.sideB.url, chip: `B · ${fixture.sideB.name}`, chipClass: "chip-b",
    });
    for (const [blockId, card, assign] of [["codeA", cardA, (r) => (rowsA = r)], ["codeB", cardB, (r) => (rowsB = r)]]) {
      const block = byId(blockId);
      const holder = node(card, "div", "card-code");
      place(holder, { x: block.x - (card === cardA ? 96 : 516), y: 130, width: block.width, height: block.height });
      assign(codeRows(holder, block.groups).rows);
    }
  }

  const progress = node(camera, "footer", "progress");
  node(progress, "span", "progress-number", `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`);
  const rail = node(progress, "div", "progress-rail");
  for (let i = 0; i < total; i++) node(rail, "i", i < index ? "done" : i === index ? "current" : "");

  return {
    sheet, layout, theme,
    update(state) {
      const revealAt = (lag = 0) => smooth((state.local - fixture.revealFrame - lag) / 12);
      const easeOut = (x) => {
        const t = Math.min(1, Math.max(0, x));
        return 1 - (1 - t) ** 3;
      };
      const entry = ENTRIES[index % ENTRIES.length];
      const settle = 1 - easeOut(state.local / 14);
      const sheetScale = (1 + (entry.scale - 1) * settle) * (1 + 0.1 * state.exit);
      const sheetX = entry.x * settle;
      const sheetY = entry.y * settle - 44 * state.exit;
      const blur = 12 * settle + 14 * state.exit;
      sheet.style.transform = `translate(${sheetX.toFixed(2)}px, ${sheetY.toFixed(2)}px) scale(${sheetScale.toFixed(4)})`;
      sheet.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "";
      const p = state.local / Math.max(1, fixture.frames - 1);
      const camX = (index % 2 === 0 ? -1 : 1) * (0.5 - p) * 12;
      camera.style.transform = `translate(${camX.toFixed(2)}px, ${state.camY.toFixed(2)}px) scale(${state.camScale.toFixed(5)})`;
      grid.style.transform = `translateY(${-state.scroll}px)`;
      ringA.style.transform = `translateY(${-state.ring}px)`;
      ringB.style.transform = `translateY(${-state.ring * 0.6}px)`;
      wordSpans.forEach((span, i) => {
        const pop = state.wordPop[i] ?? 0;
        const dim = strikeSpans.includes(span) ? 1 - 0.4 * state.strike : 1;
        span.style.opacity = String(pop * dim);
        span.style.transform = `translateY(${((1 - pop) * 14).toFixed(2)}px) scale(${(0.92 + 0.08 * pop).toFixed(3)})`;
      });
      for (const span of keySpans) {
        const reveal = state.travel;
        span.style.backgroundSize = `${(reveal * 100).toFixed(1)}% 100%`;
        span.style.color = mixHex(theme.accent, theme.accentText, reveal);
      }
      for (const span of strikeSpans) {
        span.querySelector(".strike-line").style.transform = `scaleX(${state.strike})`;
      }
      if (cursor) cursor.style.opacity = String(state.cursor);
      const pen = cursor && state.cursor > 0 ? cursor : null;
      if (rowsA.length) typeRows(rowsA, state.typed, pen);
      if (rowsB.length) typeRows(rowsB, state.typed, pen);
      if (rowsMain.length) typeRows(rowsMain, state.typed, pen);
      checkRows.forEach((row, i) => {
        const p = state.items[i] ?? 0;
        row.style.opacity = String(p);
        row.style.transform = `translateX(${((1 - p) * 26).toFixed(2)}px)`;
      });
      for (const { el, lag = 0 } of details) {
        const t = revealAt(lag);
        el.style.opacity = String(t);
        el.style.transform = `translateY(${((1 - t) * 12).toFixed(2)}px)`;
      }
      if (activeRow) {
        const t = state.travel;
        activeRow.style.background = `rgba(213, 176, 176, ${t.toFixed(3)})`;
        const code = activeRow.querySelector(".code-text");
        code.style.color = mixHex(theme.text, theme.accentText, t);
      }
      if (diagB) diagB.style.opacity = String(state.travel);
      const popIn = (element, delay) => {
        const t = easeOut((state.local - delay) / 16);
        element.style.opacity = String(t);
        element.style.transform = `translateY(${((1 - t) * 20).toFixed(2)}px) scale(${(0.86 + 0.14 * t).toFixed(4)})`;
        element.style.filter = t >= 1 ? "" : `blur(${((1 - t) * 6).toFixed(2)}px)`;
      };
      if (cardA) {
        popIn(cardA, 3);
        popIn(cardB, 8);
      }
      if (cardWide) popIn(cardWide, 1);
      if (diagramFrame) popIn(diagramFrame, 2);
    },
  };
}
