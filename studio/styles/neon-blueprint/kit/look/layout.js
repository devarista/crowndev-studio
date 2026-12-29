export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const CAPTION_TOP = 1326;
export const CODE_FONT = "'JetBrains Mono', monospace";

const LEFT = 96;
const COLUMN = 840;
const estimate = (text, size, mono) => Array.from(text).length * size * (mono ? .61 : .54);

function wrap(text, width, measure, literal = false) {
  const lines = [];
  let line = "";
  for (const character of text) {
    if (line && measure(line + character) > width) {
      const split = literal ? -1 : line.lastIndexOf(" ");
      if (split > 0) {
        lines.push(line.slice(0, split));
        line = line.slice(split + 1);
      } else {
        lines.push(line);
        line = "";
      }
    }
    if (literal || line || character !== " ") line += character;
  }
  lines.push(line);
  return lines;
}

const smooth = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const easeOut = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return 1 - (1 - t) ** 3;
};

export function wordCountOf(fixture) {
  return String(fixture.headline ?? "").trim().split(/\s+/).filter(Boolean).length;
}

export function layoutContent(fixture, measure = estimate) {
  const { kind, headline, codeLines = [], sideA, sideB, pills = [], note, source } = fixture;
  if (!["compare", "code", "diagram", "statement", "checklist"].includes(kind)) {
    throw new RangeError(`Unknown neon-blueprint layout: ${kind}`);
  }

  const blocks = [];
  const overflow = [];
  const region = (id, x, y, width, height) => {
    const block = { id, x, y, width, height };
    blocks.push(block);
    return block;
  };
  const text = (id, value, x, y, width, height, fontSize, lineHeight, options = {}) => {
    const { mono = false, weight = 700 } = options;
    const input = Array.isArray(value) ? value : [value];
    const groups = input.map((line) => wrap(line, width, (s) => measure(s, fontSize, mono, weight), mono));
    const lines = groups.flat();
    if (lines.length * lineHeight > height) overflow.push(id);
    Object.assign(region(id, x, y, width, height), { fontSize, lineHeight, weight, lines, groups });
  };

  if (kind === "statement") {
    text("headline", headline, LEFT, 340, COLUMN, 460, 86, 98, { weight: 800 });
    if (note) text("note", note, LEFT, 908, COLUMN, 110, 40, 50);
    if (source) text("source", source, LEFT, 1290, COLUMN, 36, 28, 36);
    return { kind, blocks, overflow };
  }

  text("headline", headline, LEFT, 248, COLUMN, 304, 68, 76, { weight: 800 });

  if (kind === "compare") {
    if (sideA?.codeLines) text("codeA", sideA.codeLines, 120, 700, 356, 250, 28, 42, { mono: true });
    if (sideB?.codeLines) text("codeB", sideB.codeLines, 540, 700, 356, 250, 28, 42, { mono: true });
    if (pills.length) text("pills", pills, LEFT, 1012, COLUMN, 96, 30, 40);
    if (note) text("note", note, LEFT, 1148, COLUMN, 120, 38, 48);
  }
  if (kind === "code") {
    text("code", codeLines, 132, 700, 768, 300, 32, 48, { mono: true });
    if (note) text("note", note, LEFT, 1148, COLUMN, 120, 38, 48);
  }
  if (kind === "diagram") {
    region("diagram", LEFT, 600, COLUMN, 420);
    if (pills.length) text("pills", pills, LEFT, 1056, COLUMN, 96, 30, 40);
    if (note) text("note", note, LEFT, 1180, COLUMN, 110, 38, 48);
  }
  if (kind === "checklist") {
    text("items", fixture.items ?? [], LEFT, 612, COLUMN, 276, 30, 40);
    if (note) text("note", note, LEFT, 1022, COLUMN, 120, 38, 48);
  }
  if (source) text("source", source, LEFT, 1290, COLUMN, 36, 28, 36);
  return { kind, blocks, overflow };
}

export function stateAt(frame, fixture) {
  const current = Math.min(fixture.frames - 1, Math.max(0, Math.floor(frame)));
  const wordCount = wordCountOf(fixture);
  const typeStart = 26;
  const typeEnd = Math.max(typeStart + 1, fixture.revealFrame - 6);
  const typed = smooth((current - typeStart) / (typeEnd - typeStart));
  const typing = typed > 0 && typed < 1;
  const itemCount = fixture.items?.length ?? 0;
  const progress = current / Math.max(1, fixture.frames - 1);
  const sinceReveal = current - fixture.revealFrame;
  const punch = smooth(sinceReveal / 10) * (1 - smooth((sinceReveal - 26) / 26));
  return {
    local: current,
    words: Math.min(wordCount, Math.floor(current / 10) + 1),
    wordPop: Array.from({ length: wordCount }, (_, i) => smooth((current - i * 10) / 9)),
    typed,
    cursor: typing ? 0.35 + 0.65 * (0.5 + 0.5 * Math.cos(current * Math.PI / 7)) : 0,
    detail: current >= fixture.revealFrame,
    travel: smooth(sinceReveal / 12),
    strike: smooth(sinceReveal / 16),
    items: Array.from({ length: itemCount }, (_, i) => smooth((sinceReveal + 30 - i * 10) / 12)),
    enter: easeOut(current / 14),
    exit: smooth((current - (fixture.frames - 1 - 9)) / 9),
    punch,
    scroll: (current * 0.5) % 54,
    ring: current * 0.24,
    camScale: 1 + 0.02 * progress + 0.008 * punch,
    camY: 6 - 14 * progress,
  };
}
