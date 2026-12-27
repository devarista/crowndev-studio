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

export function layoutContent(fixture, measure = estimate) {
  const { kind, headline, image, note, source, mechanism, codeLines = [], steps = [] } = fixture;
  if (!["news", "coding", "explainer"].includes(kind)) {
    throw new RangeError(`Unknown editorial layout: ${kind}`);
  }

  const blocks = [];
  const overflow = [];
  const region = (id, y, height) => {
    const block = { id, x: LEFT, y, width: COLUMN, height };
    blocks.push(block);
    return block;
  };
  const text = (id, value, y, height, fontSize, lineHeight, options = {}) => {
    const { mono = false, width = COLUMN, weight = 700 } = options;
    const input = Array.isArray(value) ? value : [value];
    const groups = input.map((line) => wrap(line, width, (s) => measure(s, fontSize, mono, weight), mono));
    const lines = groups.flat();
    const rowPadding = id === "steps" ? input.length * 12 : 0;
    if (lines.length * lineHeight + rowPadding > height) overflow.push(id);
    Object.assign(region(id, y, height), { fontSize, lineHeight, weight, lines, groups });
  };

  text("headline", headline, 280, 210, 70, 70, { weight: 800 });
  let noteY = 620;
  if (kind !== "coding" && image) {
    region("image", 540, 460);
    noteY = 1048;
  }
  if (kind === "coding") {
    text("code", codeLines, 648, 324, 37, 51, { mono: true, width: COLUMN - 116 });
    noteY = 1048;
  }
  if (kind === "explainer") {
    if (!image && mechanism) region("mechanism", 548, 475);
    if (steps.length) {
      text("steps", steps, image || mechanism ? 1040 : 568, 180, 33, 45, { width: COLUMN - 70 });
    }
    if (mechanism || steps.length) noteY = 1048;
  }
  if (kind === "explainer" && note && steps.length) overflow.push("note and steps (use separate shots)");
  if (note) text("note", note, noteY, 144, 41, 48);
  if (source) text("source", source, 1242, 72, 30, 36);
  return { kind, blocks, overflow };
}

export function stateAt(frame, fixture) {
  const current = Math.min(fixture.frames - 1, Math.max(0, Math.floor(frame)));
  const phase = Math.min(1, Math.max(0, (current - fixture.revealFrame) / 12));
  return { detail: current >= fixture.revealFrame, travel: phase * phase * (3 - 2 * phase) };
}
