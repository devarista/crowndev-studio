import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { savedStyles, styleOf } from "./styles.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const kit = new URL("./styles/paper-invert/kit/", import.meta.url);

test("the saved paper-invert look resolves through the ordinary Studio style selector", (t) => {
  const job = mkdtempSync(path.join(os.tmpdir(), "paper-invert-"));
  t.after(() => rmSync(job, { recursive: true, force: true }));
  writeFileSync(path.join(job, "request.md"), "Style: paper-invert\n");
  assert.ok(savedStyles(root).includes("paper-invert"));
  assert.equal(styleOf(root, job).exists, true);
  assert.equal(styleOf(root, job).folder, "studio/styles/paper-invert");
});

test("light and dark use the approved palette with legible focus pairs", async () => {
  const { themeFor } = await import(new URL("look/theme.js", kit));
  const light = themeFor("light");
  const dark = themeFor("dark");
  assert.equal(light.background, "#F4F0EB");
  assert.equal(light.text, "#1A1D46");
  assert.equal(dark.background, "#1A1D46");
  assert.equal(dark.text, "#F4F0EB");
  assert.equal(dark.panel, "#3B3B5E");
  assert.equal(dark.accent, "#D5B0B0");
  assert.equal(dark.accentText, light.text);
});

test("all five demo scenes fit the master, reserve the caption band, alternate modes and total 30 seconds", async () => {
  const { layoutContent } = await import(new URL("look/layout.js", kit));
  const { scenes } = await import(new URL("topic/demo.js", kit));
  assert.deepEqual(scenes.map(({ kind }) => kind), ["step", "step", "step", "tiers", "close"]);
  assert.deepEqual(scenes.map(({ mode }) => mode), [undefined, "dark", undefined, "dark", undefined]);
  assert.equal(scenes.reduce((sum, { frames }) => sum + frames, 0), 900);
  for (const scene of scenes) {
    const { blocks, overflow } = layoutContent(scene);
    assert.deepEqual(overflow, [], `${scene.label}: ${overflow}`);
    for (const { id, x, y, width, height, fontSize } of blocks) {
      assert.ok(x >= 60 && x + width <= 960, `${scene.label} ${id}`);
      assert.ok(y >= 220 && y + height <= 1326, `${scene.label} ${id}`);
      if (fontSize) assert.ok(fontSize >= 28, `${scene.label} ${id}`);
    }
  }
});

test("overflow is reported, figures format with dot grouping and units carry measured width", async () => {
  const { layoutContent, formatFigure } = await import(new URL("look/layout.js", kit));
  assert.equal(formatFigure(0), "0");
  assert.equal(formatFigure(90), "90");
  assert.equal(formatFigure(50000), "50.000");
  assert.equal(formatFigure(1250000), "1.250.000");
  const layout = layoutContent({
    kind: "step", headline: "fit", name: "unbroken".repeat(20), figureValue: 1, unit: "% sent", bars: [0.5],
  });
  const name = layout.blocks.find(({ id }) => id === "name");
  assert.equal(name.lines.join(""), "unbroken".repeat(20));
  assert.ok(layout.overflow.includes("name"));
  const figure = layout.blocks.find(({ id }) => id === "figure");
  assert.ok(figure.unitWidth > 0);
  const glyph = layoutContent({ kind: "step", headline: "fit", name: "Vault", glyph: "∞", bars: [0.5] });
  assert.equal(glyph.blocks.find(({ id }) => id === "figure").unitWidth, 0);
});

test("frame state repeats after forward and reverse seeks without mutating the fixture", async () => {
  const { stateAt } = await import(new URL("look/layout.js", kit));
  const scene = Object.freeze({
    kind: "step", headline: "keep one tidy shelf", frames: 180, revealFrame: 96, figureValue: 250, bars: [0.5, 1],
  });
  const before = stateAt(95, scene);
  const after = stateAt(108, scene);
  assert.equal(before.detail, false);
  assert.equal(after.detail, true);
  assert.equal(after.travel, 1);
  assert.equal(stateAt(0, scene).wipe, 0);
  assert.equal(stateAt(12, scene).wipe, 1);
  assert.equal(stateAt(0, scene).enter, 0);
  assert.equal(stateAt(14, scene).enter, 1);
  assert.ok(stateAt(102, scene).travel > 0 && stateAt(102, scene).travel < 1);
  assert.equal(stateAt(0, scene).words, 1);
  assert.equal(stateAt(6, scene).words, 2);
  assert.equal(stateAt(18, scene).words, 4);
  assert.equal(stateAt(0, scene).wordPop[0], 0);
  assert.equal(stateAt(8, scene).wordPop[0], 1);
  assert.equal(stateAt(13, scene).countValue, 0);
  assert.equal(stateAt(84, scene).countValue, 250);
  assert.equal(stateAt(20, scene).glyph, 0);
  assert.equal(stateAt(56, scene).glyph, 1);
  assert.deepEqual(stateAt(0, scene).bars, [0, 0]);
  assert.equal(stateAt(90, scene).bars[1], 1);
  stateAt(179, scene);
  stateAt(0, scene);
  assert.deepEqual(stateAt(108, scene), after);
  assert.deepEqual(stateAt(95, scene), before);
});

test("tiers count both options and close scenes keep declared blocks inside the master", async () => {
  const { layoutContent, stateAt } = await import(new URL("look/layout.js", kit));
  const tiers = {
    kind: "tiers", headline: "two plans, one choice", frames: 180, revealFrame: 96,
    options: [{ tag: "A", name: "Desk", figureValue: 0, unit: "cost" }, { tag: "B", name: "Studio", figureValue: 250, unit: "items" }],
  };
  assert.deepEqual(stateAt(84, tiers).counts, [0, 250]);
  assert.deepEqual(stateAt(13, tiers).counts, [0, 0]);
  const { overflow } = layoutContent(tiers);
  assert.deepEqual(overflow, []);
  const close = layoutContent({ kind: "close", lead: "ready to", name: "STOCK", note: "Two shelves, one count." });
  assert.deepEqual(close.overflow, []);
});

test("captions follow real word starts and clear between phrases", async () => {
  const { captionAt, captionPhrases } = await import(new URL("look/captions.js", kit));
  const phrases = captionPhrases([
    { word: "Read", start: 0.1, end: 0.4 },
    { word: "this.", start: 0.5, end: 0.8 },
    { word: "Next.", start: 1.2, end: 1.5 },
  ]);
  assert.equal(captionAt(captionPhrases(), 12), null);
  assert.equal(captionAt(phrases, 14).active, 0);
  assert.equal(captionAt(phrases, 15).active, 1);
  assert.equal(captionAt(phrases, 24), null);
  assert.deepEqual(captionAt(phrases, 36), { words: ["Next."], active: 0 });
});
