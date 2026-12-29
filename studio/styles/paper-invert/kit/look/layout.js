export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const CAPTION_TOP = 1326;
export const CODE_FONT = "'JetBrains Mono', monospace";
export const SERIF_FONT = "Georgia, 'Times New Roman', serif";

const LEFT = 96;
const COLUMN = 840;
const TITLE_X = 184;
const TITLE_W = 752;
const estimate = (text, size, mono) => Array.from(text).length * size * (mono ? .61 : .54);

export function formatFigure(value) {
  return String(Math.max(0, Math.round(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function wrap(text, width, measure) {
  const lines = [];
  let line = "";
  for (const character of text) {
    if (line && measure(line + character) > width) {
      const split = line.lastIndexOf(" ");
      if (split > 0) {
        lines.push(line.slice(0, split));
        line = line.slice(split + 1);
      } else {
        lines.push(line);
        line = "";
      }
    }
    if (line || character !== " ") line += character;
  }
  lines.push(line);
  return lines;
}

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

export function wordCountOf(fixture) {
  return String(fixture.headline ?? "").trim().split(/\s+/).filter(Boolean).length;
}

export function layoutContent(fixture, measure = estimate) {
  const { kind, headline, name, sub, figureValue, glyph, note, source, options = [] } = fixture;
  if (!["step", "tiers", "close"].includes(kind)) {
    throw new RangeError(`Unknown paper-invert layout: ${kind}`);
  }

  const blocks = [];
  const overflow = [];
  const region = (id, x, y, width, height) => {
    const block = { id, x, y, width, height, widths: [] };
    blocks.push(block);
    return block;
  };
  const text = (id, value, x, y, width, height, fontSize, lineHeight, opts = {}) => {
    const { mono = false, weight = 700 } = opts;
    const lines = wrap(String(value), width, (s) => measure(s, fontSize, mono, weight));
    if (lines.length * lineHeight > height) overflow.push(id);
    const widths = lines.map((s) => measure(s, fontSize, mono, weight));
    Object.assign(region(id, x, y, width, height), { fontSize, lineHeight, weight, lines, widths });
  };

  if (kind === "step") {
    text("headline", headline, LEFT, 280, COLUMN, 132, 54, 64, { weight: 800 });
    text("name", name, TITLE_X, 448, TITLE_W, 72, 56, 64, { weight: 800 });
    if (sub) text("sub", sub, TITLE_X, 524, TITLE_W, 44, 32, 40);
    if (glyph) text("figure", glyph, LEFT, 596, COLUMN, 172, 150, 170, { weight: 400 });
    else text("figure", formatFigure(figureValue ?? 0), LEFT, 596, COLUMN, 172, 118, 134, { weight: 800 });
    const figure = blocks.find((block) => block.id === "figure");
    figure.unitWidth = !glyph && fixture.unit ? measure(String(fixture.unit), 40, false, 700) : 0;
    region("chart", LEFT, 800, COLUMN, 280);
    if (note) text("note", note, LEFT, 1112, COLUMN, 112, 38, 48);
    if (source) text("source", source, LEFT, 1246, COLUMN, 40, 28, 36, { mono: true });
    return { kind, blocks, overflow };
  }

  if (kind === "tiers") {
    text("headline", headline, LEFT, 280, COLUMN, 132, 54, 64, { weight: 800 });
    options.slice(0, 2).forEach((option, i) => {
      const x = LEFT + i * 420 + 32;
      if (option.tag) text(`tag${i}`, option.tag, x, 548, 340, 40, 28, 36);
      text(`name${i}`, option.name, x, 606, 340, 92, 36, 44, { weight: 800 });
      if (option.glyph) text(`fig${i}`, option.glyph, x, 712, 340, 108, 88, 104, { weight: 400 });
      else text(`fig${i}`, formatFigure(option.figureValue ?? 0), x, 712, 340, 108, 88, 104, { weight: 800 });
      if (option.unit) text(`unit${i}`, option.unit, x, 828, 340, 44, 32, 40);
    });
    if (note) text("note", note, LEFT, 1020, COLUMN, 112, 38, 48);
    if (source) text("source", source, LEFT, 1246, COLUMN, 40, 28, 36, { mono: true });
    return { kind, blocks, overflow };
  }

  if (fixture.lead) text("lead", fixture.lead, LEFT, 600, COLUMN, 84, 60, 72);
  text("name", name, LEFT, 690, COLUMN, 210, 150, 190, { weight: 800 });
  if (note) text("note", note, LEFT, 980, COLUMN, 112, 38, 48);
  if (source) text("source", source, LEFT, 1246, COLUMN, 40, 28, 36, { mono: true });
  return { kind, blocks, overflow };
}

export function stateAt(frame, fixture) {
  const current = Math.min(fixture.frames - 1, Math.max(0, Math.floor(frame)));
  const wordCount = wordCountOf(fixture);
  const countPhase = clamp01((current - 14) / 70);
  const eased = 1 - (1 - countPhase) ** 3;
  return {
    local: current,
    words: Math.min(wordCount, Math.floor(current / 6) + 1),
    wordPop: Array.from({ length: wordCount }, (_, i) => smooth((current - i * 6) / 8)),
    wipe: smooth(current / 12),
    enter: smooth(current / 14),
    detail: current >= fixture.revealFrame,
    travel: smooth((current - fixture.revealFrame) / 12),
    countValue: Math.round((fixture.figureValue ?? 0) * eased),
    counts: (fixture.options ?? []).slice(0, 2).map((option) => Math.round((option.figureValue ?? 0) * eased)),
    glyph: smooth((current - 20) / 36),
    bars: (fixture.bars ?? []).map((height, i) => smooth((current - 34 - i * 8) / 24) * height),
  };
}
