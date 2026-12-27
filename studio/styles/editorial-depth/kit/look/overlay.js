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

async function loadImage(image, source) {
  const url = new URL(source, document.baseURI);
  if (!url.pathname.toLowerCase().endsWith(".svg")) {
    image.src = url.href;
    await image.decode();
    return;
  }
  // The Studio frame server serves SVG as octet-stream. Decode it as an image,
  // even on that server, without injecting its markup into the page.
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Image unavailable (${response.status})`);
  const typed = new Blob([await response.arrayBuffer()], { type: "image/svg+xml" });
  const objectUrl = URL.createObjectURL(typed);
  try {
    image.src = objectUrl;
    await image.decode();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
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
  const sheet = node(parent, "section", "sheet");
  sheet.hidden = true;
  for (const [token, value] of Object.entries(theme)) sheet.style.setProperty(`--${token}`, value);
  sheet.style.setProperty("--code-font", CODE_FONT);
  const eyebrow = node(sheet, "header", "eyebrow");
  node(eyebrow, "span", "masthead", "THE TECH PROFESSOR");
  if (fixture.demo) node(eyebrow, "span", "demo", "ILLUSTRATIVE DEMO");
  node(sheet, "div", "desk", fixture.label ?? fixture.kind.toUpperCase());
  const details = [];
  let activeLine;
  let imageAvailable = true;

  for (const block of layout.blocks) {
    const { id, lines, groups } = block;
    if (id === "mechanism") continue;
    if (id === "image") {
      const frame = node(sheet, "div", "block image");
      place(frame, block);
      const image = node(frame, "img");
      image.alt = fixture.image.alt;
      try {
        await loadImage(image, fixture.image.src);
      } catch {
        image.remove();
        node(frame, "div", "image-missing", "Image unavailable");
        imageAvailable = false;
      }
      continue;
    }
    if (id === "code") {
      const window = node(sheet, "div", "code-window");
      const top = node(window, "div", "code-bar");
      node(top, "span", "window-dot");
      node(top, "span", "file", fixture.filename ?? "Code");
      if (groups[fixture.changedLine]) {
        const selection = node(top, "span", "selection-label", "SELECTED LINE");
        details.push(selection);
      }
      const listing = node(sheet, "div", "block code");
      place(listing, block);
      groups.forEach((parts, line) => {
        const row = node(listing, "div", "code-row");
        node(row, "span", "line-number", `${line + 1}`.padStart(2, "0"));
        const content = node(row, "code");
        parts.forEach((part) => node(content, "span", "line", part));
        if (line === fixture.changedLine) activeLine = row;
      });
      continue;
    }
    if (id === "steps") {
      const panel = node(sheet, "ol", "block steps");
      place(panel, block);
      groups.forEach((parts, step) => {
        const row = node(panel, "li", "step");
        node(row, "span", "step-number", `${step + 1}`.padStart(2, "0"));
        const label = node(row, "span");
        parts.forEach((part) => node(label, "span", "line", part));
        if (step > 0) details.push(row);
      });
      continue;
    }
    const text = node(sheet, id === "headline" ? "h1" : "p", `block ${id}`);
    place(text, block);
    lines.forEach((line) => node(text, "span", "line", line));
    if (id === "note") details.push(text);
    if (!imageAvailable && id === "source" && fixture.sourceRequiresImage) text.hidden = true;
  }

  const progress = node(sheet, "footer", "progress");
  node(progress, "span", "progress-number", `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`);
  const rail = node(progress, "div", "progress-rail");
  for (let i = 0; i < total; i++) node(rail, "i", i === index ? "current" : "");
  return {
    sheet, layout, theme,
    update(state) {
      for (const element of details) element.hidden = !state.detail;
      activeLine?.classList.toggle("selected", state.detail);
    },
  };
}
