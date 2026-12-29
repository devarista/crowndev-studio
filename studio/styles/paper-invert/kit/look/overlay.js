import { CODE_FONT, SERIF_FONT, formatFigure, layoutContent } from "./layout.js";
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

function selectionBox(sheet, { x, y, width, height }) {
  const box = node(sheet, "div", "select-box");
  place(box, { x, y, width, height });
  for (const corner of ["tl", "tr", "bl", "br"]) node(box, "i", `corner ${corner}`);
  return box;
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
  const theme = themeFor(fixture.mode);
  const sheet = node(parent, "section", `sheet kind-${fixture.kind}`);
  sheet.hidden = true;
  for (const [token, value] of Object.entries(theme)) sheet.style.setProperty(`--${token}`, value);
  sheet.style.setProperty("--code-font", CODE_FONT);
  sheet.style.setProperty("--serif-font", SERIF_FONT);

  const eyebrow = node(sheet, "header", "eyebrow");
  node(eyebrow, "span", "eyebrow-label", fixture.label ?? fixture.kind.toUpperCase());
  const eyebrowRight = node(eyebrow, "span", "eyebrow-right");
  if (fixture.tag) node(eyebrowRight, "span", "eyebrow-tag", fixture.tag);
  if (fixture.demo) node(eyebrowRight, "span", "demo", "ILLUSTRATIVE DEMO");

  const details = [];
  const wordSpans = [];
  const hlWords = [];
  const tierCards = [];
  let figureNum;
  let glyphEl;
  let barEls = [];
  let lastBar;
  let pickedCard;
  let closeName;

  if (fixture.kind === "step") {
    const chip = node(sheet, "div", "chip", fixture.chip ?? "S");
    place(chip, { x: 96, y: 456, width: 56, height: 56 });
  }
  if (fixture.kind === "tiers") {
    (fixture.options ?? []).slice(0, 2).forEach((option, i) => {
      const card = node(sheet, "div", `tier ${i === 0 ? "tier-a" : "tier-b"}`);
      place(card, { x: 96 + i * 420, y: 520, width: 404, height: 460 });
      tierCards.push(card);
    });
    if (fixture.pick !== undefined) pickedCard = tierCards[fixture.pick];
  }

  for (const block of layout.blocks) {
    const { id, lines } = block;
    if (id === "headline") {
      const keys = new Set(String(fixture.highlight ?? "").toLowerCase().split(/\s+/).filter(Boolean));
      const headline = node(sheet, "h1", "block headline");
      place(headline, block);
      String(fixture.headline).trim().split(/\s+/).filter(Boolean).forEach((word) => {
        const bare = word.replace(/[^a-z0-9]/gi, "").toLowerCase();
        const marked = keys.has(bare);
        const span = node(headline, "span", marked ? "w hl" : "w");
        let marker = null;
        if (marked) {
          marker = node(span, "i", "marker");
          hlWords.push({ span, marker });
        }
        node(span, "span", "w-text", word);
        wordSpans.push(span);
      });
      continue;
    }
    if (id === "sub") {
      const sub = node(sheet, "p", "block sub");
      place(sub, block);
      const accent = fixture.subAccent;
      const at = accent ? String(fixture.sub).indexOf(accent) : -1;
      if (at >= 0) {
        node(sub, "span", null, String(fixture.sub).slice(0, at));
        node(sub, "em", "serif-accent", accent);
        node(sub, "span", null, String(fixture.sub).slice(at + accent.length));
      } else {
        lines.forEach((line) => node(sub, "span", "line", line));
      }
      continue;
    }
    if (id === "figure") {
      if (fixture.glyph) {
        ctx.font = `400 150px ${SERIF_FONT}`;
        const glyphWidth = ctx.measureText(fixture.glyph).width;
        const boxHeight = 128;
        details.push({
          el: selectionBox(sheet, { x: block.x - 28, y: block.y + (block.height - boxHeight) / 2, width: glyphWidth + 56, height: boxHeight }),
          kind: "box",
        });
        const figure = node(sheet, "div", "block figure");
        place(figure, block);
        glyphEl = node(figure, "span", "glyph", fixture.glyph);
      } else {
        const numberWidth = block.widths[0] ?? block.width;
        const unitWidth = fixture.unit ? 18 + (block.unitWidth ?? 0) : 0;
        details.push({
          el: selectionBox(sheet, { x: block.x - 24, y: block.y - 16, width: numberWidth + unitWidth + 48, height: block.height + 28 }),
          kind: "box",
        });
        const figure = node(sheet, "div", "block figure");
        place(figure, block);
        figureNum = node(figure, "span", "figure-num", formatFigure(fixture.figureValue ?? 0));
        if (fixture.unit) node(figure, "span", "figure-unit", fixture.unit);
      }
      continue;
    }
    if (id === "chart") {
      const chart = node(sheet, "div", "block chart");
      place(chart, block);
      barEls = (fixture.bars ?? []).map((height, i, all) => {
        const bar = node(chart, "div", `bar${i === all.length - 1 ? " last" : ""}`);
        bar.style.height = "0%";
        return bar;
      });
      lastBar = barEls.at(-1);
      continue;
    }
    if (id === "lead") {
      const lead = node(sheet, "p", "block lead");
      place(lead, block);
      node(lead, "span", "serif-accent", lines.join(" "));
      continue;
    }
    if (id === "name" && fixture.kind === "close") {
      const measured = Math.min(block.width, (block.widths[0] ?? block.width) + 56);
      details.push({
        el: selectionBox(sheet, { x: block.x - 28, y: block.y - 2, width: measured, height: block.height - 14 }),
        kind: "box",
      });
      closeName = node(sheet, "h1", "block close-name");
      place(closeName, block);
      lines.forEach((line) => node(closeName, "span", "line", line));
      continue;
    }
    if (/^(tag|name|fig|unit)[01]$/.test(id)) {
      const which = Number(id.slice(-1));
      const tierTag = /^tag/.test(id);
      const textEl = node(sheet, "p", `block tier-${tierTag ? "tag" : /^fig/.test(id) ? "fig" : id.replace(/^(\D+)\d$/, "$1")}`);
      place(textEl, block);
      if (/^fig/.test(id)) {
        textEl.textContent = formatFigure(fixture.options[which].figureValue ?? 0);
        tierCards[which].figureEl = textEl;
      } else {
        lines.forEach((line) => node(textEl, "span", "line", line));
      }
      continue;
    }
    const textEl = node(sheet, "p", `block ${id}`);
    place(textEl, block);
    lines.forEach((line) => node(textEl, "span", "line", line));
    details.push({ el: textEl, kind: "text", lag: id === "source" ? 6 : 0 });
  }

  if (fixture.kind === "tiers" && fixture.pick !== undefined) {
    const i = fixture.pick;
    details.push({ el: selectionBox(sheet, { x: 76 + i * 420, y: 506, width: 444, height: 488 }), kind: "box" });
  }

  if (fixture.watermark) {
    const mark = node(sheet, "div", "watermark", fixture.watermark);
    mark.style.left = "96px";
    mark.style.width = "840px";
  }

  const progress = node(sheet, "footer", "progress");
  node(progress, "span", "progress-number", `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`);
  const rail = node(progress, "div", "progress-rail");
  for (let i = 0; i < total; i++) node(rail, "i", i < index ? "done" : i === index ? "current" : "");

  return {
    sheet, layout, theme,
    update(state) {
      sheet.style.clipPath = state.wipe >= 1 ? "" : `circle(${(state.wipe * 78).toFixed(1)}% at 50% 42%)`;
      wordSpans.forEach((span, i) => {
        const pop = state.wordPop[i] ?? 0;
        span.style.opacity = String(pop);
        span.style.transform = `translateY(${((1 - pop) * 10).toFixed(2)}px)`;
      });
      for (const { span, marker } of hlWords) {
        marker.style.transform = `scaleX(${state.travel})`;
        span.style.color = mixHex(theme.text, theme.accentText, state.travel);
      }
      if (closeName) {
        closeName.style.opacity = String(state.enter);
        closeName.style.transform = `translateY(${((1 - state.enter) * 18).toFixed(2)}px)`;
      }
      if (figureNum) figureNum.textContent = formatFigure(state.countValue);
      tierCards.forEach((card, i) => {
        if (card.figureEl) card.figureEl.textContent = formatFigure(state.counts[i] ?? 0);
      });
      if (glyphEl) glyphEl.style.opacity = String(state.glyph);
      barEls.forEach((bar, i) => {
        bar.style.height = `${(state.bars[i] ?? 0) * 100}%`;
      });
      if (lastBar) lastBar.style.background = mixHex(theme.side, theme.accent, state.travel);
      if (pickedCard) pickedCard.style.borderColor = mixHex(theme.rule, theme.accent, state.travel);
      for (const { el, kind, lag = 0 } of details) {
        const t = lag ? smooth((state.local - fixture.revealFrame - lag) / 12) : state.travel;
        el.style.opacity = String(t);
        el.style.transform = kind === "box"
          ? `scale(${(0.94 + 0.06 * t).toFixed(4)})`
          : `translateY(${((1 - t) * 14).toFixed(2)}px)`;
      }
    },
  };
}
